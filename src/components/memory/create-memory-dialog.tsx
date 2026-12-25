"use client";

import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuthUser, useCreateMemory, useProjects } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";

const createMemorySchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters").max(160),
  content: z.string().optional(),
  projectId: z.string().optional(),
  scope: z.enum(["WORKSPACE", "PROJECT", "PERSONAL"]),
  type: z.enum(["ARCHITECTURE", "PREFERENCE", "CONVENTION", "DECISION", "RUNBOOK", "CONTEXT"]),
  tags: z.string().optional(),
  initialChunkHeading: z.string().optional(),
  initialChunkContent: z.string().optional(),
});

type CreateMemoryForm = z.infer<typeof createMemorySchema>;

export function CreateMemoryDialog() {
  const router = useRouter();
  const { data: user } = useAuthUser();
  const { createMemoryOpen, setCreateMemoryOpen, selectMemory } = useUiStore();
  const { data: projects = [] } = useProjects(Boolean(user));
  const createMutation = useCreateMemory();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateMemoryForm>({
    resolver: zodResolver(createMemorySchema),
    defaultValues: {
      title: "",
      content: "",
      projectId: "",
      scope: "PROJECT",
      type: "CONTEXT",
      tags: "",
      initialChunkHeading: "",
      initialChunkContent: "",
    },
  });

  const onSubmit = async (values: CreateMemoryForm) => {
    try {
      const tags = (values.tags ?? "")
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);

      const chunks =
        values.initialChunkContent && values.initialChunkContent.trim()
          ? [
              {
                heading: values.initialChunkHeading?.trim() || undefined,
                content: values.initialChunkContent.trim(),
              },
            ]
          : undefined;

      const created = await createMutation.mutateAsync({
        title: values.title.trim(),
        content: values.content?.trim() ?? "",
        projectId: values.projectId || undefined,
        scope: values.scope,
        type: values.type,
        tags,
        chunks,
      });

      toast.success(`${created.code} saved to PostgreSQL`);
      selectMemory(created.id);
      reset();
      setCreateMemoryOpen(false);
      router.push("/memories");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save memory");
    }
  };

  return (
    <Dialog open={createMemoryOpen} onOpenChange={setCreateMemoryOpen}>
      <DialogContent className="max-w-[580px]">
        <DialogHeader>
          <DialogTitle>New Memory</DialogTitle>
          <DialogDescription>
            Create a structured memory record stored in PostgreSQL. You can add or reorder chunks anytime.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 p-5 max-h-[80vh] overflow-y-auto">
          <div className="space-y-1.5">
            <label htmlFor="mem-title" className="text-[12px] font-medium text-[var(--text-primary)]">
              Title
            </label>
            <Input
              id="mem-title"
              placeholder="e.g., Backend Authentication Architecture"
              {...register("title")}
            />
            {errors.title && (
              <p className="text-[11.5px] text-[var(--status-danger-text)]">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mem-content" className="text-[12px] font-medium text-[var(--text-primary)]">
              Summary / Body
            </label>
            <Textarea
              id="mem-content"
              placeholder="High-level summary or notes for this memory..."
              {...register("content")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <label htmlFor="mem-project" className="text-[12px] font-medium text-[var(--text-primary)]">
                Project
              </label>
              <select
                id="mem-project"
                {...register("projectId")}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
              >
                <option value="">Default (General)</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mem-scope" className="text-[12px] font-medium text-[var(--text-primary)]">
                Scope
              </label>
              <select
                id="mem-scope"
                {...register("scope")}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
              >
                <option value="PERSONAL">Personal</option>
                <option value="PROJECT">Project</option>
                <option value="WORKSPACE">Workspace</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="mem-type" className="text-[12px] font-medium text-[var(--text-primary)]">
                Type
              </label>
              <select
                id="mem-type"
                {...register("type")}
                className="flex h-9 w-full rounded-[6px] border border-[var(--border-control)] bg-[var(--surface-2)] px-2.5 text-[13px] text-[var(--text-primary)]"
              >
                <option value="CONTEXT">Context</option>
                <option value="ARCHITECTURE">Architecture</option>
                <option value="CONVENTION">Convention</option>
                <option value="DECISION">Decision</option>
                <option value="PREFERENCE">Preference</option>
                <option value="RUNBOOK">Runbook</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="mem-tags" className="text-[12px] font-medium text-[var(--text-primary)]">
              Tags <span className="text-[var(--text-tertiary)]">(comma-separated)</span>
            </label>
            <Input id="mem-tags" placeholder="nestjs, auth, postgres" {...register("tags")} />
          </div>

          <div className="space-y-2.5 rounded-[8px] border border-[var(--border-subtle)] bg-[var(--surface-2)]/40 p-3.5">
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.05em] text-[var(--text-tertiary)]">
              Optional First Chunk
            </p>
            <Input
              placeholder="Chunk heading (e.g., JWT Strategy)"
              {...register("initialChunkHeading")}
            />
            <Textarea
              className="min-h-[68px]"
              placeholder="Chunk content..."
              {...register("initialChunkContent")}
            />
          </div>

          <DialogFooter className="-mx-5 -mb-5">
            <Button type="button" variant="ghost" size="sm" onClick={() => setCreateMemoryOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Memory"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
