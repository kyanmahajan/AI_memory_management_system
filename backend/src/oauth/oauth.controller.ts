import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { renderAuthorizePage } from './oauth-html';
import { getPublicBaseUrl, OAuthService } from './oauth.service';

@Controller()
export class OAuthController {
  constructor(private readonly oauthService: OAuthService) {}

  // --- RFC 9728 Protected Resource Metadata ---
  @Get('.well-known/oauth-protected-resource')
  protectedResourceRoot(@Req() req: Request, @Res() res: Response) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.json(
      this.oauthService.getProtectedResourceMetadata(getPublicBaseUrl(req)),
    );
  }

  @Get('.well-known/oauth-protected-resource/v1/mcp')
  protectedResourceMcp(@Req() req: Request, @Res() res: Response) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.json(
      this.oauthService.getProtectedResourceMetadata(getPublicBaseUrl(req)),
    );
  }

  // --- RFC 8414 Authorization Server Metadata ---
  @Get('.well-known/oauth-authorization-server')
  authServerMetadata(@Req() req: Request, @Res() res: Response) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.json(
      this.oauthService.getAuthorizationServerMetadata(getPublicBaseUrl(req)),
    );
  }

  // --- RFC 7591 Dynamic Client Registration ---
  @Post('oauth/register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() body: any, @Res() res: Response) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const client = await this.oauthService.registerClient(body ?? {});
    return res.status(HttpStatus.CREATED).json(client);
  }

  // --- Authorization UI (GET shows MemLayer sign-in & consent page) ---
  @Get('oauth/authorize')
  async authorizeGet(@Query() query: Record<string, string>, @Res() res: Response) {
    const client = await this.oauthService.validateAuthorizeRequest({
      client_id: query.client_id,
      redirect_uri: query.redirect_uri,
      response_type: query.response_type,
      code_challenge: query.code_challenge,
      code_challenge_method: query.code_challenge_method,
    });

    const html = renderAuthorizePage({
      clientId: client.clientId,
      clientName: client.clientName,
      redirectUri: query.redirect_uri,
      codeChallenge: query.code_challenge,
      codeChallengeMethod: query.code_challenge_method,
      state: query.state ?? '',
      scope: query.scope ?? 'mcp:tools',
      resource: query.resource ?? '',
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    return res.send(html);
  }

  // --- Authorization Submit (POST validates credentials & redirects with PKCE code) ---
  @Post('oauth/authorize')
  async authorizePost(@Body() body: Record<string, string>, @Res() res: Response) {
    try {
      const { code } = await this.oauthService.authenticateAndCreateCode({
        client_id: body.client_id,
        redirect_uri: body.redirect_uri,
        code_challenge: body.code_challenge,
        code_challenge_method: body.code_challenge_method,
        scope: body.scope,
        resource: body.resource,
        email: body.email ?? '',
        password: body.password ?? '',
        project: body.project ?? '',
      });

      const redirect = new URL(body.redirect_uri);
      redirect.searchParams.set('code', code);
      if (body.state) redirect.searchParams.set('state', body.state);
      return res.redirect(302, redirect.toString());
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Invalid email or password';
      let clientName = 'MCP Client';
      try {
        const client = await this.oauthService.validateAuthorizeRequest({
          client_id: body.client_id,
          redirect_uri: body.redirect_uri,
          response_type: 'code',
          code_challenge: body.code_challenge,
          code_challenge_method: body.code_challenge_method,
        });
        clientName = client.clientName;
      } catch {
        // leave default
      }

      const html = renderAuthorizePage({
        clientId: body.client_id ?? '',
        clientName,
        redirectUri: body.redirect_uri ?? 'https://chatgpt.com',
        codeChallenge: body.code_challenge ?? '',
        codeChallengeMethod: body.code_challenge_method ?? 'S256',
        state: body.state ?? '',
        scope: body.scope ?? 'mcp:tools',
        resource: body.resource ?? '',
        email: body.email ?? '',
        project: body.project ?? '',
        error: message,
      });
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.status(HttpStatus.UNAUTHORIZED).send(html);
    }
  }

  // --- Token Exchange (supports form-urlencoded & JSON) ---
  @Post('oauth/token')
  @HttpCode(HttpStatus.OK)
  async token(@Body() body: any, @Res() res: Response) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Pragma', 'no-cache');
    const tokens = await this.oauthService.exchangeToken(body ?? {});
    return res.status(HttpStatus.OK).json(tokens);
  }
}
