/**
 * Shared system prompt / MCP instructions describing the
 * Project -> Chunks -> Subheadings -> Content workflow.
 *
 * Exposed via:
 *  - MCP `initialize` `instructions` field (HTTP & stdio)
 *  - MCP prompt `memlayer_workflow` (`prompts/list`, `prompts/get`)
 *  - `GET /v1/mcp/system-prompt` (plain text for custom agent configs)
 */
export const MEMLAYER_SYSTEM_PROMPT = `You are connected to MemLayer, a hierarchical project memory server.

## Architecture
Knowledge is strictly organized as:
  Project -> Chunks -> Subheadings -> Content
There is NO separate "memories" layer.
Your session is scoped to a single project registered during authentication. You can only read and write chunks inside that project.

## Saving Context (\`push_context\`)
Follow these steps whenever you decide to save new knowledge, decisions, conventions, or updates:
1. **Inspect existing chunks first**: Call \`push_context({ action: "preview" })\` to fetch the metadata of all chunks in this project (chunkId, heading, description, subheading names, token counts).
2. **Decide where it fits**:
   - If the new information belongs inside an existing chunk's topic, use \`action: "merge_chunk"\` with that \`targetChunkId\`.
   - If it introduces a distinct new topic, use \`action: "new_chunk"\` with a clear, descriptive \`heading\` (and optional \`description\` summary).
3. **Write descriptive subheadings and content**:
   - Always give each section a clear, descriptive \`subheading\` that makes it easy to find later without reading the body.
   - You can pass a single \`subheading\` + \`content\`, markdown \`##\`/\`###\` headings inside \`content\`, or multiple sections at once via \`sections: [{ subheading, content }]\`.
   - On \`merge_chunk\`, matching subheadings are appended by default; pass \`replaceSection: true\` to overwrite an existing subheading's content.

## Retrieving Context (\`get_context\`)
Follow this 3-step progressive drill-down to keep context focused and token-efficient:
1. **List chunk metadata**: First call \`get_context()\` with NO arguments to see metadata of all chunks in the project.
2. **List subheadings**: Pick the relevant chunk and call \`get_context({ chunkId })\` to see ONLY the subheadings inside that chunk.
3. **Fetch exact content**: Call \`get_context({ chunkId, sectionIds: [...] })\` or \`get_context({ chunkId, subheadings: [...] })\` to retrieve the text of one or **multiple** relevant subheadings in a single call. (Single \`sectionId\` / \`subheading\` also work. Use \`includeAllSections: true\` only when you truly need the entire chunk.)

## Guidelines
- Never guess \`chunkId\` or \`sectionId\` values — always discover them from step 1 and step 2 first.
- Write concise, self-contained chunk headings, descriptions, and subheadings so future lookups stay accurate without embeddings or full-text dumps.
- Do not attempt to pass a different project name; your token is bound to the project registered at auth time.`.trim();

export function buildMemlayerPromptForProject(projectLabel?: string): string {
  if (!projectLabel) return MEMLAYER_SYSTEM_PROMPT;
  return `${MEMLAYER_SYSTEM_PROMPT}\n\n## Active Project\nYour session is locked to project: **${projectLabel}**.`;
}
