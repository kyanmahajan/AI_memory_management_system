"use client";

import { useMemo, useState } from "react";
import {
  Brain,
  CaretDown,
  CaretRight,
  Kanban,
  ListBullets,
  MagnifyingGlass,
  Plus,
  PushPin,
  SidebarSimple,
  Table as TableIcon,
} from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { MemoryStatusIcon } from "@/components/shared/status-indicator";
import { EmptyState } from "@/components/shared/brand-mark";
import { MemoryInspectorContent } from "@/components/memory/memory-inspector";
import { useAuthUser, useMemories } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { MemoryScope, MemoryStatus } from "@/types/memlayer";

type ViewMode = "list" | "table" | "board";

const STATUS_GROUPS: { status: MemoryStatus; label: string }[] = [
  { status: "VERIFIED", label: "Verified" },
  { status: "ACTIVE", label: "Active" },
  { status: "REVIEW", label: "Needs Review" },
  { status: "ARCHIVED", label: "Archived" },
];

export default function MemoriesPage() {
  const { data: user } = useAuthUser();
  const {
    activeProjectId,
    selectedMemoryId,
    selectMemory,
    inspectorOpen,
    setInspectorOpen,
    setCreateMemoryOpen,
  } = useUiStore();

  const [query, setQuery] = useState("");
  const [scopeFilter, setScopeFilter] = useState<MemoryScope | "all">("all");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({
    ARCHIVED: true,
  });

  const { data: memories = [], isLoading } = useMemories(
    {
      q: query.trim() || undefined,
      projectId: activeProjectId !== "all" ? activeProjectId : undefined,
      scope: scopeFilter !== "all" ? scopeFilter : undefined,
    },
    Boolean(user),
  );

  const activeMemoryId = useMemo(() => {
    if (selectedMemoryId && memories.some((m) => m.id === selectedMemoryId)) {
      return selectedMemoryId;
    }
    return memories[0]?.id ?? null;
  }, [selectedMemoryId, memories]);

  const toggleGroup = (status: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [status]: !prev[status] }));
  };

  return (
    <div className="flex h-full min-h-0 overflow-hidden">
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Toolbar */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-2.5">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <div className="relative w-full max-w-[280px]">
              <MagnifyingGlass
                size={14}
                className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
              />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search memories & chunks..."
                aria-label="Search memories and chunks"
                className="h-8 w-full rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] pl-8 pr-2.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:border-[var(--ring)] focus-visible:outline-none"
              />
            </div>

            <select
              value={scopeFilter}
              onChange={(e) => setScopeFilter(e.target.value as MemoryScope | "all")}
              aria-label="Filter by scope"
              className="h-8 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] px-2 text-[12px] text-[var(--text-secondary)] cursor-pointer"
            >
              <option value="all">All Scopes</option>
              <option value="PERSONAL">Personal</option>
              <option value="PROJECT">Project</option>
              <option value="WORKSPACE">Workspace</option>
            </select>

            <span className="hidden sm:inline font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]">
              {memories.length} records
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="inline-flex items-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] p-0.5">
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                className={cn(
                  "rounded-[4px] p-1.5 cursor-pointer",
                  viewMode === "list" ? "bg-[var(--surface-3)] text-[var(--text-primary)]" : "text-[var(--text-tertiary)]",
                )}
              >
                <ListBullets size={14} />
              </button>
              <button
                type="button"
                aria-label="Table view"
                aria-pressed={viewMode === "table"}
                onClick={() => setViewMode("table")}
                className={cn(
                  "rounded-[4px] p-1.5 cursor-pointer",
                  viewMode === "table" ? "bg-[var(--surface-3)] text-[var(--text-primary)]" : "text-[var(--text-tertiary)]",
                )}
              >
                <TableIcon size={14} />
              </button>
              <button
                type="button"
                aria-label="Board view"
                aria-pressed={viewMode === "board"}
                onClick={() => setViewMode("board")}
                className={cn(
                  "rounded-[4px] p-1.5 cursor-pointer",
                  viewMode === "board" ? "bg-[var(--surface-3)] text-[var(--text-primary)]" : "text-[var(--text-tertiary)]",
                )}
              >
                <Kanban size={14} />
              </button>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="icon"
              aria-label="Toggle inspector"
              onClick={() => setInspectorOpen(!inspectorOpen)}
            >
              <SidebarSimple size={15} className="rotate-180" />
            </Button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="p-10 text-center text-[13px] text-[var(--text-tertiary)]">
              Loading memories from PostgreSQL...
            </div>
          ) : memories.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<Brain size={22} />}
                title={query || scopeFilter !== "all" ? "No matching memories" : "No memories created yet"}
                description={
                  query || scopeFilter !== "all"
                    ? "Try clearing your search or scope filter."
                    : "Create your first memory and split it into structured chunks."
                }
                action={
                  query || scopeFilter !== "all" ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setQuery("");
                        setScopeFilter("all");
                      }}
                    >
                      Clear Filters
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => setCreateMemoryOpen(true)}>
                      <Plus size={14} weight="bold" />
                      New Memory
                    </Button>
                  )
                }
              />
            </div>
          ) : viewMode === "list" ? (
            <div className="divide-y divide-[var(--border-subtle)]">
              {STATUS_GROUPS.map((group) => {
                const items = memories.filter((m) => m.status === group.status);
                if (items.length === 0) return null;
                const isCollapsed = Boolean(collapsedGroups[group.status]);
                return (
                  <section key={group.status}>
                    <div className="flex h-[36px] items-center justify-between bg-[var(--surface-sidebar)]/70 px-4">
                      <button
                        type="button"
                        onClick={() => toggleGroup(group.status)}
                        className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--text-primary)] cursor-pointer"
                      >
                        {isCollapsed ? (
                          <CaretRight size={13} className="text-[var(--text-tertiary)]" />
                        ) : (
                          <CaretDown size={13} className="text-[var(--text-tertiary)]" />
                        )}
                        <MemoryStatusIcon status={group.status} size={14} />
                        <span>{group.label}</span>
                        <span className="font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]">
                          {items.length}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setCreateMemoryOpen(true)}
                        aria-label={`Add memory to ${group.label}`}
                        className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Plus size={13} />
                      </button>
                    </div>

                    {!isCollapsed && (
                      <div className="divide-y divide-[var(--border-subtle)]">
                        {items.map((m) => {
                          const isSelected = activeMemoryId === m.id;
                          return (
                            <div
                              key={m.id}
                              role="button"
                              tabIndex={0}
                              onClick={() => selectMemory(m.id)}
                              onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                  e.preventDefault();
                                  selectMemory(m.id);
                                }
                              }}
                              className={cn(
                                "flex min-h-[42px] cursor-pointer items-center gap-2.5 px-4 py-1.5 transition-colors",
                                isSelected
                                  ? "bg-[var(--brand-soft)]/80"
                                  : "hover:bg-[var(--surface-2)]/65",
                              )}
                            >
                              <MemoryStatusIcon status={m.status} size={14} />
                              <span className="w-[74px] shrink-0 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                                {m.code}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[var(--text-primary)]">
                                {m.title}
                              </span>
                              {m.pinned && (
                                <PushPin
                                  size={12}
                                  weight="fill"
                                  className="shrink-0 text-[var(--brand-text)]"
                                />
                              )}
                              <span className="hidden md:inline font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                                {m._count?.chunks ?? 0} chunks
                              </span>
                              <Badge variant="neutral" className="hidden sm:inline-flex capitalize">
                                {m.scope.toLowerCase()}
                              </Badge>
                              <span className="hidden sm:inline w-[58px] shrink-0 text-right font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                                {formatRelativeTime(m.updatedAt)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          ) : viewMode === "table" ? (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/60 text-[11px] uppercase tracking-[0.04em] text-[var(--text-tertiary)]">
                    <th className="px-4 py-2.5 font-medium">Code</th>
                    <th className="px-3 py-2.5 font-medium">Title</th>
                    <th className="px-3 py-2.5 font-medium">Project</th>
                    <th className="px-3 py-2.5 text-right font-medium">Chunks</th>
                    <th className="px-3 py-2.5 text-right font-medium">Tokens</th>
                    <th className="px-4 py-2.5 text-right font-medium">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-[13px]">
                  {memories.map((m) => (
                    <tr
                      key={m.id}
                      onClick={() => selectMemory(m.id)}
                      className={cn(
                        "cursor-pointer transition-colors",
                        activeMemoryId === m.id
                          ? "bg-[var(--brand-soft)]/70"
                          : "hover:bg-[var(--surface-2)]/65",
                      )}
                    >
                      <td className="px-4 py-2.5 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                        {m.code}
                      </td>
                      <td className="max-w-[320px] truncate px-3 py-2.5 font-medium text-[var(--text-primary)]">
                        {m.title}
                      </td>
                      <td className="px-3 py-2.5 text-[12px] text-[var(--text-secondary)]">
                        {m.project?.name ?? "General"}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                        {m._count?.chunks ?? 0}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                        {m.tokenCount}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)] whitespace-nowrap">
                        {formatRelativeTime(m.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 p-4 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {STATUS_GROUPS.map((group) => {
                const items = memories.filter((m) => m.status === group.status);
                return (
                  <div
                    key={group.status}
                    className="flex flex-col gap-2.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/50 p-2.5"
                  >
                    <div className="flex items-center justify-between px-1">
                      <div className="flex items-center gap-2 text-[12.5px] font-medium text-[var(--text-primary)]">
                        <MemoryStatusIcon status={group.status} size={14} />
                        <span>{group.label}</span>
                      </div>
                      <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                        {items.length}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {items.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => selectMemory(m.id)}
                          className={cn(
                            "flex w-full flex-col gap-2 rounded-[7px] border bg-[var(--surface-1)] p-3 text-left transition-colors cursor-pointer",
                            activeMemoryId === m.id
                              ? "border-[var(--brand-border)] bg-[var(--brand-soft)]/30"
                              : "border-[var(--border-default)] hover:border-[var(--border-strong)]",
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                              {m.code}
                            </span>
                            <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                              {m._count?.chunks ?? 0} chunks
                            </span>
                          </div>
                          <p className="line-clamp-2 text-[12.5px] font-medium leading-4.5 text-[var(--text-primary)]">
                            {m.title}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Docked Right Inspector + Chunk Editor (xl+) */}
      {inspectorOpen && activeMemoryId && (
        <aside className="hidden xl:flex w-[390px] shrink-0 flex-col border-l border-[var(--border-subtle)] bg-[var(--surface-1)]">
          <MemoryInspectorContent
            memoryId={activeMemoryId}
            onClose={() => setInspectorOpen(false)}
          />
        </aside>
      )}

      {/* Tablet / Mobile Sheet Inspector */}
      <div className="xl:hidden">
        <Sheet
          open={inspectorOpen && Boolean(activeMemoryId)}
          onOpenChange={setInspectorOpen}
        >
          <SheetContent side="right" className="w-[min(440px,95vw)] p-0">
            <SheetTitle className="sr-only">Memory inspector</SheetTitle>
            {activeMemoryId && (
              <MemoryInspectorContent
                memoryId={activeMemoryId}
                onClose={() => setInspectorOpen(false)}
              />
            )}
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
