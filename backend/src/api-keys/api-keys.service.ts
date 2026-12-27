import { createHash, randomBytes } from 'crypto';
import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

export interface McpAuthContext {
  userId: string;
  workspaceId: string;
  boundProjectId: string | null;
  authType: 'api_key' | 'jwt';
}

export function hashApiKey(rawKey: string): string {
  return createHash('sha256').update(rawKey).digest('hex');
}

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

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

  async listKeys(userId: string) {
    return this.prisma.apiKey.findMany({
      where: {
        workspace: {
          members: { some: { userId } },
        },
      },
      select: {
        id: true,
        name: true,
        prefix: true,
        projectId: true,
        lastUsedAt: true,
        createdAt: true,
        project: {
          select: { id: true, name: true, slug: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createKey(userId: string, dto: CreateApiKeyDto) {
    const workspaceId = await this.getPrimaryWorkspaceId(userId);

    if (dto.projectId) {
      const proj = await this.prisma.project.findFirst({
        where: { id: dto.projectId, workspaceId },
      });
      if (!proj) {
        throw new NotFoundException('Project not found in your workspace');
      }
    }

    const rawSecret = `ml_live_sk_${randomBytes(24).toString('hex')}`;
    const prefix = `${rawSecret.slice(0, 16)}••••${rawSecret.slice(-4)}`;
    const keyHash = hashApiKey(rawSecret);

    const record = await this.prisma.apiKey.create({
      data: {
        workspaceId,
        projectId: dto.projectId ?? null,
        userId,
        name: dto.name.trim(),
        prefix,
        keyHash,
      },
      select: {
        id: true,
        name: true,
        prefix: true,
        projectId: true,
        createdAt: true,
        project: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    return {
      ...record,
      // Returned ONCE at creation time — never stored in plaintext
      fullKey: rawSecret,
    };
  }

  async revokeKey(userId: string, keyId: string) {
    const key = await this.prisma.apiKey.findFirst({
      where: {
        id: keyId,
        workspace: {
          members: { some: { userId } },
        },
      },
    });
    if (!key) {
      throw new NotFoundException('API key not found');
    }
    await this.prisma.apiKey.delete({ where: { id: keyId } });
    return { ok: true, id: keyId };
  }

  /**
   * Authenticates an incoming MCP request via either:
   *  - Bearer `ml_live_sk_...` API key (recommended for Claude/Cursor/agents)
   *  - Bearer JWT token (convenient for direct API tests)
   */
  async resolveAuthHeader(authHeader?: string): Promise<McpAuthContext> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException(
        'Missing Authorization: Bearer <API_KEY> header',
      );
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      throw new UnauthorizedException('Empty bearer token');
    }

    // 1. Scoped MemLayer API Key
    if (token.startsWith('ml_live_sk_')) {
      const keyHash = hashApiKey(token);
      const keyRecord = await this.prisma.apiKey.findUnique({
        where: { keyHash },
        select: {
          id: true,
          userId: true,
          workspaceId: true,
          projectId: true,
        },
      });
      if (!keyRecord) {
        throw new UnauthorizedException('Invalid or revoked API key');
      }

      // Fire-and-forget lastUsedAt update
      this.prisma.apiKey
        .update({
          where: { id: keyRecord.id },
          data: { lastUsedAt: new Date() },
        })
        .catch(() => {});

      return {
        userId: keyRecord.userId,
        workspaceId: keyRecord.workspaceId,
        boundProjectId: keyRecord.projectId,
        authType: 'api_key',
      };
    }

    // 2. JWT Fallback
    try {
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(token);
      const membership = await this.prisma.workspaceMember.findFirst({
        where: { userId: payload.sub },
        orderBy: { createdAt: 'asc' },
      });
      if (!membership) {
        throw new UnauthorizedException('Workspace not found for JWT user');
      }
      return {
        userId: payload.sub,
        workspaceId: membership.workspaceId,
        boundProjectId: null,
        authType: 'jwt',
      };
    } catch {
      throw new UnauthorizedException('Invalid API key or expired JWT token');
    }
  }
}
