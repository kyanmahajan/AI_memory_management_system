import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { MemoryScope, WorkspaceRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { slugify } from '../common/utils/tokens.util';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';
import type { GoogleProfilePayload } from './strategies/google.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  isGoogleConfigured(): boolean {
    const id = this.config.get<string>('GOOGLE_CLIENT_ID');
    const secret = this.config.get<string>('GOOGLE_CLIENT_SECRET');
    return Boolean(id && secret);
  }

  private sanitizeUser(user: {
    id: string;
    email: string;
    name: string;
    givenName: string | null;
    familyName: string | null;
    avatarUrl: string | null;
    lastLoginAt: Date | null;
    createdAt: Date;
  }) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      givenName: user.givenName,
      familyName: user.familyName,
      avatarUrl: user.avatarUrl,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
  }

  private async provisionDefaultWorkspace(
    tx: Parameters<Parameters<PrismaService['$transaction']>[0]>[0],
    user: { id: string; email: string; name: string; givenName?: string | null },
  ) {
    const baseSlug =
      slugify(user.givenName || user.email.split('@')[0]) || 'workspace';
    const uniqueSlug = `${baseSlug}-${user.id.slice(0, 6)}`;

    const workspace = await tx.workspace.create({
      data: {
        name: `${user.givenName || user.name}'s Workspace`,
        slug: uniqueSlug,
        plan: 'free',
      },
    });

    await tx.workspaceMember.create({
      data: {
        workspaceId: workspace.id,
        userId: user.id,
        role: WorkspaceRole.OWNER,
      },
    });

    await tx.project.create({
      data: {
        workspaceId: workspace.id,
        ownerId: user.id,
        name: 'General',
        slug: 'general',
        description:
          'Default collection for your personal and project memories.',
        scope: MemoryScope.PERSONAL,
      },
    });
  }

  async registerWithEmail(dto: RegisterDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const parts = dto.name.trim().split(/\s+/);
    const givenName = parts[0];
    const familyName = parts.slice(1).join(' ') || null;

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          name: dto.name.trim(),
          givenName,
          familyName,
          passwordHash,
          lastLoginAt: new Date(),
        },
      });
      await this.provisionDefaultWorkspace(tx, created);
      return created;
    });

    return this.sanitizeUser(user);
  }

  async loginWithEmail(dto: LoginDto) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email } });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException(
        user && !user.passwordHash
          ? 'This account uses Google sign-in. Please continue with Google.'
          : 'Invalid email or password',
      );
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    return this.sanitizeUser(updated);
  }

  /**
   * Upsert user details from Google OAuth.
   * For brand-new users, automatically provision a default Workspace
   * and "General" Project so they can start creating memories immediately.
   */
  async upsertGoogleUser(profile: GoogleProfilePayload) {
    const existing = await this.prisma.user.findUnique({
      where: { googleId: profile.googleId },
    });

    if (existing) {
      return this.prisma.user.update({
        where: { id: existing.id },
        data: {
          email: profile.email,
          name: profile.name,
          givenName: profile.givenName,
          familyName: profile.familyName,
          avatarUrl: profile.avatarUrl,
          locale: profile.locale,
          lastLoginAt: new Date(),
        },
      });
    }

    // Handle edge case where email already exists without googleId
    const byEmail = await this.prisma.user.findUnique({
      where: { email: profile.email },
    });
    if (byEmail) {
      return this.prisma.user.update({
        where: { id: byEmail.id },
        data: {
          googleId: profile.googleId,
          name: profile.name,
          givenName: profile.givenName,
          familyName: profile.familyName,
          avatarUrl: profile.avatarUrl,
          locale: profile.locale,
          lastLoginAt: new Date(),
        },
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          googleId: profile.googleId,
          email: profile.email,
          name: profile.name,
          givenName: profile.givenName,
          familyName: profile.familyName,
          avatarUrl: profile.avatarUrl,
          locale: profile.locale,
          lastLoginAt: new Date(),
        },
      });

      const baseSlug = slugify(profile.givenName || profile.email.split('@')[0]) || 'workspace';
      const uniqueSlug = `${baseSlug}-${user.id.slice(0, 6)}`;

      const workspace = await tx.workspace.create({
        data: {
          name: `${profile.givenName || profile.name}'s Workspace`,
          slug: uniqueSlug,
          plan: 'free',
        },
      });

      await tx.workspaceMember.create({
        data: {
          workspaceId: workspace.id,
          userId: user.id,
          role: WorkspaceRole.OWNER,
        },
      });

      await tx.project.create({
        data: {
          workspaceId: workspace.id,
          ownerId: user.id,
          name: 'General',
          slug: 'general',
          description: 'Default collection for your personal and project memories.',
          scope: MemoryScope.PERSONAL,
        },
      });

      return user;
    });
  }

  signSessionToken(user: { id: string; email: string }): string {
    return this.jwtService.sign({
      sub: user.id,
      email: user.email,
    });
  }

  getCookieOptions() {
    const isProd = this.config.get<string>('NODE_ENV') === 'production';
    return {
      httpOnly: true,
      secure: isProd,
      sameSite: (isProd ? 'none' : 'lax') as 'none' | 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
      path: '/',
    };
  }

  getCookieName(): string {
    return this.config.get<string>('COOKIE_NAME') || 'memlayer_session';
  }
}
