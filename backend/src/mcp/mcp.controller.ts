import {
  All,
  Controller,
  Get,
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
import {
  buildMemlayerPromptForProject,
  MEMLAYER_SYSTEM_PROMPT,
} from './mcp-prompt';
import { McpService } from './mcp.service';

@Controller('mcp')
export class McpController {
  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly mcpService: McpService,
  ) {}

  private buildServer(auth: McpAuthContext): McpServer {
    const server = new McpServer(
      {
        name: 'memlayer-mcp',
        version: '1.0.0',
      },
      {
        instructions: MEMLAYER_SYSTEM_PROMPT,
      },
    );

    // -----------------------------------------------------------------------
    // Prompt: memlayer_workflow (system prompt explaining the full flow)
    // -----------------------------------------------------------------------
    server.registerPrompt(
      'memlayer_workflow',
      {
        title: 'MemLayer Context Workflow',
        description:
          'System prompt explaining the Project -> Chunks -> Subheadings -> Content flow for push_context and get_context.',
        argsSchema: {
          project: z
            .string()
            .optional()
            .describe('Optional project label to include in the prompt.'),
        },
      },
      async (args) => ({
        description: 'MemLayer Project -> Chunks -> Subheadings -> Content workflow instructions',
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: buildMemlayerPromptForProject(args?.project),
            },
          },
        ],
      }),
    );

    // -----------------------------------------------------------------------
    // Tool 1: push_context
    // -----------------------------------------------------------------------
    server.registerTool(
      'push_context',
      {
        title: 'Push Project Context',
        description:
          'Save project knowledge directly under Project -> Chunks -> Subheadings -> Content (no memories layer). ' +
          'Workflow: (1) Always call with action="preview" first to retrieve metadata of all existing chunks in the registered project. ' +
          '(2) Decide whether to fit the new information into an existing chunk (action="merge_chunk" with targetChunkId) or create a new chunk (action="new_chunk" with heading). ' +
          '(3) Provide descriptive subheading(s) and write the text content.',
        inputSchema: {
          project: z
            .string()
            .optional()
            .describe('Optional only for unbound tokens. Tokens registered to a project at auth time are strictly locked to that project.'),
          action: z
            .enum(['preview', 'new_chunk', 'merge_chunk'])
            .default('preview')
            .describe(
              '"preview" returns metadata of all chunks in this project without saving; "new_chunk" creates a new chunk; "merge_chunk" adds/updates descriptive subheading(s) inside targetChunkId.',
            ),
          heading: z
            .string()
            .optional()
            .describe('Descriptive chunk heading (required for action="new_chunk").'),
          description: z
            .string()
            .optional()
            .describe('Optional short chunk metadata summary to help future routing.'),
          subheading: z
            .string()
            .optional()
            .describe(
              'Descriptive subheading inside the chunk. Markdown ## / ### headings inside content are also parsed automatically.',
            ),
          content: z
            .string()
            .optional()
            .describe('Text content to store under the subheading (required unless sections is provided).'),
          sections: z
            .array(
              z.object({
                subheading: z.string().describe('Descriptive subheading name.'),
                content: z.string().describe('Text content for this subheading.'),
              }),
            )
            .optional()
            .describe('Optional list of multiple descriptive subheading + content pairs to write in one call.'),
          targetChunkId: z
            .string()
            .optional()
            .describe('Existing chunkId to fit into (required for action="merge_chunk").'),
          replaceSection: z
            .boolean()
            .optional()
            .describe('If true during merge_chunk and the subheading already exists, replace its content instead of appending.'),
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
    // Tool 2: get_context (no args -> chunk metadata -> subheadings -> content)
    // -----------------------------------------------------------------------
    server.registerTool(
      'get_context',
      {
        title: 'Get Project Context',
        description:
          'Retrieve project context strictly from the registered project using 3-step progressive drill-down: ' +
          '(1) Call with NO arguments first to get metadata of all chunks. ' +
          '(2) Call with chunkId (or chunkHeading) to list the subheadings of that specific chunk. ' +
          '(3) Call with chunkId + sectionIds/subheadings (supports multiple subheadings at once) or sectionId/subheading to return the exact text content.',
        inputSchema: {
          project: z
            .string()
            .optional()
            .describe('Optional only for unbound tokens. Tokens registered to a project at auth time are strictly locked to that project.'),
          chunkId: z
            .string()
            .optional()
            .describe('Target chunkId returned from step 1.'),
          chunkHeading: z
            .string()
            .optional()
            .describe('Partial case-insensitive heading match if you do not have chunkId.'),
          sectionId: z
            .string()
            .optional()
            .describe('Single sectionId returned from step 2.'),
          sectionIds: z
            .array(z.string())
            .optional()
            .describe('Multiple sectionIds returned from step 2 to fetch together.'),
          subheading: z
            .string()
            .optional()
            .describe('Single partial case-insensitive subheading name.'),
          subheadings: z
            .array(z.string())
            .optional()
            .describe('Multiple partial case-insensitive subheading names to fetch together.'),
          includeAllSections: z
            .boolean()
            .optional()
            .describe('Set true only if you need every subheading inside the chosen chunk.'),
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
   * Plain-text system prompt endpoint: GET /v1/mcp/system-prompt
   * Handy for pasting directly into custom GPTs, Claude Projects, or agent configs.
   */
  @Get('system-prompt')
  getSystemPrompt(@Res() res: Response) {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Access-Control-Allow-Origin', '*');
    return res.status(200).send(MEMLAYER_SYSTEM_PROMPT);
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
        systemPromptEndpoint: '/v1/mcp/system-prompt',
        prompts: ['memlayer_workflow'],
        tools: ['push_context', 'get_context'],
        instructions: MEMLAYER_SYSTEM_PROMPT,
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
