"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy, Key, PlugsConnected } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { API_BASE_URL } from "@/lib/api-client";

const MCP_URL = `${API_BASE_URL}/mcp`;

const CLIENTS = {
  claude_code: {
    label: "Claude Code CLI",
    filename: "terminal",
    code: `claude mcp add --transport http memlayer ${MCP_URL} \\
  --header "Authorization: Bearer ml_live_sk_YOUR_KEY"`,
  },
  cursor: {
    label: "Cursor",
    filename: "~/.cursor/mcp.json",
    code: `{
  "mcpServers": {
    "memlayer": {
      "url": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer ml_live_sk_YOUR_KEY"
      }
    }
  }
}`,
  },
  claude_desktop: {
    label: "Claude Desktop (stdio)",
    filename: "claude_desktop_config.json",
    code: `{
  "mcpServers": {
    "memlayer": {
      "command": "node",
      "args": ["D:/Downloads/Memory_project/backend/dist/mcp/stdio.js"],
      "env": {
        "MEMLAYER_API_KEY": "ml_live_sk_YOUR_KEY"
      }
    }
  }
}`,
  },
  gemini: {
    label: "Gemini CLI",
    filename: "~/.gemini/settings.json",
    code: `{
  "mcpServers": {
    "memlayer": {
      "httpUrl": "${MCP_URL}",
      "headers": {
        "Authorization": "Bearer ml_live_sk_YOUR_KEY"
      }
    }
  }
}`,
  },
} as const;

type ClientKey = keyof typeof CLIENTS;

export default function IntegrationsPage() {
  const [tab, setTab] = useState<ClientKey>("cursor");
  const [copied, setCopied] = useState(false);
  const current = CLIENTS[tab];

  const handleCopy = async () => {
    await navigator.clipboard.writeText(current.code);
    setCopied(true);
    toast.success(`${current.label} config copied`);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="mx-auto w-full max-w-[1160px] space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
              MCP Server
            </h1>
            <Badge variant="success">Live · 2 Tools</Badge>
          </div>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Connect Claude, Cursor, Gemini CLI, or any MCP-compatible agent using zero-embedding hierarchical memory.
          </p>
        </div>
        <Button size="sm" asChild>
          <Link href="/api-keys">
            <Key size={14} />
            Create API Key
          </Link>
        </Button>
      </div>

      {/* Exposed Tools Documentation */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <code className="font-mono text-[14px] font-semibold text-[var(--brand-text)]">
              push_context
            </code>
            <Badge variant="brand">Write</Badge>
          </div>
          <p className="text-[12.5px] leading-5 text-[var(--text-secondary)]">
            Agents call <code className="font-mono">action: &quot;preview&quot;</code> first to see all previous chunk headings & subheadings, then decide whether to <code className="font-mono">merge_chunk</code> into an existing chunk or create a <code className="font-mono">new_chunk</code>.
          </p>
          <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-tertiary)]">
            preview → inspect headings → merge_chunk | new_chunk
          </div>
        </Card>

        <Card className="p-5 space-y-2.5">
          <div className="flex items-center justify-between">
            <code className="font-mono text-[14px] font-semibold text-[var(--status-success-text)]">
              get_context
            </code>
            <Badge variant="success">Read · 3 Levels</Badge>
          </div>
          <p className="text-[12.5px] leading-5 text-[var(--text-secondary)]">
            Compute-efficient progressive drill-down with zero embeddings:
          </p>
          <div className="rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-canvas)] p-2.5 font-mono text-[11px] text-[var(--text-tertiary)]">
            1) no args → chunk headings<br />
            2) chunkId → subheadings only<br />
            3) chunkId + sectionId → exact paragraph
          </div>
        </Card>
      </div>

      {/* Config Snippet Tabs */}
      <Card>
        <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 space-y-0">
          <div className="flex items-center gap-2">
            <PlugsConnected size={17} className="text-[var(--brand-text)]" />
            <div>
              <CardTitle>Connect Your Agent</CardTitle>
              <CardDescription>
                Endpoint: <code className="font-mono">{MCP_URL}</code> (Streamable HTTP)
              </CardDescription>
            </div>
          </div>
          <Link
            href="/memories"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-text)] hover:underline"
          >
            Inspect Stored Chunks
            <ArrowRight size={13} />
          </Link>
        </CardHeader>
        <CardContent>
          <div className="overflow-hidden rounded-[8px] border border-[var(--border-default)] bg-[var(--surface-canvas)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-2)]/60 px-2.5 py-1.5">
              <div className="flex items-center gap-1 overflow-x-auto">
                {(Object.keys(CLIENTS) as ClientKey[]).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setTab(k)}
                    className={`whitespace-nowrap rounded-[5px] px-2.5 py-1 text-[11.5px] font-medium cursor-pointer transition-colors ${
                      tab === k
                        ? "border border-[var(--border-default)] bg-[var(--surface-1)] text-[var(--text-primary)]"
                        : "border border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {CLIENTS[k].label}
                  </button>
                ))}
              </div>
              <Button size="xs" variant="ghost" onClick={handleCopy}>
                {copied ? <Check size={13} className="text-[var(--status-success-text)]" /> : <Copy size={13} />}
                <span>{copied ? "Copied" : "Copy"}</span>
              </Button>
            </div>
            <div className="border-b border-[var(--border-subtle)] px-3 py-1.5 font-mono text-[11px] text-[var(--text-tertiary)]">
              {current.filename}
            </div>
            <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-6 text-[var(--text-primary)]">
              <code>{current.code}</code>
            </pre>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
