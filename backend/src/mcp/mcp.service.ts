import { Injectable, NotFoundException } from '@nestjs/common';
import {
  MemoryScope,
  MemoryStatus,
  MemoryType,
  Prisma,
  VersionChangeType,
} from '@prisma/client';
import { McpAuthContext } from '../api-keys/api-keys.service';
import { PrismaService } from '../prisma/prisma.service';
import { estimateTokens } from '../common/utils/tokens.util';

export interface PushContextInput {
  project?: string;
  action: 'preview' | 'new_chunk' | 'merge_chunk';
  heading?: string;
  subheading?: string;
  content?: string;
  targetChunkId?: string;
  replaceSection?: boolean;
  tags?: string[];
}

export interface GetContextInput {
  project?: string;
  chunkId?: string;
  chunkHeading?: string;
  sectionId?: string;
  subheading?: string;
  includeAllSections?: boolean;
}

interface ParsedSection {
  subheading: string;
  content: string;
}

/**
 * Splits markdown content on `## ` or `### ` headings into structured subheadings
 * so even multi-section pushes automatically become navigable without embeddings.
 */
function parseContentIntoSections(
  content: string,
  explicitSubheading?: string,
): ParsedSection[] {
  const trimmed = content.trim();
  if (explicitSubheading?.trim()) {
    return [{ subheading: explicitSubheading.trim(), content: trimmed }];
  }

  const lines = trimmed.split(/\r?\n/);
  const headingRegex = /^#{2,3}\s+(.+?)\s*$/;
  const sections: ParsedSection[] = [];
  let currentHeading: string | null = null;
  let buffer: string[] = [];

  const flush = () => {
    const body = buffer.join('\n').trim();
    if (body) {
      sections.push({
        subheading: currentHeading || 'Overview',
        content: body,
      });
    }
    buffer = [];
  };

  for (const line of lines) {
    const m = line.match(headingRegex);
    if (m) {
      flush();
      currentHeading = m[1].trim();
    } else {
      buffer.push(line);
    }
  }
  flush();

  if (sections.length === 0) {
    return [{ subheading: 'Overview', content: trimmed }];
  }
  return sections;
}

@Injectable()
export class McpService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolves target Project inside the authenticated user's workspace.
   * Priority: explicit `project` arg (slug or uuid) -> API key's bound project -> first workspace project.
   */
  private async resolveProject(auth: McpAuthContext, projectRef?: string) {
    const targetRef = projectRef?.trim() || auth.boundProjectId || undefined;

    if (targetRef) {
      const byMatch = await this.prisma.project.findFirst({
        where: {
          workspaceId: auth.workspaceId,
          OR: [{ id: targetRef }, { slug: targetRef.toLowerCase() }],
        },
      });
      if (byMatch) return byMatch;
      throw new NotFoundException(
        `Project "${targetRef}" not found in workspace.`,
      );
    }

    const first = await this.prisma.project.findFirst({
      where: { workspaceId: auth.workspaceId },
      orderBy: { createdAt: 'asc' },
    });
    if (!first) {
      throw new NotFoundException('No projects exist in your workspace yet.');
    }
    return first;
  }

  /**
   * Finds or creates the primary Memory container for a Project so MCP agents
   * can immediately push/read chunks without extra setup.
   */
  private async getOrCreateProjectMemory(
    auth: McpAuthContext,
    projectId: string,
    projectName: string,
    projectSlug: string,
  ) {
    const existing = await this.prisma.memory.findFirst({
      where: {
        workspaceId: auth.workspaceId,
        projectId,
      },
      orderBy: [{ pinned: 'desc' }, { createdAt: 'asc' }],
    });
    if (existing) return existing;

    return this.prisma.$transaction(async (tx) => {
      const tempCode = `MEM-TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const created = await tx.memory.create({
        data: {
          code: tempCode,
          workspaceId: auth.workspaceId,
          projectId,
          authorId: auth.userId,
          title: `${projectName} Context`,
          content: `Shared agent memory container for project "${projectSlug}".`,
          status: MemoryStatus.ACTIVE,
          scope: MemoryScope.PROJECT,
          type: MemoryType.CONTEXT,
          tags: ['mcp', projectSlug],
          pinned: true,
          tokenCount: 12,
        },
      });
      const finalCode = `MEM-${1000 + created.seq}`;
      await tx.memoryVersion.create({
        data: {
          memoryId: created.id,
          authorId: auth.userId,
          summary: `Auto-initialized MCP memory container for ${projectName}`,
          changeType: VersionChangeType.CREATED,
        },
      });
      return tx.memory.update({
        where: { id: created.id },
        data: { code: finalCode },
      });
    });
  }

  /**
   * Builds a lightweight heading index across all chunks in a project
   * (zero paragraph payloads — minimal token cost).
   */
  private async listChunkHeadings(workspaceId: string, projectId: string) {
    const chunks = await this.prisma.memoryChunk.findMany({
      where: {
        memory: {
          workspaceId,
          projectId,
        },
      },
      select: {
        id: true,
        memoryId: true,
        orderIndex: true,
        heading: true,
        tokenCount: true,
        content: true,
        updatedAt: true,
        sections: {
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            subheading: true,
            tokenCount: true,
          },
        },
      },
      orderBy: [{ memoryId: 'asc' }, { orderIndex: 'asc' }],
    });

    return chunks.map((c) => {
      const subheadings =
        c.sections.length > 0
          ? c.sections.map((s) => s.subheading)
          : ['Overview'];
      return {
        chunkId: c.id,
        heading: c.heading || `Chunk #${c.orderIndex + 1}`,
        tokenCount: c.tokenCount,
        sectionCount: subheadings.length,
        subheadings,
        updatedAt: c.updatedAt.toISOString(),
      };
    });
  }

  private async syncChunkContentAndTokens(
    tx: Prisma.TransactionClient,
    chunkId: string,
    memoryId: string,
  ) {
    const chunk = await tx.memoryChunk.findUnique({
      where: { id: chunkId },
      include: { sections: { orderBy: { orderIndex: 'asc' } } },
    });
    if (!chunk) return;

    const combinedContent = chunk.sections
      .map((s) => `### ${s.subheading}\n${s.content}`)
      .join('\n\n');
    const chunkTokens =
      estimateTokens(chunk.heading ?? '') +
      chunk.sections.reduce((acc, s) => acc + s.tokenCount, 0);

    await tx.memoryChunk.update({
      where: { id: chunkId },
      data: {
        content: combinedContent,
        tokenCount: chunkTokens,
      },
    });

    const memory = await tx.memory.findUnique({
      where: { id: memoryId },
      select: {
        title: true,
        content: true,
        chunks: { select: { tokenCount: true } },
      },
    });
    if (!memory) return;
    const totalTokens =
      estimateTokens(`${memory.title} ${memory.content}`) +
      memory.chunks.reduce((acc, c) => acc + c.tokenCount, 0);

    await tx.memory.update({
      where: { id: memoryId },
      data: { tokenCount: totalTokens },
    });
  }

  // =========================================================================
  // TOOL 1: push_context
  // =========================================================================
  async pushContext(auth: McpAuthContext, input: PushContextInput) {
    const project = await this.resolveProject(auth, input.project);
    const existingChunks = await this.listChunkHeadings(
      auth.workspaceId,
      project.id,
    );

    // Step 1: Preview mode — agent inspects previous chunk headings BEFORE committing
    if (input.action === 'preview') {
      return {
        project: { id: project.id, name: project.name, slug: project.slug },
        totalChunks: existingChunks.length,
        existingChunks,
        guidance:
          existingChunks.length === 0
            ? 'No chunks exist yet in this project. Call push_context with action="new_chunk", heading, optional subheading, and content.'
            : 'Review existingChunks above. If your update belongs under an existing topic, call push_context with action="merge_chunk", targetChunkId, subheading, and content. Otherwise call push_context with action="new_chunk", heading, optional subheading, and content.',
      };
    }

    const content = input.content?.trim();
    if (!content) {
      throw new NotFoundException(
        'content is required when action is "new_chunk" or "merge_chunk".',
      );
    }

    const parsedSections = parseContentIntoSections(content, input.subheading);

    // Step 2: Merge into an existing chunk
    if (input.action === 'merge_chunk') {
      if (!input.targetChunkId) {
        throw new NotFoundException(
          'targetChunkId is required when action="merge_chunk". Call action="preview" first to inspect chunkIds.',
        );
      }

      const targetChunk = await this.prisma.memoryChunk.findFirst({
        where: {
          id: input.targetChunkId,
          memory: {
            workspaceId: auth.workspaceId,
            projectId: project.id,
          },
        },
        include: { sections: { orderBy: { orderIndex: 'asc' } } },
      });

      if (!targetChunk) {
        throw new NotFoundException(
          `Chunk "${input.targetChunkId}" not found in project "${project.slug}".`,
        );
      }

      const merged = await this.prisma.$transaction(async (tx) => {
        // Ensure legacy manual chunk content becomes a real section before merging
        if (targetChunk.sections.length === 0 && targetChunk.content.trim()) {
          await tx.chunkSection.create({
            data: {
              chunkId: targetChunk.id,
              orderIndex: 0,
              subheading: 'Overview',
              content: targetChunk.content.trim(),
              tokenCount: estimateTokens(
                `Overview ${targetChunk.content.trim()}`,
              ),
            },
          });
        }

        const currentSections = await tx.chunkSection.findMany({
          where: { chunkId: targetChunk.id },
          orderBy: { orderIndex: 'asc' },
        });
        let nextOrder = currentSections.length;
        const touchedSubheadings: string[] = [];

        for (const incoming of parsedSections) {
          const existingSec = currentSections.find(
            (s) =>
              s.subheading.trim().toLowerCase() ===
              incoming.subheading.trim().toLowerCase(),
          );

          if (existingSec) {
            const nextBody = input.replaceSection
              ? incoming.content
              : `${existingSec.content}\n\n${incoming.content}`;
            await tx.chunkSection.update({
              where: { id: existingSec.id },
              data: {
                content: nextBody,
                tokenCount: estimateTokens(
                  `${existingSec.subheading} ${nextBody}`,
                ),
              },
            });
            touchedSubheadings.push(
              `${existingSec.subheading} (${input.replaceSection ? 'replaced' : 'appended'})`,
            );
          } else {
            await tx.chunkSection.create({
              data: {
                chunkId: targetChunk.id,
                orderIndex: nextOrder++,
                subheading: incoming.subheading,
                content: incoming.content,
                tokenCount: estimateTokens(
                  `${incoming.subheading} ${incoming.content}`,
                ),
              },
            });
            touchedSubheadings.push(`${incoming.subheading} (added)`);
          }
        }

        await this.syncChunkContentAndTokens(
          tx,
          targetChunk.id,
          targetChunk.memoryId,
        );

        await tx.memoryVersion.create({
          data: {
            memoryId: targetChunk.memoryId,
            authorId: auth.userId,
            summary: `[MCP merge] ${targetChunk.heading ?? 'Chunk'} -> ${touchedSubheadings.join(', ')}`,
            changeType: VersionChangeType.CHUNK_UPDATED,
          },
        });

        return tx.memoryChunk.findUnique({
          where: { id: targetChunk.id },
          include: { sections: { orderBy: { orderIndex: 'asc' } } },
        });
      });

      const updatedHeadings = await this.listChunkHeadings(
        auth.workspaceId,
        project.id,
      );

      return {
        status: 'merged',
        project: { id: project.id, name: project.name, slug: project.slug },
        chunk: {
          chunkId: merged!.id,
          heading: merged!.heading,
          tokenCount: merged!.tokenCount,
          subheadings: merged!.sections.map((s) => ({
            sectionId: s.id,
            subheading: s.subheading,
            tokenCount: s.tokenCount,
          })),
        },
        allChunkHeadings: updatedHeadings,
      };
    }

    // Step 3: Create a brand-new chunk
    const heading = input.heading?.trim();
    if (!heading) {
      throw new NotFoundException(
        'heading is required when action="new_chunk".',
      );
    }

    const container = await this.getOrCreateProjectMemory(
      auth,
      project.id,
      project.name,
      project.slug,
    );

    const createdChunk = await this.prisma.$transaction(async (tx) => {
      const orderIndex = await tx.memoryChunk.count({
        where: { memoryId: container.id },
      });

      const sectionRows = parsedSections.map((s, idx) => ({
        orderIndex: idx,
        subheading: s.subheading,
        content: s.content,
        tokenCount: estimateTokens(`${s.subheading} ${s.content}`),
      }));

      const combinedContent = sectionRows
        .map((s) => `### ${s.subheading}\n${s.content}`)
        .join('\n\n');
      const chunkTokens =
        estimateTokens(heading) +
        sectionRows.reduce((sum, s) => sum + s.tokenCount, 0);

      const chunk = await tx.memoryChunk.create({
        data: {
          memoryId: container.id,
          orderIndex,
          heading,
          content: combinedContent,
          tokenCount: chunkTokens,
          sections: { create: sectionRows },
        },
        include: { sections: { orderBy: { orderIndex: 'asc' } } },
      });

      // Merge optional tags onto container memory
      if (input.tags?.length) {
        const mergedTags = Array.from(
          new Set([
            ...container.tags,
            ...input.tags.map((t) => t.trim().toLowerCase()).filter(Boolean),
          ]),
        );
        await tx.memory.update({
          where: { id: container.id },
          data: { tags: mergedTags },
        });
      }

      await this.syncChunkContentAndTokens(tx, chunk.id, container.id);

      await tx.memoryVersion.create({
        data: {
          memoryId: container.id,
          authorId: auth.userId,
          summary: `[MCP push] New chunk "${heading}" (${sectionRows.length} subheading${sectionRows.length === 1 ? '' : 's'})`,
          changeType: VersionChangeType.CHUNK_ADDED,
        },
      });

      return chunk;
    });

    const updatedHeadings = await this.listChunkHeadings(
      auth.workspaceId,
      project.id,
    );

    return {
      status: 'created',
      project: { id: project.id, name: project.name, slug: project.slug },
      chunk: {
        chunkId: createdChunk.id,
        heading: createdChunk.heading,
        tokenCount: createdChunk.tokenCount,
        subheadings: createdChunk.sections.map((s) => ({
          sectionId: s.id,
          subheading: s.subheading,
          tokenCount: s.tokenCount,
        })),
      },
      allChunkHeadings: updatedHeadings,
    };
  }

  // =========================================================================
  // TOOL 2: get_context (3-level compute-efficient drill-down, ZERO embeddings)
  // =========================================================================
  async getContext(auth: McpAuthContext, input: GetContextInput) {
    const project = await this.resolveProject(auth, input.project);

    // LEVEL 1: No chunk specified -> return lightweight index of ALL chunk headings
    if (!input.chunkId && !input.chunkHeading) {
      const chunks = await this.listChunkHeadings(auth.workspaceId, project.id);
      return {
        level: 'chunks',
        project: { id: project.id, name: project.name, slug: project.slug },
        totalChunks: chunks.length,
        chunks,
        nextStep:
          chunks.length === 0
            ? 'Project memory is empty. Use push_context to save project knowledge.'
            : 'Pick the relevant chunkId above and call get_context({ chunkId }) to list its subheadings without loading unnecessary paragraphs.',
      };
    }

    // Resolve target chunk
    const chunk = await this.prisma.memoryChunk.findFirst({
      where: {
        memory: {
          workspaceId: auth.workspaceId,
          projectId: project.id,
        },
        ...(input.chunkId
          ? { id: input.chunkId }
          : {
              heading: {
                contains: input.chunkHeading!.trim(),
                mode: 'insensitive',
              },
            }),
      },
      include: {
        sections: { orderBy: { orderIndex: 'asc' } },
      },
    });

    if (!chunk) {
      throw new NotFoundException(
        `Chunk not found in project "${project.slug}". Call get_context() with no arguments to see all chunk headings.`,
      );
    }

    // Support manual chunks created in UI before ChunkSection rows existed
    const effectiveSections =
      chunk.sections.length > 0
        ? chunk.sections
        : parseContentIntoSections(chunk.content).map((s, idx) => ({
            id: `virtual-${idx}`,
            subheading: s.subheading,
            content: s.content,
            tokenCount: estimateTokens(`${s.subheading} ${s.content}`),
            orderIndex: idx,
            updatedAt: chunk.updatedAt,
          }));

    // LEVEL 2: Chunk selected, no subheading/section selected -> return ONLY subheadings index
    if (!input.sectionId && !input.subheading && !input.includeAllSections) {
      return {
        level: 'subheadings',
        project: { id: project.id, name: project.name, slug: project.slug },
        chunkId: chunk.id,
        heading: chunk.heading || `Chunk #${chunk.orderIndex + 1}`,
        totalTokens: chunk.tokenCount,
        subheadings: effectiveSections.map((s) => ({
          sectionId: s.id,
          subheading: s.subheading,
          tokenCount: s.tokenCount,
          updatedAt: s.updatedAt.toISOString(),
        })),
        nextStep:
          'Call get_context({ chunkId, sectionId }) or get_context({ chunkId, subheading }) to read only the exact paragraph(s) you need. Pass includeAllSections: true only if you need the entire chunk.',
      };
    }

    // LEVEL 3: Read exact paragraph(s) for chosen subheading (or full chunk if requested)
    if (input.includeAllSections) {
      return {
        level: 'content',
        project: { id: project.id, name: project.name, slug: project.slug },
        chunkId: chunk.id,
        heading: chunk.heading || `Chunk #${chunk.orderIndex + 1}`,
        sections: effectiveSections.map((s) => ({
          sectionId: s.id,
          subheading: s.subheading,
          tokenCount: s.tokenCount,
          content: s.content,
        })),
      };
    }

    const matched = effectiveSections.filter((s) => {
      if (input.sectionId && s.id === input.sectionId) return true;
      if (
        input.subheading &&
        s.subheading.toLowerCase().includes(input.subheading.trim().toLowerCase())
      ) {
        return true;
      }
      return false;
    });

    if (matched.length === 0) {
      throw new NotFoundException(
        `Subheading not found inside chunk "${chunk.heading}". Available subheadings: ${effectiveSections.map((s) => s.subheading).join(', ')}`,
      );
    }

    return {
      level: 'content',
      project: { id: project.id, name: project.name, slug: project.slug },
      chunkId: chunk.id,
      heading: chunk.heading || `Chunk #${chunk.orderIndex + 1}`,
      sections: matched.map((s) => ({
        sectionId: s.id,
        subheading: s.subheading,
        tokenCount: s.tokenCount,
        content: s.content,
      })),
    };
  }
}
