"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { memlayerApi } from "@/lib/api-client";
import type {
  MemoryQueryParams,
  MemoryScope,
  MemoryStatus,
  MemoryType,
} from "@/types/memlayer";

export function useAuthUser() {
  return useQuery({
    queryKey: ["auth-user"],
    queryFn: () => memlayerApi.getSessionUser(),
    retry: false,
    staleTime: 60_000,
  });
}

export function useProfile(enabled = true) {
  return useQuery({
    queryKey: ["profile"],
    queryFn: () => memlayerApi.getProfile(),
    enabled,
    retry: false,
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name?: string; givenName?: string; familyName?: string }) =>
      memlayerApi.updateProfile(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profile"] });
      qc.invalidateQueries({ queryKey: ["auth-user"] });
    },
  });
}

export function useProjects(enabled = true) {
  return useQuery({
    queryKey: ["projects"],
    queryFn: () => memlayerApi.listProjects(),
    enabled,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
  });
}

export function useCreateProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; description?: string; scope?: MemoryScope }) =>
      memlayerApi.createProject(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useDeleteProject() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => memlayerApi.deleteProject(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
      qc.invalidateQueries({ queryKey: ["memories"] });
    },
  });
}

// --- Direct Project -> Chunks -> Subheadings -> Content hooks ---
export function useProjectChunks(
  params: { projectId?: string; q?: string } = {},
  enabled = true,
) {
  return useQuery({
    queryKey: ["project-chunks", params],
    queryFn: () => memlayerApi.listProjectChunks(params),
    enabled,
    staleTime: 5_000,
    refetchOnWindowFocus: true,
    refetchInterval: 10_000,
  });
}

export function useCreateProjectChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      ...input
    }: {
      projectId: string;
      heading: string;
      description?: string;
      subheading?: string;
      content?: string;
      sections?: { subheading: string; content: string }[];
    }) => memlayerApi.createProjectChunk(projectId, input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useUpdateProjectChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      chunkId,
      heading,
      description,
    }: {
      projectId: string;
      chunkId: string;
      heading?: string;
      description?: string;
    }) => memlayerApi.updateProjectChunk(projectId, chunkId, { heading, description }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useDeleteProjectChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ projectId, chunkId }: { projectId: string; chunkId: string }) =>
      memlayerApi.deleteProjectChunk(projectId, chunkId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
}

export function useAddChunkSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      chunkId,
      subheading,
      content,
    }: {
      projectId: string;
      chunkId: string;
      subheading: string;
      content: string;
    }) => memlayerApi.addChunkSection(projectId, chunkId, { subheading, content }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
    },
  });
}

export function useUpdateChunkSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      chunkId,
      sectionId,
      subheading,
      content,
    }: {
      projectId: string;
      chunkId: string;
      sectionId: string;
      subheading?: string;
      content?: string;
    }) =>
      memlayerApi.updateChunkSection(projectId, chunkId, sectionId, {
        subheading,
        content,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
    },
  });
}

export function useDeleteChunkSection() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      projectId,
      chunkId,
      sectionId,
    }: {
      projectId: string;
      chunkId: string;
      sectionId: string;
    }) => memlayerApi.deleteChunkSection(projectId, chunkId, sectionId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["project-chunks"] });
    },
  });
}

export function useMemories(params: MemoryQueryParams = {}, enabled = true) {
  return useQuery({
    queryKey: ["memories", params],
    queryFn: () => memlayerApi.listMemories(params),
    enabled,
  });
}

export function useMemory(id: string | null) {
  return useQuery({
    queryKey: ["memory", id],
    queryFn: () => memlayerApi.getMemory(id!),
    enabled: Boolean(id),
  });
}

export function useCreateMemory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: {
      projectId?: string;
      title: string;
      content?: string;
      status?: MemoryStatus;
      scope?: MemoryScope;
      type?: MemoryType;
      tags?: string[];
      pinned?: boolean;
      chunks?: { heading?: string; content: string }[];
    }) => memlayerApi.createMemory(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["memories"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useUpdateMemory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: {
        projectId?: string;
        title?: string;
        content?: string;
        status?: MemoryStatus;
        scope?: MemoryScope;
        type?: MemoryType;
        tags?: string[];
        pinned?: boolean;
      };
    }) => memlayerApi.updateMemory(id, data),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["memories"] });
      qc.invalidateQueries({ queryKey: ["memory", vars.id] });
    },
  });
}

export function useDeleteMemory() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => memlayerApi.deleteMemory(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["memories"] });
      qc.invalidateQueries({ queryKey: ["projects"] });
      qc.invalidateQueries({ queryKey: ["profile"] });
    },
  });
}

export function useAddChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      memoryId,
      heading,
      content,
    }: {
      memoryId: string;
      heading?: string;
      content: string;
    }) => memlayerApi.addChunk(memoryId, { heading, content }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["memory", vars.memoryId] });
      qc.invalidateQueries({ queryKey: ["memories"] });
    },
  });
}

export function useUpdateChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      memoryId,
      chunkId,
      heading,
      content,
    }: {
      memoryId: string;
      chunkId: string;
      heading?: string;
      content?: string;
    }) => memlayerApi.updateChunk(memoryId, chunkId, { heading, content }),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["memory", vars.memoryId] });
      qc.invalidateQueries({ queryKey: ["memories"] });
    },
  });
}

export function useDeleteChunk() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memoryId, chunkId }: { memoryId: string; chunkId: string }) =>
      memlayerApi.deleteChunk(memoryId, chunkId),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["memory", vars.memoryId] });
      qc.invalidateQueries({ queryKey: ["memories"] });
    },
  });
}

export function useReorderChunks() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ memoryId, chunkIds }: { memoryId: string; chunkIds: string[] }) =>
      memlayerApi.reorderChunks(memoryId, chunkIds),
    onSuccess: (_res, vars) => {
      qc.invalidateQueries({ queryKey: ["memory", vars.memoryId] });
    },
  });
}

export function useApiKeys(enabled = true) {
  return useQuery({
    queryKey: ["api-keys"],
    queryFn: () => memlayerApi.listApiKeys(),
    enabled,
  });
}

export function useCreateApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; projectId?: string }) =>
      memlayerApi.createApiKey(input),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
}

export function useRevokeApiKey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => memlayerApi.revokeApiKey(id),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["api-keys"] });
    },
  });
}
