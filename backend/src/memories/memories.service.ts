import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, VersionChangeType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { estimateTokens } from '../common/utils/tokens.util';
import { CreateChunkDto } from './dto/create-chunk.dto';
import { CreateMemoryDto } from './dto/create-memory.dto';
import { QueryMemoriesDto } from './dto/query-memories.dto';
import { ReorderChunksDto } from './dto/reorder-chunks.dto';
import { UpdateChunkDto } from './dto/update-chunk.dto';
import { UpdateMemoryDto } from './dto/update-memory.dto';

@Injectable()
export class MemoriesService {
  constructor(private readonly prisma: PrismaService) {}

  private async resolveDefaultProject(userId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        workspace: {
          members: { some: { userId } },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    if (!project) {
      throw new ForbiddenException('No project available for this user');
    }
    return project;
  }

  private async assertProjectAccess(userId: string, projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: {
        id: projectId,
        workspace: {
          members: { some: { userId } },
        },
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    return project;
  }

  private async assertMemoryAccess(userId: string, memoryId: string) {
    const memory = await this.prisma.memory.findFirst({
      where: {
        id: memoryId,
        workspace: {
          members: { some: { userId } },
        },
      },
    });
    if (!memory) {
      throw new NotFoundException('Memory not found');
    }
    return memory;
  }

  private async recomputeMemoryTokenCount(
    tx: Prisma.TransactionClient,
    memoryId: string,
  ) {
    const mem = await tx.memory.findUnique({
      where: { id: memoryId },
      select: {
        title: true,
        content: true,
        chunks: { select: { tokenCount: true } },
      },
    });
    if (!mem) return;
    const baseTokens = estimateTokens(`${mem.title} ${mem.content}`);
    const chunkTokens = mem.chunks.reduce((sum, c) => sum + c.tokenCount, 0);
    await tx.memory.update({
      where: { id: memoryId },
      data: { tokenCount: baseTokens + chunkTokens },
    });
  }

  async findAll(userId: string, query: QueryMemoriesDto) {
    const where: Prisma.MemoryWhereInput = {
      workspace: {
        members: { some: { userId } },
      },
      ...(query.projectId ? { projectId: query.projectId } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.scope ? { scope: query.scope } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.tag ? { tags: { has: query.tag } } : {}),
      ...(query.q?.trim()
        ? {
            OR: [
              { title: { contains: query.q.trim(), mode: 'insensitive' } },
              { content: { contains: query.q.trim(), mode: 'insensitive' } },
              { code: { contains: query.q.trim(), mode: 'insensitive' } },
              {
                chunks: {
                  some: {
                    OR: [
                      {
                        heading: {
                          contains: query.q.trim(),
                          mode: 'insensitive',
                        },
                      },
                      {
                        content: {
                          contains: query.q.trim(),
                          mode: 'insensitive',
                        },
                      },
                    ],
                  },
                },
              },
            ],
          }
        : {}),
    };

    return this.prisma.memory.findMany({
      where,
      include: {
        project: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, avatarUrl: true } },
        _count: { select: { chunks: true, versions: true } },
      },
      orderBy: [{ pinned: 'desc' }, { updatedAt: 'desc' }],
    });
  }

  async findOne(userId: string, memoryId: string) {
    const memory = await this.prisma.memory.findFirst({
      where: {
        id: memoryId,
        workspace: {
          members: { some: { userId } },
        },
      },
      include: {
        project: { select: { id: true, name: true, slug: true } },
        author: { select: { id: true, name: true, email: true, avatarUrl: true } },
        chunks: {
          orderBy: { orderIndex: 'asc' },
          include: { sections: { orderBy: { orderIndex: 'asc' } } },
        },
        versions: {
          orderBy: { createdAt: 'desc' },
          take: 25,
          include: {
            author: { select: { id: true, name: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!memory) {
      throw new NotFoundException('Memory not found');
    }
    return memory;
  }

  async create(userId: string, dto: CreateMemoryDto) {
    const project = dto.projectId
      ? await this.assertProjectAccess(userId, dto.projectId)
      : await this.resolveDefaultProject(userId);

    const normalizedTags = (dto.tags ?? [])
      .map((t) => t.trim().toLowerCase())
      .filter(Boolean);

    const content = dto.content ?? '';
    const chunksInput = dto.chunks ?? [];

    return this.prisma.$transaction(async (tx) => {
      const tempCode = `MEM-TMP-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const chunkRecords = chunksInput.map((c, idx) => ({
        orderIndex: c.orderIndex ?? idx,
        heading: c.heading,
        content: c.content,
        tokenCount: estimateTokens(`${c.heading ?? ''} ${c.content}`),
        metadata: (c.metadata ?? undefined) as Prisma.InputJsonValue | undefined,
      }));

      const initialTokens =
        estimateTokens(`${dto.title} ${content}`) +
        chunkRecords.reduce((sum, c) => sum + c.tokenCount, 0);

      const created = await tx.memory.create({
        data: {
          code: tempCode,
          workspaceId: project.workspaceId,
          projectId: project.id,
          authorId: userId,
          title: dto.title,
          content,
          status: dto.status,
          scope: dto.scope,
          type: dto.type,
          tags: normalizedTags,
          pinned: dto.pinned ?? false,
          tokenCount: initialTokens,
          chunks: chunkRecords.length ? { create: chunkRecords } : undefined,
        },
      });

      const finalCode = `MEM-${1000 + created.seq}`;

      await tx.memoryVersion.create({
        data: {
          memoryId: created.id,
          authorId: userId,
          summary: `Created memory${chunkRecords.length ? ` with ${chunkRecords.length} chunk(s)` : ''}`,
          changeType: VersionChangeType.CREATED,
        },
      });

      return tx.memory.update({
        where: { id: created.id },
        data: { code: finalCode },
        include: {
          project: { select: { id: true, name: true, slug: true } },
          chunks: {
          orderBy: { orderIndex: 'asc' },
          include: { sections: { orderBy: { orderIndex: 'asc' } } },
        },
          _count: { select: { chunks: true, versions: true } },
        },
      });
    });
  }

  async update(userId: string, memoryId: string, dto: UpdateMemoryDto) {
    const existing = await this.assertMemoryAccess(userId, memoryId);
    if (dto.projectId) {
      await this.assertProjectAccess(userId, dto.projectId);
    }

    const normalizedTags =
      dto.tags !== undefined
        ? dto.tags.map((t) => t.trim().toLowerCase()).filter(Boolean)
        : undefined;

    return this.prisma.$transaction(async (tx) => {
      await tx.memory.update({
        where: { id: memoryId },
        data: {
          ...(dto.projectId !== undefined ? { projectId: dto.projectId } : {}),
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.content !== undefined ? { content: dto.content } : {}),
          ...(dto.status !== undefined ? { status: dto.status } : {}),
          ...(dto.scope !== undefined ? { scope: dto.scope } : {}),
          ...(dto.type !== undefined ? { type: dto.type } : {}),
          ...(normalizedTags !== undefined ? { tags: normalizedTags } : {}),
          ...(dto.pinned !== undefined ? { pinned: dto.pinned } : {}),
        },
      });

      await this.recomputeMemoryTokenCount(tx, memoryId);

      const changeType =
        dto.status === 'VERIFIED' && existing.status !== 'VERIFIED'
          ? VersionChangeType.VERIFIED
          : dto.status === 'ARCHIVED' && existing.status !== 'ARCHIVED'
            ? VersionChangeType.ARCHIVED
            : VersionChangeType.UPDATED;

      await tx.memoryVersion.create({
        data: {
          memoryId,
          authorId: userId,
          summary:
            changeType === VersionChangeType.VERIFIED
              ? 'Marked memory as verified'
              : changeType === VersionChangeType.ARCHIVED
                ? 'Archived memory'
                : 'Updated memory details',
          changeType,
        },
      });

      return tx.memory.findUnique({
        where: { id: memoryId },
        include: {
          project: { select: { id: true, name: true, slug: true } },
          chunks: {
          orderBy: { orderIndex: 'asc' },
          include: { sections: { orderBy: { orderIndex: 'asc' } } },
        },
          _count: { select: { chunks: true, versions: true } },
        },
      });
    });
  }

  async remove(userId: string, memoryId: string) {
    await this.assertMemoryAccess(userId, memoryId);
    await this.prisma.memory.delete({ where: { id: memoryId } });
    return { ok: true, id: memoryId };
  }

  // -------------------------------------------------------------------------
  // Chunks Management
  // -------------------------------------------------------------------------

  async listChunks(userId: string, memoryId: string) {
    await this.assertMemoryAccess(userId, memoryId);
    return this.prisma.memoryChunk.findMany({
      where: { memoryId },
      include: { sections: { orderBy: { orderIndex: 'asc' } } },
      orderBy: { orderIndex: 'asc' },
    });
  }

  async addChunk(userId: string, memoryId: string, dto: CreateChunkDto) {
    await this.assertMemoryAccess(userId, memoryId);

    return this.prisma.$transaction(async (tx) => {
      const count = await tx.memoryChunk.count({ where: { memoryId } });
      const chunk = await tx.memoryChunk.create({
        data: {
          memoryId,
          orderIndex: dto.orderIndex ?? count,
          heading: dto.heading,
          content: dto.content,
          tokenCount: estimateTokens(`${dto.heading ?? ''} ${dto.content}`),
          metadata: (dto.metadata ?? undefined) as
            | Prisma.InputJsonValue
            | undefined,
        },
      });

      await this.recomputeMemoryTokenCount(tx, memoryId);

      await tx.memoryVersion.create({
        data: {
          memoryId,
          authorId: userId,
          summary: `Added chunk${dto.heading ? ` "${dto.heading}"` : ` #${chunk.orderIndex + 1}`}`,
          changeType: VersionChangeType.CHUNK_ADDED,
        },
      });

      return chunk;
    });
  }

  async updateChunk(
    userId: string,
    memoryId: string,
    chunkId: string,
    dto: UpdateChunkDto,
  ) {
    await this.assertMemoryAccess(userId, memoryId);
    const existing = await this.prisma.memoryChunk.findFirst({
      where: { id: chunkId, memoryId },
    });
    if (!existing) {
      throw new NotFoundException('Chunk not found');
    }

    const nextHeading =
      dto.heading !== undefined ? dto.heading : existing.heading;
    const nextContent =
      dto.content !== undefined ? dto.content : existing.content;

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.memoryChunk.update({
        where: { id: chunkId },
        data: {
          ...(dto.heading !== undefined ? { heading: dto.heading } : {}),
          ...(dto.content !== undefined ? { content: dto.content } : {}),
          ...(dto.orderIndex !== undefined
            ? { orderIndex: dto.orderIndex }
            : {}),
          ...(dto.metadata !== undefined
            ? { metadata: dto.metadata as Prisma.InputJsonValue }
            : {}),
          tokenCount: estimateTokens(`${nextHeading ?? ''} ${nextContent}`),
        },
      });

      await this.recomputeMemoryTokenCount(tx, memoryId);

      await tx.memoryVersion.create({
        data: {
          memoryId,
          authorId: userId,
          summary: `Updated chunk${nextHeading ? ` "${nextHeading}"` : ''}`,
          changeType: VersionChangeType.CHUNK_UPDATED,
        },
      });

      return updated;
    });
  }

  async removeChunk(userId: string, memoryId: string, chunkId: string) {
    await this.assertMemoryAccess(userId, memoryId);
    const existing = await this.prisma.memoryChunk.findFirst({
      where: { id: chunkId, memoryId },
    });
    if (!existing) {
      throw new NotFoundException('Chunk not found');
    }

    return this.prisma.$transaction(async (tx) => {
      await tx.memoryChunk.delete({ where: { id: chunkId } });

      // Compact orderIndex for remaining chunks
      const remaining = await tx.memoryChunk.findMany({
        where: { memoryId },
        orderBy: { orderIndex: 'asc' },
        select: { id: true },
      });
      for (let i = 0; i < remaining.length; i++) {
        await tx.memoryChunk.update({
          where: { id: remaining[i].id },
          data: { orderIndex: i },
        });
      }

      await this.recomputeMemoryTokenCount(tx, memoryId);

      await tx.memoryVersion.create({
        data: {
          memoryId,
          authorId: userId,
          summary: `Deleted chunk${existing.heading ? ` "${existing.heading}"` : ''}`,
          changeType: VersionChangeType.CHUNK_DELETED,
        },
      });

      return { ok: true, id: chunkId };
    });
  }

  async reorderChunks(
    userId: string,
    memoryId: string,
    dto: ReorderChunksDto,
  ) {
    await this.assertMemoryAccess(userId, memoryId);
    return this.prisma.$transaction(async (tx) => {
      for (let i = 0; i < dto.chunkIds.length; i++) {
        await tx.memoryChunk.updateMany({
          where: { id: dto.chunkIds[i], memoryId },
          data: { orderIndex: i },
        });
      }
      await tx.memoryVersion.create({
        data: {
          memoryId,
          authorId: userId,
          summary: 'Reordered memory chunks',
          changeType: VersionChangeType.CHUNKS_REORDERED,
        },
      });
      return tx.memoryChunk.findMany({
        where: { memoryId },
        orderBy: { orderIndex: 'asc' },
      });
    });
  }
}
