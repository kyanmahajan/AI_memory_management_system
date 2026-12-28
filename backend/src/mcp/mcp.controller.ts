import {
  All,
  Controller,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { Request, Response } from 'express';
import { z } from 'zod';
import { ApiKeysService, McpAuthContext } from '../api-keys/api-keys.service';
import { getPublicBaseUrl } from '../oauth/oauth.service';
import { McpService } from './mcp.service';

@Controller('mcp')
export class McpController {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly mcpService: McpService,
  ) {}

  private buildServer(auth: McpAuthContext): McpServer {
    const server = new McpServer({
      name: 'memlayer-mcp',
      version: '1.0.0',
    });

    // -----------------------------------------------------------------------
    // Tool 1: push_context
    // -----------------------------------------------------------------------
    server.registerTool(
      'push_context',
      {
        title: 'Push Project Context',
        description:
          'Save project knowledge into MemLayer as structured Chunk (heading) -> Subheading -> Paragraph memory. ' +
          'Workflow: call with action="preview" first to see all previous chunk headings and their subheadings so you can decide ' +
          'whether to merge into an existing chunk (action="merge_chunk" with targetChunkId) or create a new chunk (action="new_chunk" with heading). ' +
          'Every push also returns the updated list of all chunk headings in the project.',
        inputSchema: {
          project: z
            .string()
            .optional()
            .describe('Project slug or UUID. Optional if your API key is scoped to a project.'),
          action: z
            .enum(['preview', 'new_chunk', 'merge_chunk'])
            .default('preview')
            .describe(
              '"preview" returns existing chunk headings without saving; "new_chunk" creates a new chunk; "merge_chunk" appends/updates inside targetChunkId.',
            ),
          heading: z
            .string()
            .optional()
            .describe('Chunk heading / commit message (required for action="new_chunk").'),
          subheading: z
            .string()
            .optional()
            .describe(
              'Optional subheading inside the chunk. Markdown ## / ### headings inside content are also parsed automatically.',
            ),
          content: z
            .string()
            .optional()
            .describe('Paragraph content to store (required for new_chunk / merge_chunk).'),
          targetChunkId: z
            .string()
            .optional()
            .describe('Existing chunkId to merge into (required for action="merge_chunk").'),
          replaceSection: z
            .boolean()
            .optional()
            .describe('If true during merge_chunk and the subheading exists, replace its content instead of appending.'),
          tags: z
            .array(z.string())
            .optional()
            .describe('Optional tags for the project memory container.'),
        },
      },
      async (args) => {
        try {
          const result = await this.mcpService.pushContext(auth, args);
          return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          };
        } catch (err) {
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: err instanceof Error ? err.message : 'push_context failed',
              },
            ],
          };
        }
      },
    );

    // -----------------------------------------------------------------------
    // Tool 2: get_context (3-level drill-down, zero embeddings)
    // -----------------------------------------------------------------------
    server.registerTool(
      'get_context',
      {
        title: 'Get Project Context (Hierarchical)',
        description:
          'Retrieve project memory with zero embeddings using 3-level progressive drill-down: ' +
          '(1) Call with NO chunkId to list all chunk headings and subheading titles cheaply. ' +
          '(2) Call with chunkId (or chunkHeading) to list ONLY the subheadings inside that chunk. ' +
          '(3) Call with chunkId + sectionId (or subheading) to read ONLY the exact paragraph(s) you need.',
        inputSchema: {
          project: z
            .string()
            .optional()
            .describe('Project slug or UUID. Optional if your API key is scoped to a project.'),
          chunkId: z
            .string()
            .optional()
            .describe('Target chunkId returned from level 1.'),
          chunkHeading: z
            .string()
            .optional()
            .describe('Partial case-insensitive heading match if you do not have chunkId.'),
          sectionId: z
            .string()
            .optional()
            .describe('Specific sectionId returned from level 2 to read its exact content.'),
          subheading: z
            .string()
            .optional()
            .describe('Partial case-insensitive subheading name to read its exact content.'),
          includeAllSections: z
            .boolean()
            .optional()
            .describe('Set true only if you genuinely need every section inside the chosen chunk.'),
        },
      },
      async (args) => {
        try {
          const result = await this.mcpService.getContext(auth, args);
          return {
            content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
          };
        } catch (err) {
          return {
            isError: true,
            content: [
              {
                type: 'text',
                text: err instanceof Error ? err.message : 'get_context failed',
              },
            ],
          };
        }
      },
    );

    return server;
  }

  /**
   * Stateless Streamable HTTP MCP endpoint: POST /v1/mcp
   * Compatible with Claude Code, Claude Desktop (via mcp-remote / HTTP), Cursor, Gemini CLI, etc.
   */
  @All()
  async handleMcp(@Req() req: Request, @Res() res: Response) {
    if (req.method === 'GET') {
      return res.status(200).json({
        name: 'memlayer-mcp',
        version: '1.0.0',
        transport: 'streamable-http',
        mode: 'stateless',
        endpoint: '/v1/mcp',
        tools: ['push_context', 'get_context'],
        auth: 'Authorization: Bearer ml_live_sk_...',
      });
    }

    if (req.method === 'DELETE') {
      return res.status(204).send();
    }

    let auth: McpAuthContext;
    try {
      auth = await this.apiKeysService.resolveAuthHeader(
        req.headers.authorization,
      );
    } catch (err) {
      const baseUrl = getPublicBaseUrl(req);
      res.setHeader(
        'WWW-Authenticate',
        `Bearer realm="memlayer-mcp", resource_metadata="${baseUrl}/.well-known/oauth-protected-resource/v1/mcp", scope="mcp:tools"`,
      );
      const msg =
        err instanceof UnauthorizedException
          ? err.message
          : 'Unauthorized MCP request';
      return res.status(401).json({
        jsonrpc: '2.0',
        error: { code: -32001, message: msg },
        id: null,
      });
    }

    const server = this.buildServer(auth);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
    });

    res.on('close', () => {
      transport.close().catch(() => {});
      server.close().catch(() => {});
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (err) {
      if (!res.headersSent) {
        res.status(500).json({
          jsonrpc: '2.0',
          error: {
            code: -32603,
            message: err instanceof Error ? err.message : 'Internal MCP error',
          },
          id: null,
        });
      }
    }
  }
}
