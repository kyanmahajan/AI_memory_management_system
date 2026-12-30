"use client";

import { useMemo, useState } from "react";
import {
  Check,
  FolderSimple,
  MagnifyingGlass,
  PencilSimple,
  Plus,
  Stack,
  Trash,
  X,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EmptyState } from "@/components/shared/brand-mark";
import {
  useAddChunkSection,
  useAuthUser,
  useCreateProjectChunk,
  useDeleteChunkSection,
  useDeleteProjectChunk,
  useProjectChunks,
  useProjects,
  useUpdateChunkSection,
  useUpdateProjectChunk,
} from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { cn, formatRelativeTime } from "@/lib/utils";
import type { ChunkSection, ProjectChunk } from "@/types/memlayer";

export default function ChunksPage() {
  const { data: user } = useAuthUser();
  const { activeProjectId, setActiveProjectId } = useUiStore();
  const { data: projects = [] } = useProjects(Boolean(user));
  const [search, setSearch] = useState("");
  const { data: chunks = [], isLoading } = useProjectChunks(
    {
      projectId: activeProjectId !== "all" ? activeProjectId : undefined,
      q: search.trim() || undefined,
    },
    Boolean(user),
  );

  const createChunk = useCreateProjectChunk();
  const updateChunk = useUpdateProjectChunk();
  const deleteChunk = useDeleteProjectChunk();
  const addSection = useAddChunkSection();
  const updateSection = useUpdateChunkSection();
  const deleteSection = useDeleteChunkSection();

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedChunk: ProjectChunk | null = useMemo(() => {
    if (selectedId && chunks.some((c) => c.id === selectedId)) {
      return chunks.find((c) => c.id === selectedId) ?? null;
    }
    return chunks[0] ?? null;
  }, [chunks, selectedId]);

  // Create Chunk dialog state
  const [createOpen, setCreateOpen] = useState(false);
  const [newProjectId, setNewProjectId] = useState("");
  const [newHeading, setNewHeading] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newSubheading, setNewSubheading] = useState("");
  const [newContent, setNewContent] = useState("");

  // Edit Chunk header state
  const [editingHeader, setEditingHeader] = useState(false);
  const [editHeading, setEditHeading] = useState("");
  const [editDescription, setEditDescription] = useState("");

  // Add Subheading inline state
  const [addingSection, setAddingSection] = useState(false);
  const [secSubheading, setSecSubheading] = useState("");
  const [secContent, setSecContent] = useState("");

  // Edit Subheading inline state
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [editSecSubheading, setEditSecSubheading] = useState("");
  const [editSecContent, setEditSecContent] = useState("");

  const openCreateDialog = () => {
    const defaultProj =
      activeProjectId !== "all" ? activeProjectId : (projects[0]?.id ?? "");
    setNewProjectId(defaultProj);
    setNewHeading("");
    setNewDescription("");
    setNewSubheading("");
    setNewContent("");
    setCreateOpen(true);
  };

  const handleCreateChunk = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProject = newProjectId || projects[0]?.id;
    if (!targetProject || !newHeading.trim()) return;
    try {
      const created = await createChunk.mutateAsync({
        projectId: targetProject,
        heading: newHeading.trim(),
        description: newDescription.trim() || undefined,
        subheading: newSubheading.trim() || undefined,
        content: newContent.trim() || undefined,
      });
      setSelectedId(created.id);
      setCreateOpen(false);
      toast.success(`Chunk "${created.heading}" created`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create chunk");
    }
  };

  const startEditHeader = (chunk: ProjectChunk) => {
    setEditHeading(chunk.heading ?? "");
    setEditDescription(chunk.description ?? "");
    setEditingHeader(true);
  };

  const saveEditHeader = async () => {
    if (!selectedChunk?.projectId || !editHeading.trim()) return;
    try {
      await updateChunk.mutateAsync({
        projectId: selectedChunk.projectId,
        chunkId: selectedChunk.id,
        heading: editHeading.trim(),
        description: editDescription.trim(),
      });
      setEditingHeader(false);
      toast.success("Chunk updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update chunk");
    }
  };

  const handleDeleteChunk = async (chunk: ProjectChunk) => {
    if (!chunk.projectId) return;
    try {
      await deleteChunk.mutateAsync({
        projectId: chunk.projectId,
        chunkId: chunk.id,
      });
      if (selectedId === chunk.id) setSelectedId(null);
      toast.success(`Deleted chunk "${chunk.heading}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete chunk");
    }
  };

  const handleAddSection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChunk?.projectId || !secSubheading.trim() || !secContent.trim()) {
      return;
    }
    try {
      await addSection.mutateAsync({
        projectId: selectedChunk.projectId,
        chunkId: selectedChunk.id,
        subheading: secSubheading.trim(),
        content: secContent.trim(),
      });
      setSecSubheading("");
      setSecContent("");
      setAddingSection(false);
      toast.success("Subheading added");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to add subheading");
    }
  };

  const startEditSection = (sec: ChunkSection) => {
    setEditingSectionId(sec.id);
    setEditSecSubheading(sec.subheading);
    setEditSecContent(sec.content);
  };

  const saveEditSection = async (sec: ChunkSection) => {
    if (!selectedChunk?.projectId || !editSecSubheading.trim() || !editSecContent.trim()) {
      return;
    }
    try {
      await updateSection.mutateAsync({
        projectId: selectedChunk.projectId,
        chunkId: selectedChunk.id,
        sectionId: sec.id,
        subheading: editSecSubheading.trim(),
        content: editSecContent.trim(),
      });
      setEditingSectionId(null);
      toast.success("Subheading saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save subheading");
    }
  };

  const handleDeleteSection = async (sec: ChunkSection) => {
    if (!selectedChunk?.projectId) return;
    try {
      await deleteSection.mutateAsync({
        projectId: selectedChunk.projectId,
        chunkId: selectedChunk.id,
        sectionId: sec.id,
      });
      toast.success(`Removed "${sec.subheading}"`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to remove subheading");
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden">
      {/* Top Toolbar */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)] px-4 py-2.5">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full max-w-[280px]">
            <MagnifyingGlass
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]"
            />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search chunks & subheadings..."
              aria-label="Search chunks and subheadings"
              className="h-8 w-full rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] pl-8 pr-2.5 text-[12.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] focus-visible:border-[var(--ring)] focus-visible:outline-none"
            />
          </div>

          <select
            value={activeProjectId}
            onChange={(e) => setActiveProjectId(e.target.value)}
            aria-label="Filter by project"
            className="h-8 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] px-2 text-[12px] text-[var(--text-secondary)] cursor-pointer"
          >
            <option value="all">All Projects</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>

          <span className="hidden sm:inline font-mono text-[11.5px] tabular-nums text-[var(--text-tertiary)]">
            {chunks.length} {chunks.length === 1 ? "chunk" : "chunks"}
          </span>
        </div>

        <Button size="sm" onClick={openCreateDialog} disabled={projects.length === 0}>
          <Plus size={14} weight="bold" />
          New Chunk
        </Button>
      </div>

      {/* Main Split View: Chunks List (Left) | Subheadings & Content (Right) */}
      {isLoading ? (
        <div className="p-10 text-center text-[13px] text-[var(--text-tertiary)]">
          Loading chunks...
        </div>
      ) : chunks.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<Stack size={22} />}
            title={search ? "No matching chunks" : "No chunks yet"}
            description={
              search
                ? "Try a different search term or switch projects."
                : "Chunks pushed via MCP or created here appear directly under their Project -> Chunks -> Subheadings -> Content."
            }
            action={
              search ? (
                <Button variant="secondary" size="sm" onClick={() => setSearch("")}>
                  Clear Search
                </Button>
              ) : (
                <Button size="sm" onClick={openCreateDialog} disabled={projects.length === 0}>
                  <Plus size={14} weight="bold" />
                  Create First Chunk
                </Button>
              )
            }
          />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 overflow-hidden">
          {/* Chunks List */}
          <div className="w-full max-w-[380px] shrink-0 overflow-y-auto border-r border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/40">
            <div className="divide-y divide-[var(--border-subtle)]">
              {chunks.map((c) => {
                const isSelected = selectedChunk?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedId(c.id);
                      setEditingHeader(false);
                      setEditingSectionId(null);
                      setAddingSection(false);
                    }}
                    className={cn(
                      "flex w-full flex-col gap-1.5 px-4 py-3 text-left transition-colors cursor-pointer",
                      isSelected
                        ? "bg-[var(--brand-soft)]/80"
                        : "hover:bg-[var(--surface-2)]/60",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="truncate text-[13.5px] font-semibold text-[var(--text-primary)]">
                        {c.heading || "Untitled Chunk"}
                      </span>
                      <span className="shrink-0 font-mono text-[10.5px] tabular-nums text-[var(--text-tertiary)]">
                        {c.tokenCount} tok
                      </span>
                    </div>

                    {c.description && (
                      <p className="line-clamp-2 text-[12px] leading-4.5 text-[var(--text-secondary)]">
                        {c.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11px] text-[var(--text-tertiary)]">
                      <span className="inline-flex items-center gap-1 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-1)] px-1.5 py-0.5 text-[10.5px] text-[var(--text-secondary)]">
                        <FolderSimple size={11} />
                        {c.project?.name ?? "Project"}
                      </span>
                      <span className="font-mono tabular-nums">
                        {c.sections.length} {c.sections.length === 1 ? "subheading" : "subheadings"}
                      </span>
                      <span className="ml-auto font-mono tabular-nums">
                        {formatRelativeTime(c.updatedAt)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Chunk Detail -> Subheadings -> Content */}
          <div className="min-w-0 flex-1 overflow-y-auto bg-[var(--surface-canvas)] p-5 sm:p-6">
            {selectedChunk && (
              <div className="mx-auto max-w-[820px] space-y-5">
                {/* Breadcrumb */}
                <div className="flex items-center gap-1.5 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                  <FolderSimple size={12} />
                  <span>{selectedChunk.project?.name ?? "Project"}</span>
                  <span>/</span>
                  <span className="text-[var(--text-secondary)]">
                    {selectedChunk.heading || "Untitled Chunk"}
                  </span>
                </div>

                {/* Chunk Header */}
                <div className="rounded-[10px] border border-[var(--border-default)] bg-[var(--surface-1)] p-4">
                  {editingHeader ? (
                    <div className="space-y-3">
                      <Input
                        value={editHeading}
                        onChange={(e) => setEditHeading(e.target.value)}
                        placeholder="Chunk heading"
                      />
                      <Textarea
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                        placeholder="Short description / metadata summary"
                        rows={2}
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingHeader(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          size="sm"
                          onClick={saveEditHeader}
                          disabled={updateChunk.isPending}
                        >
                          <Check size={13} />
                          Save
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h1 className="text-[19px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
                          {selectedChunk.heading || "Untitled Chunk"}
                        </h1>
                        <p className="text-[13px] text-[var(--text-secondary)]">
                          {selectedChunk.description || "No description added yet."}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <Badge variant="neutral">
                            {selectedChunk.sections.length}{" "}
                            {selectedChunk.sections.length === 1 ? "subheading" : "subheadings"}
                          </Badge>
                          <Badge variant="neutral" className="font-mono">
                            {selectedChunk.tokenCount} tokens
                          </Badge>
                          <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                            Updated {formatRelativeTime(selectedChunk.updatedAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Edit chunk metadata"
                          onClick={() => startEditHeader(selectedChunk)}
                        >
                          <PencilSimple size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="Delete chunk"
                          className="text-[var(--text-tertiary)] hover:text-[var(--status-danger-text)]"
                          onClick={() => handleDeleteChunk(selectedChunk)}
                        >
                          <Trash size={14} />
                        </Button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Subheadings Section */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.05em] text-[var(--text-tertiary)]">
                      Subheadings &amp; Content
                    </h2>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => setAddingSection((v) => !v)}
                    >
                      <Plus size={13} weight="bold" />
                      Add Subheading
                    </Button>
                  </div>

                  {addingSection && (
                    <form
                      onSubmit={handleAddSection}
                      className="space-y-3 rounded-[9px] border border-[var(--brand-border)] bg-[var(--surface-1)] p-4"
                    >
                      <Input
                        value={secSubheading}
                        onChange={(e) => setSecSubheading(e.target.value)}
                        placeholder="Descriptive subheading (e.g., Auth Token Refresh Rules)"
                        required
                      />
                      <Textarea
                        value={secContent}
                        onChange={(e) => setSecContent(e.target.value)}
                        placeholder="Write the detailed content for this subheading..."
                        rows={4}
                        required
                      />
                      <div className="flex justify-end gap-2">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => setAddingSection(false)}
                        >
                          Cancel
                        </Button>
                        <Button type="submit" size="sm" disabled={addSection.isPending}>
                          Save Subheading
                        </Button>
                      </div>
                    </form>
                  )}

                  {selectedChunk.sections.length === 0 ? (
                    <div className="rounded-[9px] border border-dashed border-[var(--border-default)] p-6 text-center text-[13px] text-[var(--text-tertiary)]">
                      No subheadings inside this chunk yet. Click{" "}
                      <strong className="text-[var(--text-secondary)]">Add Subheading</strong> or
                      push via MCP.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedChunk.sections.map((sec) => {
                        const isEditing = editingSectionId === sec.id;
                        return (
                          <div
                            key={sec.id}
                            className="rounded-[9px] border border-[var(--border-default)] bg-[var(--surface-1)] p-4"
                          >
                            {isEditing ? (
                              <div className="space-y-3">
                                <Input
                                  value={editSecSubheading}
                                  onChange={(e) => setEditSecSubheading(e.target.value)}
                                />
                                <Textarea
                                  value={editSecContent}
                                  onChange={(e) => setEditSecContent(e.target.value)}
                                  rows={5}
                                />
                                <div className="flex justify-end gap-2">
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => setEditingSectionId(null)}
                                  >
                                    <X size={13} />
                                    Cancel
                                  </Button>
                                  <Button
                                    size="sm"
                                    onClick={() => saveEditSection(sec)}
                                    disabled={updateSection.isPending}
                                  >
                                    <Check size={13} />
                                    Save
                                  </Button>
                                </div>
                              </div>
                            ) : (
                              <>
                                <div className="flex items-start justify-between gap-2 pb-2">
                                  <h3 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                                    {sec.subheading}
                                  </h3>
                                  <div className="flex shrink-0 items-center gap-1.5">
                                    <span className="font-mono text-[10.5px] text-[var(--text-tertiary)]">
                                      {sec.tokenCount} tok
                                    </span>
                                    <button
                                      type="button"
                                      aria-label="Edit subheading"
                                      onClick={() => startEditSection(sec)}
                                      className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
                                    >
                                      <PencilSimple size={13} />
                                    </button>
                                    <button
                                      type="button"
                                      aria-label="Delete subheading"
                                      onClick={() => handleDeleteSection(sec)}
                                      className="rounded p-1 text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--status-danger-text)] cursor-pointer"
                                    >
                                      <Trash size={13} />
                                    </button>
                                  </div>
                                </div>
                                <div className="whitespace-pre-wrap text-[13px] leading-6 text-[var(--text-secondary)]">
                                  {sec.content}
                                </div>
                              </>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* New Chunk Dialog */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Chunk</DialogTitle>
            <DialogDescription>
              Add a new chunk directly under a project with an optional initial subheading.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateChunk} className="space-y-3.5 p-5">
            <div className="space-y-1.5">
              <label htmlFor="chunk-project" className="text-[12px] font-medium text-[var(--text-primary)]">
                Project
              </label>
              <select
                id="chunk-project"
                value={newProjectId}
                onChange={(e) => setNewProjectId(e.target.value)}
                required
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chunk-heading" className="text-[12px] font-medium text-[var(--text-primary)]">
                Heading
              </label>
              <Input
                id="chunk-heading"
                value={newHeading}
                onChange={(e) => setNewHeading(e.target.value)}
                placeholder="e.g., Authentication Architecture"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chunk-desc" className="text-[12px] font-medium text-[var(--text-primary)]">
                Description (optional)
              </label>
              <Input
                id="chunk-desc"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Short summary for chunk metadata lookup"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chunk-sub" className="text-[12px] font-medium text-[var(--text-primary)]">
                Initial Subheading (optional)
              </label>
              <Input
                id="chunk-sub"
                value={newSubheading}
                onChange={(e) => setNewSubheading(e.target.value)}
                placeholder="e.g., OAuth PKCE Flow"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="chunk-content" className="text-[12px] font-medium text-[var(--text-primary)]">
                Content (optional)
              </label>
              <Textarea
                id="chunk-content"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                placeholder="Write the detailed content for this subheading..."
                rows={4}
              />
            </div>
            <DialogFooter className="-mx-5 -mb-5">
              <Button type="button" variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createChunk.isPending}>
                Create Chunk
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
