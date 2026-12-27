"use client";

import { useState } from "react";
import { ArrowRight, Key, Plus, ShieldWarning, Trash } from "@phosphor-icons/react";
import Link from "next/link";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/components/shared/brand-mark";
import { SecretKeyField } from "@/components/shared/secret-key-field";
import {
  useApiKeys,
  useAuthUser,
  useCreateApiKey,
  useProjects,
  useRevokeApiKey,
} from "@/hooks/use-memlayer";
import { API_BASE_URL } from "@/lib/api-client";
import { formatRelativeTime } from "@/lib/utils";
import type { ApiKeyItem } from "@/types/memlayer";

export default function ApiKeysPage() {
  const { data: user } = useAuthUser();
  const { data: keys = [], isLoading } = useApiKeys(Boolean(user));
  const { data: projects = [] } = useProjects(Boolean(user));
  const createKey = useCreateApiKey();
  const revokeKey = useRevokeApiKey();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [projectId, setProjectId] = useState("");
  const [createdOnce, setCreatedOnce] = useState<ApiKeyItem | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const record = await createKey.mutateAsync({
        name: name.trim(),
        projectId: projectId || undefined,
      });
      setCreatedOnce(record);
      setName("");
      setProjectId("");
      toast.success("MCP API key created");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create key");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
            API Keys
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Create SHA-256 hashed bearer keys to connect Claude, Cursor, Gemini, or any MCP agent.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            setCreatedOnce(null);
            setDialogOpen(true);
          }}
        >
          <Plus size={14} weight="bold" />
          Create API Key
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-4">
          <div className="space-y-2">
            <h2 className="text-[14px] font-semibold text-[var(--text-primary)]">
              MCP Authentication
            </h2>
            <p className="text-[12.5px] leading-5 text-[var(--text-secondary)]">
              Pass your key as <code className="font-mono">Authorization: Bearer ml_live_sk_...</code> when connecting any MCP client to your MemLayer endpoint.
            </p>
          </div>
          <Link
            href="/integrations"
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--brand-text)] hover:underline"
          >
            Open MCP Setup Configs
            <ArrowRight size={13} />
          </Link>
          <div className="flex items-start gap-2.5 rounded-[8px] border border-[var(--status-danger-text)]/20 bg-[var(--status-danger-soft)] p-3.5 text-[12px] leading-5 text-[var(--status-danger-text)]">
            <ShieldWarning size={16} weight="fill" className="mt-0.5 shrink-0" />
            <p>
              Keys are hashed with SHA-256 in PostgreSQL and displayed <strong>only once</strong> at creation time.
            </p>
          </div>
        </div>

        <div className="space-y-5 lg:col-span-8">
          <Card>
            <CardHeader>
              <CardTitle>MCP Server Endpoint</CardTitle>
              <CardDescription>Streamable HTTP endpoint exposing <code className="font-mono">push_context</code> & <code className="font-mono">get_context</code>.</CardDescription>
            </CardHeader>
            <CardContent>
              <SecretKeyField
                value={`${API_BASE_URL}/mcp`}
                label="MCP Endpoint URL"
                defaultRevealed
                canReveal={false}
              />
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader>
              <CardTitle>Active Keys</CardTitle>
              <CardDescription>Revoke any key immediately to cut off agent access.</CardDescription>
            </CardHeader>

            {isLoading ? (
              <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)]">
                Loading keys...
              </div>
            ) : keys.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={<Key size={20} />}
                  title="No API keys yet"
                  description="Generate a key to connect Claude Code, Claude Desktop, Cursor, or any MCP agent."
                  action={
                    <Button
                      size="sm"
                      onClick={() => {
                        setCreatedOnce(null);
                        setDialogOpen(true);
                      }}
                    >
                      <Plus size={14} weight="bold" />
                      Create First Key
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[12.5px]">
                  <thead>
                    <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/50 text-[11px] uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                      <th className="px-5 py-2.5 font-medium">Name</th>
                      <th className="px-3 py-2.5 font-medium">Key Prefix</th>
                      <th className="px-3 py-2.5 font-medium">Scope</th>
                      <th className="px-3 py-2.5 font-medium">Last Used</th>
                      <th className="px-5 py-2.5 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-subtle)]">
                    {keys.map((k) => (
                      <tr key={k.id} className="hover:bg-[var(--surface-2)]/50">
                        <td className="px-5 py-3 font-medium text-[var(--text-primary)]">
                          {k.name}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11.5px] text-[var(--text-secondary)]">
                          {k.prefix}
                        </td>
                        <td className="px-3 py-3">
                          <Badge variant={k.project ? "brand" : "neutral"}>
                            {k.project ? k.project.name : "All projects"}
                          </Badge>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]">
                          {k.lastUsedAt ? formatRelativeTime(k.lastUsedAt) : "Never"}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Button
                            variant="ghost"
                            size="xs"
                            className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)]"
                            onClick={() => {
                              revokeKey.mutate(k.id);
                              toast.success(`Revoked "${k.name}"`);
                            }}
                          >
                            <Trash size={13} />
                            Revoke
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{createdOnce ? "Copy your MCP API key" : "Create MCP API Key"}</DialogTitle>
            <DialogDescription>
              {createdOnce
                ? "Copy this key now — it will never be shown again."
                : "Optionally bind this key to a single project or leave open to your entire workspace."}
            </DialogDescription>
          </DialogHeader>
          {createdOnce?.fullKey ? (
            <div className="space-y-4 p-5">
              <SecretKeyField
                value={createdOnce.fullKey}
                label="MCP API Key"
                defaultRevealed
              />
              <DialogFooter className="-mx-5 -mb-5">
                <Button size="sm" onClick={() => setDialogOpen(false)}>
                  Done
                </Button>
              </DialogFooter>
            </div>
          ) : (
            <form onSubmit={handleCreate} className="space-y-4 p-5">
              <div className="space-y-1.5">
                <label htmlFor="k-name" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Key Name
                </label>
                <Input
                  id="k-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g., Claude Code — Laptop"
                  required
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="k-proj" className="text-[12px] font-medium text-[var(--text-primary)]">
                  Project Scope (optional)
                </label>
                <select
                  id="k-proj"
                  value={projectId}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
                >
                  <option value="">All Workspace Projects</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.slug})
                    </option>
                  ))}
                </select>
              </div>
              <DialogFooter className="-mx-5 -mb-5">
                <Button type="button" variant="ghost" size="sm" onClick={() => setDialogOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" disabled={createKey.isPending}>
                  Generate Key
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
