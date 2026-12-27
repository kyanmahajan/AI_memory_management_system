"use client";

import { useEffect, useState } from "react";
import {
  Archive,
  ArrowDown,
  ArrowUp,
  Check,
  CheckCircle,
  Copy,
  PencilSimple,
  Plus,
  PushPin,
  Stack,
  Trash,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MemoryStatusIcon } from "@/components/shared/status-indicator";
import {
  useAddChunk,
  useDeleteChunk,
  useDeleteMemory,
  useMemory,
  useReorderChunks,
  useUpdateChunk,
  useUpdateMemory,
} from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { formatRelativeTime } from "@/lib/utils";
import type { MemoryChunk } from "@/types/memlayer";

export function MemoryInspectorContent({
  memoryId,
  onClose,
}: {
  memoryId: string;
  onClose?: () => void;
}) {
  const { data: memory, isLoading } = useMemory(memoryId);
  const { selectMemory } = useUiStore();

  const updateMemory = useUpdateMemory();
  const deleteMemory = useDeleteMemory();
  const addChunk = useAddChunk();
  const updateChunk = useUpdateChunk();
  const deleteChunk = useDeleteChunk();
  const reorderChunks = useReorderChunks();

  const [editingMeta, setEditingMeta] = useState(false);
  const [titleDraft, setTitleDraft] = useState("");
  const [contentDraft, setContentDraft] = useState("");
  const [tagsDraft, setTagsDraft] = useState("");

  const [newChunkOpen, setNewChunkOpen] = useState(false);
  const [newChunkHeading, setNewChunkHeading] = useState("");
  const [newChunkContent, setNewChunkContent] = useState("");

  const [editingChunkId, setEditingChunkId] = useState<string | null>(null);
  const [chunkHeadingDraft, setChunkHeadingDraft] = useState("");
  const [chunkContentDraft, setChunkContentDraft] = useState("");

  useEffect(() => {
    if (memory) {
      setTitleDraft(memory.title);
      setContentDraft(memory.content);
      setTagsDraft(memory.tags.join(", "));
      setEditingMeta(false);
      setEditingChunkId(null);
      setNewChunkOpen(false);
    }
  }, [memory?.id]);

  if (isLoading || !memory) {
    return (
      <div className="flex h-full items-center justify-center bg-[var(--surface-1)] p-6 text-[12.5px] text-[var(--text-tertiary)]">
        Loading memory...
      </div>
    );
  }

  const chunks = memory.chunks ?? [];
  const versions = memory.versions ?? [];

  const handleSaveMeta = async () => {
    if (!titleDraft.trim()) {
      toast.error("Title cannot be empty");
      return;
    }
    try {
      await updateMemory.mutateAsync({
        id: memory.id,
        data: {
          title: titleDraft.trim(),
          content: contentDraft,
          tags: tagsDraft
            .split(",")
            .map((t) => t.trim().toLowerCase())
            .filter(Boolean),
        },
      });
      setEditingMeta(false);
      toast.success("Memory updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Update failed");
    }
  };

  const handleAddChunk = async () => {
    if (!newChunkContent.trim()) {
      toast.error("Chunk content is required");
      return;
    }
    try {
      await addChunk.mutateAsync({
        memoryId: memory.id,
        heading: newChunkHeading.trim() || undefined,
        content: newChunkContent.trim(),
      });
      setNewChunkHeading("");
      setNewChunkContent("");
      setNewChunkOpen(false);
      toast.success("Chunk added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add chunk");
    }
  };

  const startEditChunk = (c: MemoryChunk) => {
    setEditingChunkId(c.id);
    setChunkHeadingDraft(c.heading ?? "");
    setChunkContentDraft(c.content);
  };

  const handleSaveChunk = async (chunkId: string) => {
    if (!chunkContentDraft.trim()) {
      toast.error("Chunk content cannot be empty");
      return;
    }
    try {
      await updateChunk.mutateAsync({
        memoryId: memory.id,
        chunkId,
        heading: chunkHeadingDraft.trim() || undefined,
        content: chunkContentDraft.trim(),
      });
      setEditingChunkId(null);
      toast.success("Chunk updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update chunk");
    }
  };

  const handleMoveChunk = async (index: number, direction: -1 | 1) => {
    const nextIndex = index + direction;
    if (nextIndex < 0 || nextIndex >= chunks.length) return;
    const ids = chunks.map((c) => c.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(nextIndex, 0, moved);
    try {
      await reorderChunks.mutateAsync({ memoryId: memory.id, chunkIds: ids });
      toast.success("Chunks reordered");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Reorder failed");
    }
  };

  return (
    <div className="flex h-full flex-col bg-[var(--surface-1)]">
      {/* Header */}
      <div className="flex h-[48px] shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-4">
        <div className="flex items-center gap-2">
          <MemoryStatusIcon status={memory.status} />
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(memory.code);
              toast.success(`Copied ${memory.code}`);
            }}
            className="inline-flex items-center gap-1 rounded-[4px] px-1.5 py-0.5 font-mono text-[12px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            {memory.code}
            <Copy size={11} aria-hidden="true" />
          </button>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => {
              updateMemory.mutate({ id: memory.id, data: { pinned: !memory.pinned } });
              toast.success(memory.pinned ? "Unpinned" : "Pinned");
            }}
            aria-label={memory.pinned ? "Unpin memory" : "Pin memory"}
            aria-pressed={memory.pinned}
          >
            <PushPin
              size={14}
              weight={memory.pinned ? "fill" : "regular"}
              className={memory.pinned ? "text-[var(--brand-text)]" : undefined}
            />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={() => setEditingMeta((v) => !v)}
            aria-label="Edit memory details"
          >
            <PencilSimple size={14} />
          </Button>
          {onClose && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onClose}
              aria-label="Close inspector"
            >
              <X size={14} />
            </Button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        {editingMeta ? (
          <div className="space-y-3 rounded-[8px] border border-[var(--border-default)] bg-[var(--surface-2)]/40 p-3">
            <Input
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              placeholder="Memory title"
            />
            <Textarea
              value={contentDraft}
              onChange={(e) => setContentDraft(e.target.value)}
              placeholder="Summary / body"
              className="min-h-[84px]"
            />
            <Input
              value={tagsDraft}
              onChange={(e) => setTagsDraft(e.target.value)}
              placeholder="Tags (comma-separated)"
            />
            <div className="flex justify-end gap-1.5">
              <Button size="xs" variant="ghost" onClick={() => setEditingMeta(false)}>
                Cancel
              </Button>
              <Button size="xs" onClick={handleSaveMeta}>
                <Check size={12} />
                Save
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <h2 className="text-[14.5px] font-semibold leading-[1.35] tracking-[-0.015em] text-[var(--text-primary)]">
              {memory.title}
            </h2>
            {memory.content ? (
              <p className="whitespace-pre-wrap text-[12.5px] leading-[1.6] text-[var(--text-secondary)]">
                {memory.content}
              </p>
            ) : (
              <p className="text-[12px] italic text-[var(--text-tertiary)]">
                No summary yet — click edit or add chunks below.
              </p>
            )}
            {memory.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {memory.tags.map((tag) => (
                  <Badge key={tag} variant="mono">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Quick Status Actions */}
        <div className="flex flex-wrap gap-1.5">
          {memory.status !== "VERIFIED" && (
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => {
                updateMemory.mutate({ id: memory.id, data: { status: "VERIFIED" } });
                toast.success(`${memory.code} verified`);
              }}
            >
              <CheckCircle size={13} className="text-[var(--status-success-text)]" />
              Verify
            </Button>
          )}
          {memory.status !== "ARCHIVED" && (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                updateMemory.mutate({ id: memory.id, data: { status: "ARCHIVED" } });
                toast.success(`${memory.code} archived`);
              }}
            >
              <Archive size={13} />
              Archive
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="text-[var(--status-danger-text)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)]"
            onClick={() => {
              deleteMemory.mutate(memory.id);
              selectMemory(null);
              toast.success(`${memory.code} deleted`);
            }}
          >
            <Trash size={13} />
            Delete
          </Button>
        </div>

        {/* Properties */}
        <div className="space-y-2 border-t border-[var(--border-subtle)] pt-4">
          <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
            Properties
          </h3>
          <dl className="grid grid-cols-[96px_1fr] items-center gap-y-2 text-[12px]">
            <dt className="text-[var(--text-tertiary)]">Status</dt>
            <dd className="flex items-center gap-1.5 text-[var(--text-primary)] lowercase">
              <MemoryStatusIcon status={memory.status} size={13} />
              <span className="capitalize">{memory.status.toLowerCase()}</span>
            </dd>
            <dt className="text-[var(--text-tertiary)]">Project</dt>
            <dd className="truncate text-[var(--text-primary)]">
              {memory.project?.name ?? "General"}
            </dd>
            <dt className="text-[var(--text-tertiary)]">Scope</dt>
            <dd>
              <Badge variant="neutral" className="capitalize">
                {memory.scope.toLowerCase()}
              </Badge>
            </dd>
            <dt className="text-[var(--text-tertiary)]">Type</dt>
            <dd className="capitalize text-[var(--text-primary)]">
              {memory.type.toLowerCase()}
            </dd>
            <dt className="text-[var(--text-tertiary)]">Tokens</dt>
            <dd className="font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
              {memory.tokenCount} tokens
            </dd>
            <dt className="text-[var(--text-tertiary)]">Updated</dt>
            <dd className="tabular-nums text-[var(--text-secondary)]">
              {formatRelativeTime(memory.updatedAt)}
            </dd>
          </dl>
        </div>

        {/* CHUNKS SECTION (Full Add / Edit / Reorder / Delete) */}
        <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
              <Stack size={12} aria-hidden="true" />
              Chunks ({chunks.length})
            </h3>
            <Button
              type="button"
              variant="secondary"
              size="xs"
              onClick={() => setNewChunkOpen((v) => !v)}
            >
              <Plus size={12} weight="bold" />
              Add Chunk
            </Button>
          </div>

          {newChunkOpen && (
            <div className="space-y-2 rounded-[7px] border border-[var(--brand-border)] bg-[var(--brand-soft)]/25 p-3">
              <Input
                value={newChunkHeading}
                onChange={(e) => setNewChunkHeading(e.target.value)}
                placeholder="Heading (optional)"
              />
              <Textarea
                value={newChunkContent}
                onChange={(e) => setNewChunkContent(e.target.value)}
                placeholder="Write chunk content..."
                className="min-h-[76px]"
              />
              <div className="flex justify-end gap-1.5">
                <Button size="xs" variant="ghost" onClick={() => setNewChunkOpen(false)}>
                  Cancel
                </Button>
                <Button size="xs" onClick={handleAddChunk} disabled={addChunk.isPending}>
                  {addChunk.isPending ? "Adding..." : "Save Chunk"}
                </Button>
              </div>
            </div>
          )}

          {chunks.length === 0 ? (
            <p className="rounded-[6px] border border-dashed border-[var(--border-default)] p-3 text-center text-[12px] text-[var(--text-tertiary)]">
              No chunks yet. Split long context into ordered chunks for clean reuse.
            </p>
          ) : (
            <div className="space-y-2">
              {chunks.map((chunk, idx) => (
                <div
                  key={chunk.id}
                  className="rounded-[7px] border border-[var(--border-default)] bg-[var(--surface-canvas)] p-3"
                >
                  {editingChunkId === chunk.id ? (
                    <div className="space-y-2">
                      <Input
                        value={chunkHeadingDraft}
                        onChange={(e) => setChunkHeadingDraft(e.target.value)}
                        placeholder="Heading (optional)"
                      />
                      <Textarea
                        value={chunkContentDraft}
                        onChange={(e) => setChunkContentDraft(e.target.value)}
                        className="min-h-[76px]"
                      />
                      <div className="flex justify-end gap-1.5">
                        <Button size="xs" variant="ghost" onClick={() => setEditingChunkId(null)}>
                          Cancel
                        </Button>
                        <Button size="xs" onClick={() => handleSaveChunk(chunk.id)}>
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="font-mono text-[10.5px] text-[var(--text-tertiary)]">
                            #{idx + 1}
                          </span>
                          <span className="truncate text-[12.5px] font-medium text-[var(--text-primary)]">
                            {chunk.heading || "Untitled chunk"}
                          </span>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveChunk(idx, -1)}
                            aria-label="Move chunk up"
                            className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowUp size={12} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === chunks.length - 1}
                            onClick={() => handleMoveChunk(idx, 1)}
                            aria-label="Move chunk down"
                            className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] disabled:opacity-30 cursor-pointer"
                          >
                            <ArrowDown size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => startEditChunk(chunk)}
                            aria-label="Edit chunk"
                            className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <PencilSimple size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteChunk.mutate({ memoryId: memory.id, chunkId: chunk.id });
                              toast.success("Chunk deleted");
                            }}
                            aria-label="Delete chunk"
                            className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--status-danger-soft)] hover:text-[var(--status-danger-text)] cursor-pointer"
                          >
                            <Trash size={12} />
                          </button>
                        </div>
                      </div>
                      {chunk.sections && chunk.sections.length > 0 ? (
                        <div className="mt-2 space-y-2 border-l border-[var(--border-default)] pl-2.5">
                          {chunk.sections.map((sec) => (
                            <div key={sec.id} className="space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11.5px] font-semibold text-[var(--brand-text)]">
                                  {sec.subheading}
                                </span>
                                <span className="font-mono text-[10px] tabular-nums text-[var(--text-tertiary)]">
                                  {sec.tokenCount} tok
                                </span>
                              </div>
                              <p className="whitespace-pre-wrap text-[12px] leading-[1.55] text-[var(--text-secondary)]">
                                {sec.content}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-[1.55] text-[var(--text-secondary)]">
                          {chunk.content}
                        </p>
                      )}
                      <div className="mt-2 font-mono text-[10.5px] tabular-nums text-[var(--text-tertiary)]">
                        {chunk.sections?.length
                          ? `${chunk.sections.length} subheading${chunk.sections.length === 1 ? "" : "s"} · `
                          : ""}
                        {chunk.tokenCount} tokens
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Version History */}
        {versions.length > 0 && (
          <div className="space-y-2.5 border-t border-[var(--border-subtle)] pt-4">
            <h3 className="text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
              Version History ({versions.length})
            </h3>
            <ol className="space-y-2.5 border-l border-[var(--border-default)] pl-3">
              {versions.map((ver) => (
                <li key={ver.id} className="relative space-y-0.5 text-[12px]">
                  <span
                    className="absolute -left-[16.5px] top-1.5 h-2 w-2 rounded-full border border-[var(--surface-1)] bg-[var(--brand-fill)]"
                    aria-hidden="true"
                  />
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[var(--text-primary)]">
                      {ver.author?.name ?? "You"}
                    </span>
                    <span className="font-mono text-[10.5px] text-[var(--text-tertiary)]">
                      {formatRelativeTime(ver.createdAt)}
                    </span>
                  </div>
                  <p className="text-[11.5px] leading-4 text-[var(--text-secondary)]">
                    {ver.summary}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>
  );
}
