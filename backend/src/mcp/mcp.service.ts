import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { McpAuthContext } from '../api-keys/api-keys.service';
import { PrismaService } from '../prisma/prisma.service';
import { estimateTokens } from '../common/utils/tokens.util';

export interface SectionInput {
  subheading: string;
  content: string;
}

export interface PushContextInput {
  project?: string;
  action: 'preview' | 'new_chunk' | 'merge_chunk';
  heading?: string;
  description?: string;
  subheading?: string;
  content?: string;
  sections?: SectionInput[];
  targetChunkId?: string;
  replaceSection?: boolean;
}

export interface GetContextInput {
  project?: string;
  chunkId?: string;
  chunkHeading?: string;
  sectionId?: string;
  sectionIds?: string[];
  subheading?: string;
  subheadings?: string[];
  includeAllSections?: boolean;
}

interface ParsedSection {
  subheading: string;
  content: string;
}

/**
 * Extracts descriptive subheading + content pairs from explicit sections array,
 * an explicit subheading, or markdown `## ` / `### ` headings inside content.
 */
function parseIncomingSections(input: {
  sections?: SectionInput[];
  subheading?: string;
  content?: string;
}): ParsedSection[] {
  if (Array.isArray(input.sections) && input.sections.length > 0) {
    const cleaned = input.sections
      .map((s) => ({
        subheading: s.subheading?.trim() || '',
        content: s.content?.trim() || '',
      }))
      .filter((s) => s.subheading && s.content);

    if (cleaned.length === 0) {
      throw new BadRequestException(
        'Each item in sections must have a non-empty descriptive subheading and content.',
      );
    }
    return cleaned;
  }

  const trimmed = input.content?.trim();
  if (!trimmed) {
    throw new BadRequestException(
      'content (or sections) is required when action is "new_chunk" or "merge_chunk".',
    );
  }

  if (input.subheading?.trim()) {
    return [{ subheading: input.subheading.trim(), content: trimmed }];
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

function readDescription(metadata: Prisma.JsonValue | null): string | null {
  if (
    metadata &&
    typeof metadata === 'object' &&
    !Array.isArray(metadata) &&
    typeof (metadata as Record<string, unknown>).description === 'string'
  ) {
    return (metadata as Record<string, unknown>).description as string;
  }
  return null;
}

function formatSectionsText(
  heading: string,
  sections: Array<{ subheading: string; content: string }>,
): string {
  return [
    `# ${heading}`,
    ...sections.map((s) => `## ${s.subheading}\n${s.content}`),
  ].join('\n\n');
}

@Injectable()
export class McpService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Resolves the single active Project for this agent session.
   *
   * Strict scoping rule:
   * - If the API key / OAuth token is bound to a project (`auth.boundProjectId`),
   *   the agent is LOCKED to that project and cannot read or write any other project.
   * - Only unbound tokens (e.g. workspace JWT) can choose a project by arg.
   */
  private async resolveProject(auth: McpAuthContext, projectRef?: string) {
    const requestedRef = projectRef?.trim();

    if (auth.boundProjectId) {
      const bound = await this.prisma.project.findFirst({
        where: {
          id: auth.boundProjectId,
          workspaceId: auth.workspaceId,
        },
      });
      if (!bound) {
        throw new NotFoundException(
          'The project bound to this auth token no longer exists.',
        );
      }

      if (
        requestedRef &&
        requestedRef !== bound.id &&
        requestedRef.toLowerCase() !== bound.slug.toLowerCase() &&
        requestedRef.toLowerCase() !== bound.name.toLowerCase()
      ) {
        throw new ForbiddenException(
          `This token is strictly scoped to project "${bound.name}" (${bound.slug}). Access to "${requestedRef}" is denied.`,
        );
      }

      return bound;
    }

    if (requestedRef) {
      const matched = await this.prisma.project.findFirst({
        where: {
          workspaceId: auth.workspaceId,
          OR: [
            { id: requestedRef },
            { slug: requestedRef.toLowerCase() },
            { name: { equals: requestedRef, mode: 'insensitive' } },
          ],
        },
      });
      if (matched) return matched;
      throw new NotFoundException(
        `Project "${requestedRef}" not found in workspace.`,
      );
    }

    const first = await this.prisma.project.findFirst({
      where: { workspaceId: auth.workspaceId },
      orderBy: { createdAt: 'asc' },
    });
    if (!first) {
      throw new NotFoundException(
        'No projects exist in your workspace yet. Register a project during auth or create one first.',
      );
    }
    return first;
  }

  /**
   * Lists lightweight metadata of all chunks belonging directly to a project
   * (zero paragraph content bodies — minimal token cost).
   */
  private async listProjectChunkMetadata(projectId: string) {
    const chunks = await this.prisma.memoryChunk.findMany({
      where: { projectId },
      select: {
        id: true,
        orderIndex: true,
        heading: true,
        metadata: true,
        tokenCount: true,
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
      orderBy: { orderIndex: 'asc' },
    });

    return chunks.map((c) => ({
      chunkId: c.id,
      heading: c.heading || `Chunk #${c.orderIndex + 1}`,
      description: readDescription(c.metadata),
      tokenCount: c.tokenCount,
      sectionCount: c.sections.length,
      subheadings: c.sections.map((s) => ({
        sectionId: s.id,
        subheading: s.subheading,
        tokenCount: s.tokenCount,
      })),
      updatedAt: c.updatedAt.toISOString(),
    }));
  }

  private async syncChunkContentAndTokens(
    tx: Prisma.TransactionClient,
    chunkId: string,
  ) {
    const chunk = await tx.memoryChunk.findUnique({
      where: { id: chunkId },
      include: { sections: { orderBy: { orderIndex: 'asc' } } },
    });
    if (!chunk) return null;

    const combinedContent = chunk.sections
      .map((s) => `### ${s.subheading}\n${s.content}`)
      .join('\n\n');
    const description = readDescription(chunk.metadata) ?? '';
    const chunkTokens =
      estimateTokens(`${chunk.heading ?? ''} ${description}`) +
      chunk.sections.reduce((acc, s) => acc + s.tokenCount, 0);

    return tx.memoryChunk.update({
      where: { id: chunkId },
      data: {
        content: combinedContent,
        tokenCount: chunkTokens,
      },
      include: { sections: { orderBy: { orderIndex: 'asc' } } },
    });
  }

  // =========================================================================
  // TOOL 1: push_context (Project -> Chunks -> Subheadings -> Content)
  // =========================================================================
  async pushContext(auth: McpAuthContext, input: PushContextInput) {
    const project = await this.resolveProject(auth, input.project);
    const existingChunks = await this.listProjectChunkMetadata(project.id);

    // Step 1: Preview — agent inspects metadata of ALL chunks in the project
    if (input.action === 'preview') {
      return {
        project: { id: project.id, name: project.name, slug: project.slug },
        totalChunks: existingChunks.length,
        chunks: existingChunks,
        guidance:
          existingChunks.length === 0
            ? 'No chunks exist yet in this project. Call push_context with action="new_chunk", a descriptive heading, optional description, a descriptive subheading, and content.'
            : 'Review chunks metadata above and decide whether this belongs inside an existing chunk or deserves a new chunk. To fit inside an existing chunk: call action="merge_chunk" with targetChunkId, descriptive subheading, and content. To create a new chunk: call action="new_chunk" with descriptive heading, optional description, descriptive subheading, and content.',
      };
    }

    const parsedSections = parseIncomingSections({
      sections: input.sections,
      subheading: input.subheading,
      content: input.content,
    });

    // Step 2: Fit inside an existing chunk (add/append/replace descriptive subheadings)
    if (input.action === 'merge_chunk') {
      if (!input.targetChunkId?.trim()) {
        throw new BadRequestException(
          'targetChunkId is required when action="merge_chunk". Call action="preview" first to inspect chunk metadata.',
        );
      }

      const targetChunk = await this.prisma.memoryChunk.findFirst({
        where: {
          id: input.targetChunkId.trim(),
          projectId: project.id,
        },
        include: { sections: { orderBy: { orderIndex: 'asc' } } },
      });

      if (!targetChunk) {
        throw new NotFoundException(
          `Chunk "${input.targetChunkId}" not found in project "${project.slug}".`,
        );
      }

      const merged = await this.prisma.$transaction(async (tx) => {
        if (input.description?.trim()) {
          const prevMeta =
            targetChunk.metadata &&
            typeof targetChunk.metadata === 'object' &&
            !Array.isArray(targetChunk.metadata)
              ? (targetChunk.metadata as Record<string, unknown>)
              : {};
          await tx.memoryChunk.update({
            where: { id: targetChunk.id },
            data: {
              metadata: {
                ...prevMeta,
                description: input.description.trim(),
              } as Prisma.InputJsonValue,
            },
          });
        }

        const currentSections = await tx.chunkSection.findMany({
          where: { chunkId: targetChunk.id },
          orderBy: { orderIndex: 'asc' },
        });
        let nextOrder = currentSections.length;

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
          }
        }

        return this.syncChunkContentAndTokens(tx, targetChunk.id);
      });

      const updatedChunks = await this.listProjectChunkMetadata(project.id);

      return {
        status: 'merged',
        project: { id: project.id, name: project.name, slug: project.slug },
        chunk: {
          chunkId: merged!.id,
          heading: merged!.heading,
          description: readDescription(merged!.metadata),
          tokenCount: merged!.tokenCount,
          subheadings: merged!.sections.map((s) => ({
            sectionId: s.id,
            subheading: s.subheading,
            tokenCount: s.tokenCount,
          })),
        },
        chunks: updatedChunks,
      };
    }

    // Step 3: Create a new chunk directly under this project (no Memory layer)
    const heading = input.heading?.trim();
    if (!heading) {
      throw new BadRequestException(
        'heading is required when action="new_chunk".',
      );
    }

    const description = input.description?.trim() || null;

    const createdChunk = await this.prisma.$transaction(async (tx) => {
      const orderIndex = await tx.memoryChunk.count({
        where: { projectId: project.id },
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
        estimateTokens(`${heading} ${description ?? ''}`) +
        sectionRows.reduce((sum, s) => sum + s.tokenCount, 0);

      return tx.memoryChunk.create({
        data: {
          projectId: project.id,
          orderIndex,
          heading,
          content: combinedContent,
          tokenCount: chunkTokens,
          metadata: description
            ? ({ description } as Prisma.InputJsonValue)
            : undefined,
          sections: { create: sectionRows },
        },
        include: { sections: { orderBy: { orderIndex: 'asc' } } },
      });
    });

    const updatedChunks = await this.listProjectChunkMetadata(project.id);

    return {
      status: 'created',
      project: { id: project.id, name: project.name, slug: project.slug },
      chunk: {
        chunkId: createdChunk.id,
        heading: createdChunk.heading,
        description: readDescription(createdChunk.metadata),
        tokenCount: createdChunk.tokenCount,
        subheadings: createdChunk.sections.map((s) => ({
          sectionId: s.id,
          subheading: s.subheading,
          tokenCount: s.tokenCount,
        })),
      },
      chunks: updatedChunks,
    };
  }

  // =========================================================================
  // TOOL 2: get_context (no args -> chunk metadata -> subheadings -> content)
  // =========================================================================
  async getContext(auth: McpAuthContext, input: GetContextInput) {
    const project = await this.resolveProject(auth, input.project);

    // LEVEL 1: Called with NO chunk selected -> metadata of ALL chunks in project
    if (!input.chunkId && !input.chunkHeading) {
      const chunks = await this.listProjectChunkMetadata(project.id);
      return {
        level: 'chunks',
        project: { id: project.id, name: project.name, slug: project.slug },
        totalChunks: chunks.length,
        chunks,
        nextStep:
          chunks.length === 0
            ? 'No chunks exist in this project yet. Use push_context to add knowledge.'
            : 'Call get_context({ chunkId }) for the relevant chunk to list its subheadings, then request one or multiple subheadings.',
      };
    }

    // Resolve target chunk strictly inside this project
    const chunk = await this.prisma.memoryChunk.findFirst({
      where: {
        projectId: project.id,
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
        `Chunk not found in project "${project.slug}". Call get_context() with no arguments to see all chunk metadata.`,
      );
    }

    const heading = chunk.heading || `Chunk #${chunk.orderIndex + 1}`;
    const description = readDescription(chunk.metadata);

    const requestedIds = new Set<string>(
      [
        ...(input.sectionIds ?? []),
        ...(input.sectionId ? [input.sectionId] : []),
      ]
        .map((id) => id.trim())
        .filter(Boolean),
    );
    const requestedNames = [
      ...(input.subheadings ?? []),
      ...(input.subheading ? [input.subheading] : []),
    ]
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);

    // LEVEL 2: Chunk selected, no subheadings requested -> return ONLY subheadings list
    if (
      requestedIds.size === 0 &&
      requestedNames.length === 0 &&
      !input.includeAllSections
    ) {
      return {
        level: 'subheadings',
        project: { id: project.id, name: project.name, slug: project.slug },
        chunkId: chunk.id,
        heading,
        description,
        totalTokens: chunk.tokenCount,
        subheadings: chunk.sections.map((s) => ({
          sectionId: s.id,
          subheading: s.subheading,
          tokenCount: s.tokenCount,
          updatedAt: s.updatedAt.toISOString(),
        })),
        nextStep:
          'Call get_context({ chunkId, sectionIds: [...] }) or get_context({ chunkId, subheadings: [...] }) to retrieve one or multiple subheadings. Pass includeAllSections: true only if you need every subheading in this chunk.',
      };
    }

    // LEVEL 3: Return text of the chosen subheading(s) (or entire chunk)
    const matched = input.includeAllSections
      ? chunk.sections
      : chunk.sections.filter((s) => {
          if (requestedIds.has(s.id)) return true;
          const lower = s.subheading.toLowerCase();
          return requestedNames.some((q) => lower.includes(q));
        });

    if (matched.length === 0) {
      throw new NotFoundException(
        `Subheading(s) not found inside chunk "${heading}". Available subheadings: ${chunk.sections.map((s) => s.subheading).join(', ')}`,
      );
    }

    const sectionsOut = matched.map((s) => ({
      sectionId: s.id,
      subheading: s.subheading,
      tokenCount: s.tokenCount,
      content: s.content,
    }));

    return {
      level: 'content',
      project: { id: project.id, name: project.name, slug: project.slug },
      chunkId: chunk.id,
      heading,
      description,
      matchedCount: sectionsOut.length,
      sections: sectionsOut,
      text: formatSectionsText(heading, sectionsOut),
    };
  }
}
