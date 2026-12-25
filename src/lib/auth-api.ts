"use client";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/v1";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  givenName?: string | null;
  familyName?: string | null;
  avatarUrl?: string | null;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
}

async function parseErrorMessage(res: Response): Promise<string> {
  try {
    const body = await res.json();
    if (Array.isArray(body?.message)) return body.message[0];
    if (typeof body?.message === "string") return body.message;
  } catch {
    // ignore JSON parse failure
  }
  return `Request failed (${res.status})`;
}

export const authApi = {
  getGoogleOAuthUrl(): string {
    return `${API_BASE_URL}/auth/google`;
  },

  async getStatus(): Promise<{ googleConfigured: boolean }> {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/status`, {
        credentials: "include",
      });
      if (!res.ok) return { googleConfigured: false };
      return res.json();
    } catch {
      return { googleConfigured: false };
    }
  },

  async register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return res.json();
  },

  async login(input: { email: string; password: string }): Promise<AuthResponse> {
    const res = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(input),
    });
    if (!res.ok) throw new Error(await parseErrorMessage(res));
    return res.json();
  },

  async me(): Promise<AuthUser | null> {
    try {
      const res = await fetch(`${API_BASE_URL}/auth/me`, {
        credentials: "include",
      });
      if (!res.ok) return null;
      const data = await res.json();
      return data.user ?? null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch {
      // ignore if offline
    }
  },
};
