"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/brand-mark";
import { MemoryStatusIcon } from "@/components/shared/status-indicator";
import { memlayerApi } from "@/lib/api-client";
import { useAuthUser, useProjects } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import type { MemoryItem } from "@/types/memlayer";

export default function PlaygroundPage() {
  const router = useRouter();
  const { data: user } = useAuthUser();
  const { data: projects = [] } = useProjects(Boolean(user));
  const { selectMemory } = useUiStore();
  const [query, setQuery] = useState("");
  const [projectId, setProjectId] = useState("all");
  const [running, setRunning] = useState(false);
  const [results, setResults] = useState<MemoryItem[] | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setRunning(true);
    try {
      const hits = await memlayerApi.listMemories({
        q: query.trim() || undefined,
        projectId: projectId !== "all" ? projectId : undefined,
      });
      setResults(hits);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1100px] space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
          Search Memories & Chunks
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
          Live full-text PostgreSQL search across memory titles, summaries, codes, and chunk contents.
        </p>
      </div>

      <form
        onSubmit={handleSearch}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <MagnifyingGlass
            size={15}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search across all memories and chunks..."
            className="h-10 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-1)] pl-9 pr-3 text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:border-[var(--ring)] focus-visible:outline-none"
          />
        </div>
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="h-10 rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-1)] px-3 text-[13px] text-[var(--text-primary)]"
        >
          <option value="all">All Projects</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <Button type="submit" size="lg" disabled={running}>
          {running ? "Searching..." : "Search"}
        </Button>
      </form>

      {results === null ? (
        <EmptyState
          icon={<MagnifyingGlass size={22} />}
          title="Search your workspace"
          description="Enter keywords to query your PostgreSQL memories and chunks in real time."
        />
      ) : results.length === 0 ? (
        <EmptyState
          icon={<MagnifyingGlass size={22} />}
          title="No matches found"
          description="Try different keywords or switch the project scope."
        />
      ) : (
        <div className="space-y-3">
          <p className="font-mono text-[11.5px] text-[var(--text-tertiary)]">
            {results.length} {results.length === 1 ? "result" : "results"}
          </p>
          {results.map((m) => (
            <Card key={m.id} className="p-4 hover:border-[var(--border-strong)]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <MemoryStatusIcon status={m.status} size={14} />
                  <span className="font-mono text-[11.5px] text-[var(--text-tertiary)]">
                    {m.code}
                  </span>
                  <Badge variant="neutral" className="capitalize">
                    {m.scope.toLowerCase()}
                  </Badge>
                </div>
                <span className="font-mono text-[11px] tabular-nums text-[var(--text-tertiary)]">
                  {m._count?.chunks ?? 0} chunks · {m.tokenCount} tok
                </span>
              </div>
              <h3 className="mt-2 text-[14px] font-semibold text-[var(--text-primary)]">
                {m.title}
              </h3>
              {m.content && (
                <p className="mt-1 line-clamp-2 text-[12.5px] leading-5 text-[var(--text-secondary)]">
                  {m.content}
                </p>
              )}
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    selectMemory(m.id);
                    router.push("/memories");
                  }}
                  className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-text)] hover:underline cursor-pointer"
                >
                  Open in Explorer
                  <ArrowRight size={12} />
                </button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
