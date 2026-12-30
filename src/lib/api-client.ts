"use client";

import type {
  ApiKeyItem,
  AuthUser,
  MemoryChunk,
  MemoryItem,
  MemoryQueryParams,
  MemoryScope,
  MemoryStatus,
  MemoryType,
  ProjectChunk,
  ProjectItem,
  UserProfile,
} from "@/types/memlayer";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/v1";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (Array.isArray(body?.message)) message = body.message[0];
      else if (typeof body?.message === "string") message = body.message;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new ApiError(message, res.status);
  }

  return res.json() as Promise<T>;
}

export const memlayerApi = {
  // --- Health & Auth ---
  async checkHealth(): Promise<{ status: string; database: string }> {
    return request("/health");
  },

  async getSessionUser(): Promise<AuthUser | null> {
    try {
      const data = await request<{ user: AuthUser }>("/auth/me");
      return data.user ?? null;
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) return null;
      throw err;
    }
  },

  // --- Users ---
  async getProfile(): Promise<UserProfile> {
    return request("/users/me");
  },

  async updateProfile(input: {
    name?: string;
    givenName?: string;
    familyName?: string;
  }): Promise<AuthUser> {
    return request("/users/me", {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  // --- Projects / Collections ---
  async listProjects(): Promise<ProjectItem[]> {
    return request("/projects");
  },

  async createProject(input: {
    name: string;
    description?: string;
    scope?: MemoryScope;
  }): Promise<ProjectItem> {
    return request("/projects", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async deleteProject(id: string): Promise<{ ok: boolean; id: string }> {
    return request(`/projects/${id}`, { method: "DELETE" });
  },

  // --- Direct Project -> Chunks -> Subheadings -> Content ---
  async listProjectChunks(params: { projectId?: string; q?: string } = {}): Promise<ProjectChunk[]> {
    const qs = new URLSearchParams();
    if (params.projectId && params.projectId !== "all") {
      qs.set("projectId", params.projectId);
    }
    if (params.q?.trim()) qs.set("q", params.q.trim());
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/projects/chunks${suffix}`);
  },

  async createProjectChunk(
    projectId: string,
    input: {
      heading: string;
      description?: string;
      subheading?: string;
      content?: string;
      sections?: { subheading: string; content: string }[];
    },
  ): Promise<ProjectChunk> {
    return request(`/projects/${projectId}/chunks`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateProjectChunk(
    projectId: string,
    chunkId: string,
    input: { heading?: string; description?: string },
  ): Promise<ProjectChunk> {
    return request(`/projects/${projectId}/chunks/${chunkId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async deleteProjectChunk(
    projectId: string,
    chunkId: string,
  ): Promise<{ ok: boolean; id: string }> {
    return request(`/projects/${projectId}/chunks/${chunkId}`, {
      method: "DELETE",
    });
  },

  async addChunkSection(
    projectId: string,
    chunkId: string,
    input: { subheading: string; content: string },
  ): Promise<ProjectChunk> {
    return request(`/projects/${projectId}/chunks/${chunkId}/sections`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateChunkSection(
    projectId: string,
    chunkId: string,
    sectionId: string,
    input: { subheading?: string; content?: string },
  ): Promise<ProjectChunk> {
    return request(`/projects/${projectId}/chunks/${chunkId}/sections/${sectionId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async deleteChunkSection(
    projectId: string,
    chunkId: string,
    sectionId: string,
  ): Promise<ProjectChunk> {
    return request(`/projects/${projectId}/chunks/${chunkId}/sections/${sectionId}`, {
      method: "DELETE",
    });
  },

  // --- Memories ---
  async listMemories(params: MemoryQueryParams = {}): Promise<MemoryItem[]> {
    const qs = new URLSearchParams();
    if (params.q?.trim()) qs.set("q", params.q.trim());
    if (params.projectId && params.projectId !== "all")
      qs.set("projectId", params.projectId);
    if (params.status) qs.set("status", params.status);
    if (params.scope) qs.set("scope", params.scope);
    if (params.type) qs.set("type", params.type);
    if (params.tag) qs.set("tag", params.tag);
    const suffix = qs.toString() ? `?${qs.toString()}` : "";
    return request(`/memories${suffix}`);
  },

  async getMemory(id: string): Promise<MemoryItem> {
    return request(`/memories/${id}`);
  },

  async createMemory(input: {
    projectId?: string;
    title: string;
    content?: string;
    status?: MemoryStatus;
    scope?: MemoryScope;
    type?: MemoryType;
    tags?: string[];
    pinned?: boolean;
    chunks?: { heading?: string; content: string }[];
  }): Promise<MemoryItem> {
    return request("/memories", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateMemory(
    id: string,
    input: {
      projectId?: string;
      title?: string;
      content?: string;
      status?: MemoryStatus;
      scope?: MemoryScope;
      type?: MemoryType;
      tags?: string[];
      pinned?: boolean;
    },
  ): Promise<MemoryItem> {
    return request(`/memories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async deleteMemory(id: string): Promise<{ ok: boolean; id: string }> {
    return request(`/memories/${id}`, { method: "DELETE" });
  },

  // --- Chunks ---
  async addChunk(
    memoryId: string,
    input: { heading?: string; content: string },
  ): Promise<MemoryChunk> {
    return request(`/memories/${memoryId}/chunks`, {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async updateChunk(
    memoryId: string,
    chunkId: string,
    input: { heading?: string; content?: string },
  ): Promise<MemoryChunk> {
    return request(`/memories/${memoryId}/chunks/${chunkId}`, {
      method: "PATCH",
      body: JSON.stringify(input),
    });
  },

  async deleteChunk(
    memoryId: string,
    chunkId: string,
  ): Promise<{ ok: boolean; id: string }> {
    return request(`/memories/${memoryId}/chunks/${chunkId}`, {
      method: "DELETE",
    });
  },

  async reorderChunks(
    memoryId: string,
    chunkIds: string[],
  ): Promise<MemoryChunk[]> {
    return request(`/memories/${memoryId}/chunks/reorder`, {
      method: "PUT",
      body: JSON.stringify({ chunkIds }),
    });
  },

  // --- API Keys (for MCP auth) ---
  async listApiKeys(): Promise<ApiKeyItem[]> {
    return request("/api-keys");
  },

  async createApiKey(input: {
    name: string;
    projectId?: string;
  }): Promise<ApiKeyItem> {
    return request("/api-keys", {
      method: "POST",
      body: JSON.stringify(input),
    });
  },

  async revokeApiKey(id: string): Promise<{ ok: boolean; id: string }> {
    return request(`/api-keys/${id}`, { method: "DELETE" });
  },
};
