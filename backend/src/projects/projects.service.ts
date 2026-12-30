import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { estimateTokens, slugify } from '../common/utils/tokens.util';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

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

@Injectable()
export class ProjectsService {
  constructor(private readonly prisma: PrismaService) {}

  private async getPrimaryWorkspaceId(userId: string): Promise<string> {
    const membership = await this.prisma.workspaceMember.findFirst({
      where: { userId },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) {
      throw new ForbiddenException('No workspace found for this user');
    }
    return membership.workspaceId;
  }

  async findAll(userId: string) {
    return this.prisma.project.findMany({
      where: {
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
      include: {
        _count: {
          select: { chunks: true, memories: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async findOne(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        workspace: {
          members: {
            some: { userId },
          },
        },
      },
      include: {
        _count: {
          select: { chunks: true, memories: true },
        },
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  async create(userId: string, dto: CreateProjectDto) {
    const workspaceId = await this.getPrimaryWorkspaceId(userId);
    const slug = slugify(dto.name) || `project-${Date.now()}`;

    const existing = await this.prisma.project.findUnique({
      where: { workspaceId_slug: { workspaceId, slug } },
    });
    if (existing) {
      throw new ConflictException(`Project "${dto.name}" already exists`);
    }

    return this.prisma.project.create({
      data: {
        workspaceId,
        ownerId: userId,
        name: dto.name,
        slug,
        description: dto.description,
        scope: dto.scope,
      },
    });
  }

  async update(userId: string, projectId: string, dto: UpdateProjectDto) {
    await this.findOne(userId, projectId);
    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description }
          : {}),
        ...(dto.scope !== undefined ? { scope: dto.scope } : {}),
      },
    });
  }

  async remove(userId: string, projectId: string) {
    await this.findOne(userId, projectId);
    await this.prisma.project.delete({ where: { id: projectId } });
    return { ok: true, id: projectId };
  }

  // -------------------------------------------------------------------------
  // Direct Project -> Chunks -> Subheadings -> Content CRUD
  // -------------------------------------------------------------------------

  private async syncChunkTokensAndContent(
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
    const tokenCount =
      estimateTokens(`${chunk.heading ?? ''} ${description}`) +
      chunk.sections.reduce((acc, s) => acc + s.tokenCount, 0);

    return tx.memoryChunk.update({
      where: { id: chunkId },
      data: {
        content: combinedContent,
        tokenCount,
      },
      include: {
        project: { select: { id: true, name: true, slug: true } },
        sections: { orderBy: { orderIndex: 'asc' } },
      },
    });
  }

  async listChunks(userId: string, projectId?: string, q?: string) {
    const search = q?.trim();
    const where: Prisma.MemoryChunkWhereInput = {
      project: {
        workspace: {
          members: { some: { userId } },
        },
      },
      ...(projectId && projectId !== 'all' ? { projectId } : {}),
      ...(search
        ? {
            OR: [
              { heading: { contains: search, mode: 'insensitive' } },
              { content: { contains: search, mode: 'insensitive' } },
              {
                sections: {
                  some: {
                    OR: [
                      { subheading: { contains: search, mode: 'insensitive' } },
                      { content: { contains: search, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.memoryChunk.findMany({
      where,
      include: {
        project: { select: { id: true, name: true, slug: true } },
        sections: { orderBy: { orderIndex: 'asc' } },
      },
      orderBy: [{ updatedAt: 'desc' }, { orderIndex: 'asc' }],
    });

    return rows.map((c) => ({
      ...c,
      description: readDescription(c.metadata),
    }));
  }

  async createChunk(
    userId: string,
    projectId: string,
    body: {
      heading: string;
      description?: string;
      subheading?: string;
      content?: string;
      sections?: { subheading: string; content: string }[];
    },
  ) {
    await this.findOne(userId, projectId);
    const heading = body.heading?.trim();
    if (!heading) {
      throw new BadRequestException('Chunk heading is required');
    }

    const description = body.description?.trim() || null;
    const rawSections =
      Array.isArray(body.sections) && body.sections.length > 0
        ? body.sections
        : body.content?.trim()
          ? [{ subheading: body.subheading?.trim() || 'Overview', content: body.content.trim() }]
          : [];

    const sectionRows = rawSections
      .map((s, idx) => ({
        orderIndex: idx,
        subheading: s.subheading?.trim() || 'Overview',
        content: s.content?.trim() || '',
      }))
      .filter((s) => s.content.length > 0)
      .map((s) => ({
        ...s,
        tokenCount: estimateTokens(`${s.subheading} ${s.content}`),
      }));

    const created = await this.prisma.$transaction(async (tx) => {
      const orderIndex = await tx.memoryChunk.count({ where: { projectId } });
      const combinedContent = sectionRows
        .map((s) => `### ${s.subheading}\n${s.content}`)
        .join('\n\n');
      const tokenCount =
        estimateTokens(`${heading} ${description ?? ''}`) +
        sectionRows.reduce((sum, s) => sum + s.tokenCount, 0);

      return tx.memoryChunk.create({
        data: {
          projectId,
          orderIndex,
          heading,
          content: combinedContent,
          tokenCount,
          metadata: description
            ? ({ description } as Prisma.InputJsonValue)
            : undefined,
          sections: sectionRows.length ? { create: sectionRows } : undefined,
        },
        include: {
          project: { select: { id: true, name: true, slug: true } },
          sections: { orderBy: { orderIndex: 'asc' } },
        },
      });
    });

    return { ...created, description: readDescription(created.metadata) };
  }

  async updateChunk(
    userId: string,
    projectId: string,
    chunkId: string,
    body: { heading?: string; description?: string },
  ) {
    await this.findOne(userId, projectId);
    const existing = await this.prisma.memoryChunk.findFirst({
      where: { id: chunkId, projectId },
    });
    if (!existing) throw new NotFoundException('Chunk not found');

    const prevMeta =
      existing.metadata &&
      typeof existing.metadata === 'object' &&
      !Array.isArray(existing.metadata)
        ? (existing.metadata as Record<string, unknown>)
        : {};

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.memoryChunk.update({
        where: { id: chunkId },
        data: {
          ...(body.heading !== undefined ? { heading: body.heading.trim() } : {}),
          ...(body.description !== undefined
            ? {
                metadata: {
                  ...prevMeta,
                  description: body.description.trim() || null,
                } as Prisma.InputJsonValue,
              }
            : {}),
        },
      });
      return this.syncChunkTokensAndContent(tx, chunkId);
    });

    return { ...updated!, description: readDescription(updated!.metadata) };
  }

  async deleteChunk(userId: string, projectId: string, chunkId: string) {
    await this.findOne(userId, projectId);
    const existing = await this.prisma.memoryChunk.findFirst({
      where: { id: chunkId, projectId },
    });
    if (!existing) throw new NotFoundException('Chunk not found');
    await this.prisma.memoryChunk.delete({ where: { id: chunkId } });
    return { ok: true, id: chunkId };
  }

  async addSection(
    userId: string,
    projectId: string,
    chunkId: string,
    body: { subheading: string; content: string },
  ) {
    await this.findOne(userId, projectId);
    const chunk = await this.prisma.memoryChunk.findFirst({
      where: { id: chunkId, projectId },
    });
    if (!chunk) throw new NotFoundException('Chunk not found');

    const subheading = body.subheading?.trim();
    const content = body.content?.trim();
    if (!subheading || !content) {
      throw new BadRequestException('Subheading and content are required');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const count = await tx.chunkSection.count({ where: { chunkId } });
      await tx.chunkSection.create({
        data: {
          chunkId,
          orderIndex: count,
          subheading,
          content,
          tokenCount: estimateTokens(`${subheading} ${content}`),
        },
      });
      return this.syncChunkTokensAndContent(tx, chunkId);
    });

    return { ...updated!, description: readDescription(updated!.metadata) };
  }

  async updateSection(
    userId: string,
    projectId: string,
    chunkId: string,
    sectionId: string,
    body: { subheading?: string; content?: string },
  ) {
    await this.findOne(userId, projectId);
    const section = await this.prisma.chunkSection.findFirst({
      where: { id: sectionId, chunkId, chunk: { projectId } },
    });
    if (!section) throw new NotFoundException('Subheading section not found');

    const nextSub = body.subheading !== undefined ? body.subheading.trim() : section.subheading;
    const nextContent = body.content !== undefined ? body.content.trim() : section.content;

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.chunkSection.update({
        where: { id: sectionId },
        data: {
          subheading: nextSub,
          content: nextContent,
          tokenCount: estimateTokens(`${nextSub} ${nextContent}`),
        },
      });
      return this.syncChunkTokensAndContent(tx, chunkId);
    });

    return { ...updated!, description: readDescription(updated!.metadata) };
  }

  async deleteSection(
    userId: string,
    projectId: string,
    chunkId: string,
    sectionId: string,
  ) {
    await this.findOne(userId, projectId);
    const section = await this.prisma.chunkSection.findFirst({
      where: { id: sectionId, chunkId, chunk: { projectId } },
    });
    if (!section) throw new NotFoundException('Subheading section not found');

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.chunkSection.delete({ where: { id: sectionId } });
      return this.syncChunkTokensAndContent(tx, chunkId);
    });

    return { ...updated!, description: readDescription(updated!.metadata) };
  }
}
