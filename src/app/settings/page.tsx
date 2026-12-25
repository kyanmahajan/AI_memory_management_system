"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProfile, useUpdateProfile } from "@/hooks/use-memlayer";

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { data: profile } = useProfile();
  const updateProfile = useUpdateProfile();
  const [name, setName] = useState("");

  useEffect(() => {
    if (profile?.name) setName(profile.name);
  }, [profile?.name]);

  const primaryMembership = profile?.memberships?.[0];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await updateProfile.mutateAsync({ name: name.trim() });
      toast.success("Profile updated");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to update profile");
    }
  };

  return (
    <div className="mx-auto w-full max-w-[960px] space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
          Account & Workspace Settings
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
          Manage your profile, workspace summary, and appearance.
        </p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="workspace">Workspace</TabsTrigger>
          <TabsTrigger value="appearance">Appearance</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Your Profile</CardTitle>
              <CardDescription>Stored securely in Aiven PostgreSQL.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSave} className="max-w-[420px] space-y-4">
                <div className="space-y-1.5">
                  <label htmlFor="prof-name" className="text-[12px] font-medium text-[var(--text-primary)]">
                    Display Name
                  </label>
                  <Input
                    id="prof-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[var(--text-primary)]">
                    Email
                  </label>
                  <Input value={profile?.email ?? ""} disabled />
                </div>
                <Button type="submit" size="sm" disabled={updateProfile.isPending}>
                  {updateProfile.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="workspace">
          <Card>
            <CardHeader>
              <CardTitle>{primaryMembership?.workspace.name ?? "Workspace"}</CardTitle>
              <CardDescription>Your default workspace and usage counts.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-[13px]">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Role</span>
                <Badge variant="brand">{primaryMembership?.role ?? "OWNER"}</Badge>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Plan</span>
                <Badge variant="neutral" className="capitalize">
                  {primaryMembership?.workspace.plan ?? "free"}
                </Badge>
              </div>
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <span className="text-[var(--text-secondary)]">Memories</span>
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {profile?._count.memories ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[var(--text-secondary)]">Projects</span>
                <span className="font-mono tabular-nums text-[var(--text-primary)]">
                  {profile?._count.projects ?? 0}
                </span>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appearance">
          <Card>
            <CardHeader>
              <CardTitle>Theme Preference</CardTitle>
              <CardDescription>Obsidian Dark is the default MemLayer theme.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setTheme("dark")}
                className={`flex flex-col gap-2 rounded-[8px] border p-4 text-left cursor-pointer transition-colors ${
                  theme === "dark"
                    ? "border-[var(--brand-border)] bg-[var(--brand-soft)]"
                    : "border-[var(--border-default)] bg-[var(--surface-2)]/50 hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex h-16 items-center gap-2 rounded-[6px] border border-[#27272e] bg-[#0a0a0c] p-2">
                  <div className="h-full w-8 rounded-[4px] bg-[#111114]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-2/3 rounded bg-[#202026]" />
                    <div className="h-2 w-1/2 rounded bg-[#4f46e5]" />
                  </div>
                </div>
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Obsidian Dark (Default)
                </span>
              </button>

              <button
                type="button"
                onClick={() => setTheme("light")}
                className={`flex flex-col gap-2 rounded-[8px] border p-4 text-left cursor-pointer transition-colors ${
                  theme === "light"
                    ? "border-[var(--brand-border)] bg-[var(--brand-soft)]"
                    : "border-[var(--border-default)] bg-[var(--surface-2)]/50 hover:border-[var(--border-strong)]"
                }`}
              >
                <div className="flex h-16 items-center gap-2 rounded-[6px] border border-[#e2e2dd] bg-white p-2">
                  <div className="h-full w-8 rounded-[4px] bg-[#f7f7f5]" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-2.5 w-2/3 rounded bg-[#e2e2dd]" />
                    <div className="h-2 w-1/2 rounded bg-[#4f46e5]" />
                  </div>
                </div>
                <span className="text-[13px] font-medium text-[var(--text-primary)]">
                  Alabaster Light
                </span>
              </button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
