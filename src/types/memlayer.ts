export type WorkspaceRole = "OWNER" | "ADMIN" | "DEVELOPER" | "VIEWER";
export type MemoryStatus = "ACTIVE" | "VERIFIED" | "REVIEW" | "ARCHIVED";
export type MemoryScope = "WORKSPACE" | "PROJECT" | "PERSONAL";
export type MemoryType =
  | "ARCHITECTURE"
  | "PREFERENCE"
  | "CONVENTION"
  | "DECISION"
  | "RUNBOOK"
  | "CONTEXT";

export type VersionChangeType =
  | "CREATED"
  | "UPDATED"
  | "VERIFIED"
  | "ARCHIVED"
  | "CHUNK_ADDED"
  | "CHUNK_UPDATED"
  | "CHUNK_DELETED"
  | "CHUNKS_REORDERED";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  givenName?: string | null;
  familyName?: string | null;
  avatarUrl?: string | null;
  lastLoginAt?: string | null;
  createdAt?: string;
}

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  plan: string;
}

export interface UserProfile extends AuthUser {
  locale?: string | null;
  memberships: {
    role: WorkspaceRole;
    workspace: WorkspaceSummary;
  }[];
  _count: {
    memories: number;
    projects: number;
  };
}

export interface ProjectItem {
  id: string;
  workspaceId: string;
  ownerId: string;
  name: string;
  slug: string;
  description: string | null;
  scope: MemoryScope;
  createdAt: string;
  updatedAt: string;
  _count?: {
    chunks: number;
    memories?: number;
  };
}

export interface ProjectChunk {
  id: string;
  projectId: string | null;
  memoryId?: string | null;
  orderIndex: number;
  heading: string | null;
  description: string | null;
  content: string;
  tokenCount: number;
  metadata?: Record<string, unknown> | null;
  project?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  sections: ChunkSection[];
  createdAt: string;
  updatedAt: string;
}

export interface ChunkSection {
  id: string;
  chunkId: string;
  orderIndex: number;
  subheading: string;
  content: string;
  tokenCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface MemoryChunk {
  id: string;
  memoryId: string;
  orderIndex: number;
  heading: string | null;
  content: string;
  tokenCount: number;
  metadata?: Record<string, unknown> | null;
  sections?: ChunkSection[];
  createdAt: string;
  updatedAt: string;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  prefix: string;
  projectId: string | null;
  lastUsedAt: string | null;
  createdAt: string;
  project?: {
    id: string;
    name: string;
    slug: string;
  } | null;
  fullKey?: string;
}

export interface MemoryVersion {
  id: string;
  memoryId: string;
  authorId: string;
  summary: string;
  changeType: VersionChangeType;
  createdAt: string;
  author?: {
    id: string;
    name: string;
    avatarUrl: string | null;
  };
}

export interface MemoryItem {
  id: string;
  seq: number;
  code: string;
  workspaceId: string;
  projectId: string;
  authorId: string;
  title: string;
  content: string;
  status: MemoryStatus;
  scope: MemoryScope;
  type: MemoryType;
  tags: string[];
  pinned: boolean;
  tokenCount: number;
  expiresAt?: string | null;
  createdAt: string;
  updatedAt: string;
  project?: {
    id: string;
    name: string;
    slug: string;
  };
  author?: {
    id: string;
    name: string;
    email?: string;
    avatarUrl: string | null;
  };
  chunks?: MemoryChunk[];
  versions?: MemoryVersion[];
  _count?: {
    chunks: number;
    versions: number;
  };
}

export interface MemoryQueryParams {
  q?: string;
  projectId?: string;
  status?: MemoryStatus;
  scope?: MemoryScope;
  type?: MemoryType;
  tag?: string;
}
