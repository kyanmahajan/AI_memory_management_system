import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/tokens.util';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';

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
          select: { memories: true },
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
          select: { memories: true },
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
}
