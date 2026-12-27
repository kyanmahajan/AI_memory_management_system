import * as path from 'path';
import { NestFactory } from '@nestjs/core';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import { AppModule } from '../app.module';
import { ApiKeysService } from '../api-keys/api-keys.service';
import { McpService } from './mcp.service';

// Ensure backend/.env (DATABASE_URL, JWT_SECRET) loads regardless of caller cwd
process.chdir(path.resolve(__dirname, '..', '..'));

/**
 * Optional local stdio MCP entrypoint for clients like Claude Desktop.
 * Usage:
 *   MEMLAYER_API_KEY=ml_live_sk_... npm run mcp:stdio
 */
async function bootstrap() {
  const apiKey = process.env.MEMLAYER_API_KEY;
  if (!apiKey) {
    console.error('Error: MEMLAYER_API_KEY environment variable is required.');
    process.exit(1);
  }

  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
  });
  const apiKeysService = app.get(ApiKeysService);
  const mcpService = app.get(McpService);

  const auth = await apiKeysService.resolveAuthHeader(`Bearer ${apiKey}`);

  const server = new McpServer({
    name: 'memlayer-mcp',
    version: '1.0.0',
  });

  server.registerTool(
    'push_context',
    {
      title: 'Push Project Context',
      description:
        'Save project knowledge as Chunk (heading) -> Subheading -> Paragraph. Call action="preview" first to inspect existing chunk headings before deciding to merge_chunk or new_chunk.',
      inputSchema: {
        project: z.string().optional(),
        action: z.enum(['preview', 'new_chunk', 'merge_chunk']).default('preview'),
        heading: z.string().optional(),
        subheading: z.string().optional(),
        content: z.string().optional(),
        targetChunkId: z.string().optional(),
        replaceSection: z.boolean().optional(),
        tags: z.array(z.string()).optional(),
      },
    },
    async (args) => {
      try {
        const res = await mcpService.pushContext(auth, args);
        return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: 'text', text: err instanceof Error ? err.message : 'Failed' }],
        };
      }
    },
  );

  server.registerTool(
    'get_context',
    {
      title: 'Get Project Context (Hierarchical)',
      description:
        '3-level progressive drill-down without embeddings: (1) no args -> all chunk headings, (2) chunkId -> subheadings only, (3) chunkId + sectionId/subheading -> exact paragraph.',
      inputSchema: {
        project: z.string().optional(),
        chunkId: z.string().optional(),
        chunkHeading: z.string().optional(),
        sectionId: z.string().optional(),
        subheading: z.string().optional(),
        includeAllSections: z.boolean().optional(),
      },
    },
    async (args) => {
      try {
        const res = await mcpService.getContext(auth, args);
        return { content: [{ type: 'text', text: JSON.stringify(res, null, 2) }] };
      } catch (err) {
        return {
          isError: true,
          content: [{ type: 'text', text: err instanceof Error ? err.message : 'Failed' }],
        };
      }
    },
  );

  const transport = new StdioServerTransport();
  await server.connect(transport);
}

bootstrap().catch((err) => {
  console.error(err);
  process.exit(1);
});
