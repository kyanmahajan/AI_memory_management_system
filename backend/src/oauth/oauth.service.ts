import { createHash, randomBytes } from 'crypto';
import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import { hashApiKey } from '../api-keys/api-keys.service';
import { AuthService } from '../auth/auth.service';
import { slugify } from '../common/utils/tokens.util';
import { PrismaService } from '../prisma/prisma.service';

export function getPublicBaseUrl(req: Request): string {
  if (process.env.PUBLIC_URL) {
    return process.env.PUBLIC_URL.replace(/\/+$/, '');
  }
  const forwardedProto = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(forwardedProto)
    ? forwardedProto[0]
    : forwardedProto?.split(',')[0]?.trim() || req.protocol || 'http';
  const host = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:4000';
  return `${proto}://${Array.isArray(host) ? host[0] : host}`;
}

function sha256Base64Url(input: string): string {
  return createHash('sha256').update(input).digest('base64url');
}

function sha256Hex(input: string): string {
  return createHash('sha256').update(input).digest('hex');
}

@Injectable()
export class OAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  getProtectedResourceMetadata(baseUrl: string) {
    return {
      resource: `${baseUrl}/v1/mcp`,
      authorization_servers: [baseUrl],
      scopes_supported: ['mcp:tools'],
      bearer_methods_supported: ['header'],
    };
  }

  getAuthorizationServerMetadata(baseUrl: string) {
    return {
      issuer: baseUrl,
      authorization_endpoint: `${baseUrl}/oauth/authorize`,
      token_endpoint: `${baseUrl}/oauth/token`,
      registration_endpoint: `${baseUrl}/oauth/register`,
      response_types_supported: ['code'],
      grant_types_supported: ['authorization_code', 'refresh_token'],
      code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: [
        'none',
        'client_secret_post',
        'client_secret_basic',
      ],
      scopes_supported: ['mcp:tools'],
    };
  }

  /**
   * RFC 7591 Dynamic Client Registration (used by ChatGPT & Claude.ai automatically).
   */
  async registerClient(body: {
    client_name?: string;
    redirect_uris?: string[];
    grant_types?: string[];
    response_types?: string[];
    token_endpoint_auth_method?: string;
  }) {
    const redirectUris = Array.isArray(body.redirect_uris)
      ? body.redirect_uris.filter((u) => typeof u === 'string' && u.trim().length > 0)
      : [];

    if (redirectUris.length === 0) {
      throw new BadRequestException('redirect_uris must be a non-empty array');
    }

    for (const uri of redirectUris) {
      let parsed: URL;
      try {
        parsed = new URL(uri);
      } catch {
        throw new BadRequestException(`Invalid redirect_uri: ${uri}`);
      }
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        throw new BadRequestException(`Unsupported redirect_uri protocol: ${uri}`);
      }
    }

    const clientId = `ml_client_${randomBytes(16).toString('hex')}`;
    const clientName = (body.client_name || 'MCP Client').slice(0, 80);

    const client = await this.prisma.oAuthClient.create({
      data: {
        clientId,
        clientName,
        redirectUris,
        grantTypes: body.grant_types?.length
          ? body.grant_types
          : ['authorization_code', 'refresh_token'],
        responseTypes: body.response_types?.length ? body.response_types : ['code'],
        tokenEndpointAuthMethod: body.token_endpoint_auth_method || 'none',
      },
    });

    return {
      client_id: client.clientId,
      client_name: client.clientName,
      redirect_uris: client.redirectUris,
      grant_types: client.grantTypes,
      response_types: client.responseTypes,
      token_endpoint_auth_method: client.tokenEndpointAuthMethod,
      client_id_issued_at: Math.floor(client.createdAt.getTime() / 1000),
    };
  }

  async validateAuthorizeRequest(params: {
    client_id?: string;
    redirect_uri?: string;
    response_type?: string;
    code_challenge?: string;
    code_challenge_method?: string;
  }) {
    if (params.response_type !== 'code') {
      throw new BadRequestException('Only response_type="code" is supported');
    }
    if (!params.client_id || !params.redirect_uri) {
      throw new BadRequestException('client_id and redirect_uri are required');
    }
    if (!params.code_challenge || params.code_challenge_method !== 'S256') {
      throw new BadRequestException(
        'PKCE code_challenge with code_challenge_method="S256" is required',
      );
    }

    const client = await this.prisma.oAuthClient.findUnique({
      where: { clientId: params.client_id },
    });
    if (!client) {
      throw new BadRequestException('Unknown client_id. Register via /oauth/register first.');
    }

    if (!client.redirectUris.includes(params.redirect_uri)) {
      throw new BadRequestException('redirect_uri does not match registered client');
    }

    return client;
  }

  async authenticateAndCreateCode(input: {
    client_id: string;
    redirect_uri: string;
    code_challenge: string;
    code_challenge_method: string;
    scope?: string;
    resource?: string;
    email: string;
    password: string;
    project: string;
  }) {
    const client = await this.validateAuthorizeRequest({
      client_id: input.client_id,
      redirect_uri: input.redirect_uri,
      response_type: 'code',
      code_challenge: input.code_challenge,
      code_challenge_method: input.code_challenge_method,
    });

    const projectName = input.project?.trim();
    if (!projectName) {
      throw new BadRequestException(
        'Project name or slug is required to authorize this agent.',
      );
    }

    const user = await this.authService.loginWithEmail({
      email: input.email,
      password: input.password,
    });

    const membership = await this.prisma.workspaceMember.findFirst({
      where: { userId: user.id },
      orderBy: { createdAt: 'asc' },
    });
    if (!membership) {
      throw new UnauthorizedException('No workspace found for this user');
    }

    // Resolve existing project (by slug or name) or create it for this workspace
    const projectSlug = slugify(projectName) || `project-${Date.now()}`;
    let project = await this.prisma.project.findFirst({
      where: {
        workspaceId: membership.workspaceId,
        OR: [
          { slug: projectSlug },
          { name: { equals: projectName, mode: 'insensitive' } },
          { id: projectName },
        ],
      },
    });
    if (!project) {
      project = await this.prisma.project.create({
        data: {
          workspaceId: membership.workspaceId,
          ownerId: user.id,
          name: projectName,
          slug: projectSlug,
          description: `Registered via OAuth by ${client.clientName}`,
        },
      });
    }

    const rawCode = randomBytes(32).toString('base64url');
    const codeHash = sha256Hex(rawCode);
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    await this.prisma.oAuthAuthCode.create({
      data: {
        codeHash,
        clientId: client.clientId,
        userId: user.id,
        workspaceId: membership.workspaceId,
        projectId: project.id,
        redirectUri: input.redirect_uri,
        codeChallenge: input.code_challenge,
        codeChallengeMethod: input.code_challenge_method,
        scope: input.scope || 'mcp:tools',
        resource: input.resource || null,
        expiresAt,
      },
    });

    return { code: rawCode, client, project };
  }

  /**
   * Issues a revocable `ml_live_sk_...` API key stored in `api_keys`,
   * strictly bound to the project selected during OAuth authorization.
   */
  private async mintAccessAndRefreshTokens(params: {
    userId: string;
    workspaceId: string;
    projectId: string | null;
    clientId: string;
    clientName: string;
    scope: string;
  }) {
    const rawKey = `ml_live_sk_${randomBytes(24).toString('hex')}`;
    const prefix = `${rawKey.slice(0, 16)}••••${rawKey.slice(-4)}`;

    await this.prisma.apiKey.create({
      data: {
        workspaceId: params.workspaceId,
        projectId: params.projectId,
        userId: params.userId,
        name: `OAuth: ${params.clientName}`.slice(0, 80),
        prefix,
        keyHash: hashApiKey(rawKey),
      },
    });

    const refreshToken = this.jwtService.sign(
      {
        sub: params.userId,
        workspaceId: params.workspaceId,
        projectId: params.projectId,
        clientId: params.clientId,
        clientName: params.clientName,
        scope: params.scope,
        typ: 'oauth_refresh',
      },
      { expiresIn: '90d' },
    );

    return {
      access_token: rawKey,
      token_type: 'Bearer',
      expires_in: 30 * 24 * 60 * 60, // 30 days
      refresh_token: refreshToken,
      scope: params.scope,
      ...(params.projectId ? { project_id: params.projectId } : {}),
    };
  }

  async exchangeToken(body: {
    grant_type?: string;
    code?: string;
    redirect_uri?: string;
    client_id?: string;
    code_verifier?: string;
    refresh_token?: string;
  }) {
    if (body.grant_type === 'authorization_code') {
      if (!body.code || !body.code_verifier || !body.redirect_uri) {
        throw new BadRequestException(
          'code, redirect_uri, and code_verifier are required',
        );
      }

      const codeHash = sha256Hex(body.code);
      const authCode = await this.prisma.oAuthAuthCode.findUnique({
        where: { codeHash },
      });

      if (!authCode || authCode.usedAt || authCode.expiresAt < new Date()) {
        throw new BadRequestException('Authorization code is invalid or expired');
      }

      if (authCode.redirectUri !== body.redirect_uri) {
        throw new BadRequestException('redirect_uri mismatch');
      }
      if (body.client_id && authCode.clientId !== body.client_id) {
        throw new BadRequestException('client_id mismatch');
      }

      // PKCE S256 verification
      const computedChallenge = sha256Base64Url(body.code_verifier);
      if (computedChallenge !== authCode.codeChallenge) {
        throw new BadRequestException('Invalid PKCE code_verifier');
      }

      // Mark single-use code as consumed
      await this.prisma.oAuthAuthCode.update({
        where: { id: authCode.id },
        data: { usedAt: new Date() },
      });

      const client = await this.prisma.oAuthClient.findUnique({
        where: { clientId: authCode.clientId },
      });

      return this.mintAccessAndRefreshTokens({
        userId: authCode.userId,
        workspaceId: authCode.workspaceId,
        projectId: authCode.projectId,
        clientId: authCode.clientId,
        clientName: client?.clientName || 'MCP Client',
        scope: authCode.scope,
      });
    }

    if (body.grant_type === 'refresh_token') {
      if (!body.refresh_token) {
        throw new BadRequestException('refresh_token is required');
      }
      try {
        const payload = await this.jwtService.verifyAsync<{
          sub: string;
          workspaceId: string;
          projectId?: string | null;
          clientId: string;
          clientName: string;
          scope: string;
          typ: string;
        }>(body.refresh_token);

        if (payload.typ !== 'oauth_refresh') {
          throw new UnauthorizedException('Invalid refresh token type');
        }

        return this.mintAccessAndRefreshTokens({
          userId: payload.sub,
          workspaceId: payload.workspaceId,
          projectId: payload.projectId ?? null,
          clientId: payload.clientId,
          clientName: payload.clientName || 'MCP Client',
          scope: payload.scope || 'mcp:tools',
        });
      } catch {
        throw new UnauthorizedException('Invalid or expired refresh_token');
      }
    }

    throw new BadRequestException(`Unsupported grant_type: ${body.grant_type}`);
  }
}
