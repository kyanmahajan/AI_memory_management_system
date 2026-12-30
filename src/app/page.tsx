"use client";

import Link from "next/link";
import {
  ArrowRight,
  FolderSimple,
  ListBullets,
  Plus,
  Stack,
  TextT,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/brand-mark";
import { useAuthUser, useProjectChunks, useProjects } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { formatNumber, formatRelativeTime } from "@/lib/utils";

export default function DashboardPage() {
  const { data: user } = useAuthUser();
  const { activeProjectId } = useUiStore();
  const { data: chunks = [], isLoading } = useProjectChunks(
    { projectId: activeProjectId },
    Boolean(user),
  );
  const { data: projects = [] } = useProjects(Boolean(user));

  const totalSubheadings = chunks.reduce((sum, c) => sum + c.sections.length, 0);
  const totalTokens = chunks.reduce((sum, c) => sum + c.tokenCount, 0);

  const stats = [
    {
      label: "Projects",
      value: formatNumber(projects.length),
      sub: "scoped workspaces",
      icon: FolderSimple,
    },
    {
      label: "Chunks",
      value: formatNumber(chunks.length),
      sub: "direct project chunks",
      icon: Stack,
    },
    {
      label: "Subheadings",
      value: formatNumber(totalSubheadings),
      sub: "descriptive sections",
      icon: ListBullets,
    },
    {
      label: "Estimated Tokens",
      value: formatNumber(totalTokens),
      sub: "across all chunks",
      icon: TextT,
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
            Direct Project → Chunks → Subheadings → Content context stored in PostgreSQL.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" asChild>
            <Link href="/collections">Manage Projects</Link>
          </Button>
          <Button size="sm" asChild>
            <Link href="/chunks">
              <Plus size={14} weight="bold" aria-hidden="true" />
              Open Chunks
            </Link>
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

      {/* Recent Project Chunks Table */}
      <Card className="overflow-hidden">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle>Recent Chunks</CardTitle>
            <CardDescription>
              Live chunks pushed via MCP or created manually inside your projects.
            </CardDescription>
          </div>
          {chunks.length > 0 && (
            <Link
              href="/chunks"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-text)] hover:underline"
            >
              View all
              <ArrowRight size={13} />
            </Link>
          )}
        </CardHeader>

        {isLoading ? (
          <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)]">
            Loading chunks...
          </div>
        ) : chunks.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={<Stack size={22} />}
              title="No chunks yet"
              description="Push context through MCP or open Chunks to create your first project chunk with descriptive subheadings."
              action={
                <Button size="sm" asChild>
                  <Link href="/chunks">
                    <Plus size={14} weight="bold" />
                    Create First Chunk
                  </Link>
                </Button>
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/50 text-[11px] font-medium uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                  <th className="px-5 py-2.5">Chunk Heading</th>
                  <th className="px-3 py-2.5">Project</th>
                  <th className="px-3 py-2.5 text-right">Subheadings</th>
                  <th className="px-3 py-2.5 text-right">Tokens</th>
                  <th className="px-5 py-2.5 text-right">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {chunks.slice(0, 10).map((c) => (
                  <tr
                    key={c.id}
                    className="group transition-colors hover:bg-[var(--surface-2)]/70"
                  >
                    <td className="px-5 py-3">
                      <Link href="/chunks" className="block min-w-0">
                        <div className="truncate text-[13px] font-medium text-[var(--text-primary)] group-hover:text-[var(--brand-text)]">
                          {c.heading || "Untitled Chunk"}
                        </div>
                        {c.description && (
                          <div className="truncate text-[11.5px] text-[var(--text-tertiary)]">
                            {c.description}
                          </div>
                        )}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-[12.5px] text-[var(--text-secondary)]">
                      {c.project?.name ?? "Project"}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                      {c.sections.length}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                      {c.tokenCount}
                    </td>
                    <td className="px-5 py-3 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                      {formatRelativeTime(c.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
