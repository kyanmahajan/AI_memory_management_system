"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, FolderSimple, Plus, Trash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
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
  useAuthUser,
  useCreateProject,
  useDeleteProject,
  useProjects,
} from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { formatRelativeTime } from "@/lib/utils";
import type { MemoryScope } from "@/types/memlayer";

export default function CollectionsPage() {
  const router = useRouter();
  const { data: user } = useAuthUser();
  const { data: projects = [], isLoading } = useProjects(Boolean(user));
  const createProject = useCreateProject();
  const deleteProject = useDeleteProject();
  const { setActiveProjectId } = useUiStore();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scope, setScope] = useState<MemoryScope>("PROJECT");

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await createProject.mutateAsync({
        name: name.trim(),
        description: description.trim() || undefined,
        scope,
      });
      toast.success(`Project "${name.trim()}" created`);
      setName("");
      setDescription("");
      setDialogOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to create project");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-5 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
            Projects
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
            Organize your chunks and subheadings into scoped projects stored in PostgreSQL.
          </p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus size={14} weight="bold" />
          New Project
        </Button>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)]">
          Loading projects...
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<FolderSimple size={22} />}
          title="No projects yet"
          description="Create a project to hold your chunks and descriptive subheadings."
          action={
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <Plus size={14} weight="bold" />
              New Project
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {projects.map((p) => (
            <Card
              key={p.id}
              className="flex flex-col justify-between transition-colors hover:border-[var(--border-strong)]"
            >
              <div className="space-y-3 p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--brand-text)]">
                      <FolderSimple size={16} weight="fill" />
                    </span>
                    <div>
                      <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                        {p.name}
                      </h2>
                      <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                        {p.slug}
                      </span>
                    </div>
                  </div>
                  <Badge variant="neutral" className="capitalize">
                    {p.scope.toLowerCase()}
                  </Badge>
                </div>
                <p className="text-[12.5px] leading-5 text-[var(--text-secondary)]">
                  {p.description || "No description provided."}
                </p>
                <p className="font-mono text-[11px] text-[var(--text-tertiary)]">
                  Updated {formatRelativeTime(p.updatedAt)}
                </p>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border-subtle)] bg-[var(--surface-sidebar)]/50 px-5 py-3">
                <span className="font-mono text-[11.5px] tabular-nums text-[var(--text-secondary)]">
                  {p._count?.chunks ?? 0} {(p._count?.chunks ?? 0) === 1 ? "chunk" : "chunks"}
                </span>
                <div className="flex items-center gap-3">
                  {projects.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        deleteProject.mutate(p.id);
                        toast.success(`Deleted "${p.name}"`);
                      }}
                      className="inline-flex items-center gap-1 text-[12px] text-[var(--text-tertiary)] hover:text-[var(--status-danger-text)] cursor-pointer"
                    >
                      <Trash size={12} />
                      Delete
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveProjectId(p.id);
                      router.push("/chunks");
                    }}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--brand-text)] hover:underline cursor-pointer"
                  >
                    Open
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Project</DialogTitle>
            <DialogDescription>Add a new project to organize chunks and subheadings.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 p-5">
            <div className="space-y-1.5">
              <label htmlFor="proj-name" className="text-[12px] font-medium text-[var(--text-primary)]">
                Name
              </label>
              <Input
                id="proj-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Backend API"
                required
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="proj-desc" className="text-[12px] font-medium text-[var(--text-primary)]">
                Description
              </label>
              <Textarea
                id="proj-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What context belongs here?"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="proj-scope" className="text-[12px] font-medium text-[var(--text-primary)]">
                Default Scope
              </label>
              <select
                id="proj-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as MemoryScope)}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
              >
                <option value="PERSONAL">Personal</option>
                <option value="PROJECT">Project</option>
                <option value="WORKSPACE">Workspace</option>
              </select>
            </div>
            <DialogFooter className="-mx-5 -mb-5">
              <Button type="button" variant="ghost" size="sm" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={createProject.isPending}>
                Create Project
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
