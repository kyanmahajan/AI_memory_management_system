"use client";

import Link from "next/link";
import {
  ArrowRight,
  Brain,
  FolderSimple,
  Plus,
  Stack,
  TextT,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/shared/brand-mark";
import { MemoryStatusIcon } from "@/components/shared/status-indicator";
import { MemoryInspectorContent } from "@/components/memory/memory-inspector";
import { useAuthUser, useMemories, useProjects } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { formatNumber, formatRelativeTime } from "@/lib/utils";
import { useState } from "react";

export default function DashboardPage() {
  const { data: user } = useAuthUser();
  const { activeProjectId, setCreateMemoryOpen } = useUiStore();
  const { data: memories = [], isLoading } = useMemories(
    { projectId: activeProjectId },
    Boolean(user),
  );
  const { data: projects = [] } = useProjects(Boolean(user));
  const [sheetMemoryId, setSheetMemoryId] = useState<string | null>(null);

  const totalChunks = memories.reduce((sum, m) => sum + (m._count?.chunks ?? 0), 0);
  const totalTokens = memories.reduce((sum, m) => sum + m.tokenCount, 0);
  const verifiedCount = memories.filter((m) => m.status === "VERIFIED").length;

  const stats = [
    {
      label: "Memories",
      value: formatNumber(memories.length),
      sub: `${verifiedCount} verified`,
      icon: Brain,
    },
    {
      label: "Chunks",
      value: formatNumber(totalChunks),
      sub: "ordered blocks",
      icon: Stack,
    },
    {
      label: "Estimated Tokens",
      value: formatNumber(totalTokens),
      sub: "across all records",
      icon: TextT,
    },
    {
      label: "Projects",
      value: formatNumber(projects.length),
      sub: "active collections",
      icon: FolderSimple,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-[1360px] space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[20px] font-semibold leading-7 tracking-[-0.025em] text-[var(--text-primary)]">
            Welcome, {user?.givenName || user?.name}
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Manage your workspace memories and ordered chunks directly in PostgreSQL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/collections">Manage Projects</Link>
          </Button>
          <Button size="sm" onClick={() => setCreateMemoryOpen(true)}>
            <Plus size={14} weight="bold" aria-hidden="true" />
            New Memory
          </Button>
        </div>
      </div>

      {/* Real Stats from PostgreSQL */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-medium text-[var(--text-secondary)]">
                  {s.label}
                </span>
                <Icon size={15} className="text-[var(--text-tertiary)]" aria-hidden="true" />
              </div>
              <div className="mt-2.5 text-[26px] font-semibold leading-8 tracking-[-0.03em] tabular-nums text-[var(--text-primary)]">
                {s.value}
              </div>
              <p className="mt-1 text-[11.5px] text-[var(--text-tertiary)]">{s.sub}</p>
            </Card>
          );
        })}
      </div>

      {/* Recent Memories Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Memories</CardTitle>
            <CardDescription>
              Live records from your Aiven PostgreSQL database. Click any row to edit or manage chunks.
            </CardDescription>
          </div>
          {memories.length > 0 && (
            <Link
              href="/memories"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-text)] hover:underline"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          )}
        </CardHeader>

        {isLoading ? (
          <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)]">
            Loading memories...
          </div>
        ) : memories.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Brain size={22} />}
              title="No memories yet"
              description="Your workspace is clean and ready. Create your first memory to organize notes, decisions, and reusable chunks."
              action={
                <Button size="sm" onClick={() => setCreateMemoryOpen(true)}>
                  <Plus size={14} weight="bold" />
                  Create First Memory
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/50 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                  <th className="px-5 py-2.5">Memory</th>
                  <th className="px-3 py-2.5">Project</th>
                  <th className="hidden sm:table-cell px-3 py-2.5">Scope</th>
                  <th className="px-3 py-2.5 text-right">Chunks</th>
                  <th className="px-3 py-2.5 text-right">Tokens</th>
                  <th className="px-5 py-2.5 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {memories.slice(0, 8).map((m) => (
                  <tr
                    key={m.id}
                    onClick={() => setSheetMemoryId(m.id)}
                    className="group cursor-pointer transition-colors hover:bg-[var(--surface-2)]/70"
                  >
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <MemoryStatusIcon status={m.status} size={14} />
                        <span className="shrink-0 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                          {m.code}
                        </span>
                        <span className="max-w-[260px] truncate text-[13px] font-medium text-[var(--text-primary)] group-hover:text-[var(--brand-text)]">
                          {m.title}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-[var(--text-secondary)]">
                      {m.project?.name ?? "General"}
                    </td>
                    <td className="hidden sm:table-cell px-3 py-3">
                      <Badge variant="neutral" className="capitalize">
                        {m.scope.toLowerCase()}
                      </Badge>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                      {m._count?.chunks ?? 0}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                      {m.tokenCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                      {formatRelativeTime(m.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Sheet open={Boolean(sheetMemoryId)} onOpenChange={(o) => !o && setSheetMemoryId(null)}>
        <SheetContent side="right" className="w-[min(460px,95vw)] p-0">
          <SheetTitle className="sr-only">Memory details</SheetTitle>
          {sheetMemoryId && (
            <MemoryInspectorContent
              memoryId={sheetMemoryId}
              onClose={() => setSheetMemoryId(null)}
            />
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
