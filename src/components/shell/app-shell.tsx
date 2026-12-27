"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useTheme } from "next-themes";
import {
  Brain,
  CaretDown,
  FolderSimple,
  Gear,
  Key,
  List,
  MagnifyingGlass,
  Moon,
  PlugsConnected,
  Plus,
  Pulse,
  SidebarSimple,
  SignOut,
  SquaresFour,
  Sun,
  TerminalWindow,
  WarningCircle,
  WebhooksLogo,
} from "@phosphor-icons/react";
import { toast } from "sonner";
import { BrandMark } from "@/components/shared/brand-mark";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { CommandPalette } from "@/components/shell/command-palette";
import { CreateMemoryDialog } from "@/components/memory/create-memory-dialog";
import { authApi } from "@/lib/auth-api";
import {
  useAuthUser,
  useMemories,
  useProfile,
  useProjects,
} from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; weight?: "regular" | "fill"; className?: string }>;
  badgeKey?: "memories" | "triage";
}

const NAV_GROUPS: { heading: string; items: NavItem[] }[] = [
  {
    heading: "Overview",
    items: [
      { href: "/", label: "Dashboard", icon: SquaresFour },
      { href: "/playground", label: "Search", icon: TerminalWindow },
      { href: "/activity", label: "Activity", icon: Pulse },
    ],
  },
  {
    heading: "Memory",
    items: [
      { href: "/memories", label: "All Memories", icon: Brain, badgeKey: "memories" },
      { href: "/collections", label: "Projects", icon: FolderSimple },
      { href: "/triage", label: "Needs Review", icon: WarningCircle, badgeKey: "triage" },
    ],
  },
  {
    heading: "MCP & Access",
    items: [
      { href: "/integrations", label: "MCP Server", icon: PlugsConnected },
      { href: "/api-keys", label: "API Keys", icon: Key },
    ],
  },
  {
    heading: "Coming Soon",
    items: [
      { href: "/webhooks", label: "Webhooks", icon: WebhooksLogo },
    ],
  },
  {
    heading: "Account",
    items: [{ href: "/settings", label: "Settings", icon: Gear }],
  },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { theme, setTheme } = useTheme();
  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  const { data: user, isLoading: authLoading, isError: authError } = useAuthUser();
  const isAuthed = Boolean(user);

  const { data: profile } = useProfile(isAuthed && !isAuthRoute);
  const { data: memories = [] } = useMemories({}, isAuthed && !isAuthRoute);
  const { data: projects = [] } = useProjects(isAuthed && !isAuthRoute);

  const {
    sidebarCollapsed,
    toggleSidebar,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    setCommandOpen,
    setCreateMemoryOpen,
    activeProjectId,
    setActiveProjectId,
  } = useUiStore();

  // Redirect unauthenticated users to /login for all protected routes
  useEffect(() => {
    if (isAuthRoute || authLoading) return;
    if (!user || authError) {
      router.replace("/login");
    }
  }, [isAuthRoute, authLoading, user, authError, router]);

  // Global 'C' shortcut for New Memory
  useEffect(() => {
    if (isAuthRoute || !isAuthed) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable);
      if (isEditing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "c") {
        e.preventDefault();
        setCreateMemoryOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isAuthRoute, isAuthed, setCreateMemoryOpen]);

  if (isAuthRoute) {
    return <>{children}</>;
  }

  // Minimal clean loading state while verifying JWT session
  if (authLoading || !user) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[var(--surface-canvas)] text-[var(--text-secondary)]">
        <BrandMark className="h-8 w-8 animate-pulse" />
        <p className="font-mono text-[12px] text-[var(--text-tertiary)]">
          Verifying session...
        </p>
      </div>
    );
  }

  const handleLogout = async () => {
    await authApi.logout();
    queryClient.clear();
    toast.success("Signed out");
    router.replace("/login");
  };

  const primaryWorkspace = profile?.memberships?.[0]?.workspace;
  const workspaceName = primaryWorkspace?.name ?? `${user.name}'s Workspace`;
  const workspacePlan = primaryWorkspace?.plan ?? "free";
  const triageCount = memories.filter((m) => m.status === "REVIEW").length;
  const activeProject =
    activeProjectId === "all"
      ? { name: "All Projects" }
      : (projects.find((p) => p.id === activeProjectId) ?? { name: "All Projects" });

  const userInitials = user.name
    .split(/\s+/)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const SidebarBody = ({ collapsed }: { collapsed: boolean }) => (
    <div className="flex h-full flex-col bg-[var(--surface-sidebar)] select-none">
      <div
        className={cn(
          "flex h-[48px] shrink-0 items-center border-b border-[var(--border-subtle)]",
          collapsed ? "justify-center px-2" : "justify-between px-3",
        )}
      >
        <Link
          href="/"
          className="flex items-center gap-2 rounded-[6px] focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
          onClick={() => setMobileSidebarOpen(false)}
        >
          <BrandMark />
          {!collapsed && (
            <span className="text-[14px] font-semibold tracking-[-0.02em] text-[var(--text-primary)]">
              MemLayer
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Collapse sidebar"
            className="hidden lg:inline-flex h-6 w-6 items-center justify-center rounded-[5px] text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <SidebarSimple size={15} aria-hidden="true" />
          </button>
        )}
      </div>

      <div className={cn("p-2.5", collapsed && "flex flex-col items-center gap-1.5 px-1.5")}>
        {collapsed ? (
          <>
            <button
              type="button"
              onClick={() => setCreateMemoryOpen(true)}
              aria-label="New memory"
              title="New memory (C)"
              className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[var(--brand-fill)] text-white hover:bg-[var(--brand-fill-hover)] cursor-pointer"
            >
              <Plus size={15} weight="bold" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              aria-label="Search commands (Cmd+K)"
              title="Search (⌘K)"
              className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <MagnifyingGlass size={14} aria-hidden="true" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              className="flex-1 justify-start"
              onClick={() => setCreateMemoryOpen(true)}
            >
              <Plus size={14} weight="bold" aria-hidden="true" />
              New Memory
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon"
              onClick={() => setCommandOpen(true)}
              aria-label="Open command palette (Cmd+K)"
              title="Search (⌘K)"
            >
              <MagnifyingGlass size={14} aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>

      <nav aria-label="Main navigation" className="flex-1 space-y-4 overflow-y-auto px-2 py-1">
        {NAV_GROUPS.map((group) => (
          <div key={group.heading} className="space-y-0.5">
            {!collapsed && (
              <div className="px-2 pb-1 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-[var(--text-tertiary)]">
                {group.heading}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              const badgeCount =
                item.badgeKey === "memories"
                  ? memories.length
                  : item.badgeKey === "triage"
                    ? triageCount
                    : 0;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileSidebarOpen(false)}
                  title={collapsed ? item.label : undefined}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "group flex h-[32px] items-center rounded-[6px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[var(--ring)]",
                    collapsed ? "justify-center px-0" : "gap-2.5 px-2",
                    isActive
                      ? "bg-[var(--surface-3)] text-[var(--text-primary)]"
                      : "text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Icon
                    size={16}
                    weight={isActive ? "fill" : "regular"}
                    className={cn(
                      "shrink-0",
                      isActive
                        ? "text-[var(--brand-text)]"
                        : "text-[var(--text-tertiary)] group-hover:text-[var(--text-secondary)]",
                    )}
                    aria-hidden="true"
                  />
                  {!collapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {badgeCount > 0 && (
                        <span
                          className={cn(
                            "rounded-[4px] px-1.5 py-0.5 font-mono text-[10.5px] leading-none tabular-nums",
                            item.badgeKey === "triage"
                              ? "bg-[var(--status-warning-soft)] text-[var(--status-warning-text)]"
                              : "bg-[var(--surface-2)] text-[var(--text-tertiary)]",
                          )}
                        >
                          {badgeCount}
                        </span>
                      )}
                    </>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Real Usage Summary */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] p-2.5">
        {collapsed ? (
          <button
            type="button"
            onClick={toggleSidebar}
            aria-label="Expand sidebar"
            title="Expand sidebar"
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-tertiary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <SidebarSimple size={15} aria-hidden="true" />
          </button>
        ) : (
          <div className="space-y-1.5 rounded-[7px] border border-[var(--border-subtle)] bg-[var(--surface-1)] p-2.5">
            <div className="flex items-center justify-between text-[11.5px]">
              <span className="truncate font-medium text-[var(--text-primary)] capitalize">
                {workspacePlan} Plan
              </span>
              <span className="font-mono tabular-nums text-[var(--text-tertiary)]">
                {memories.length}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-tertiary)] tabular-nums">
              {memories.length} {memories.length === 1 ? "memory" : "memories"} · {projects.length}{" "}
              {projects.length === 1 ? "project" : "projects"}
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[var(--surface-canvas)] text-[var(--text-primary)]">
      <aside
        className={cn(
          "hidden lg:flex shrink-0 flex-col border-r border-[var(--border-subtle)] transition-[width] duration-200",
          sidebarCollapsed ? "w-[52px]" : "w-[236px]",
        )}
      >
        <SidebarBody collapsed={sidebarCollapsed} />
      </aside>

      <Sheet open={mobileSidebarOpen} onOpenChange={setMobileSidebarOpen}>
        <SheetContent side="left" className="p-0">
          <SheetTitle className="sr-only">Navigation menu</SheetTitle>
          <SidebarBody collapsed={false} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-[48px] shrink-0 items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--surface-canvas)]/95 px-3 sm:px-4 backdrop-blur-sm">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[6px] text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)] lg:hidden cursor-pointer"
            >
              <List size={17} aria-hidden="true" />
            </button>

            <div className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <span className="hidden sm:inline max-w-[180px] truncate font-medium text-[var(--text-secondary)]">
                {workspaceName}
              </span>
              <span className="hidden sm:inline-flex items-center rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10.5px] font-medium capitalize text-[var(--text-tertiary)]">
                {workspacePlan}
              </span>
              <span className="hidden sm:inline text-[var(--text-tertiary)]">/</span>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    type="button"
                    className="inline-flex max-w-[180px] items-center gap-1.5 rounded-[5px] px-2 py-1 text-[13px] font-medium text-[var(--text-primary)] hover:bg-[var(--surface-2)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                  >
                    <span className="truncate">{activeProject.name}</span>
                    <CaretDown
                      size={12}
                      className="shrink-0 text-[var(--text-tertiary)]"
                      aria-hidden="true"
                    />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-[220px]">
                  <DropdownMenuLabel>Project Scope</DropdownMenuLabel>
                  <DropdownMenuItem onSelect={() => setActiveProjectId("all")}>
                    <span className="flex-1">All Projects</span>
                    {activeProjectId === "all" && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-fill)]" />
                    )}
                  </DropdownMenuItem>
                  {projects.length > 0 && <DropdownMenuSeparator />}
                  {projects.map((p) => (
                    <DropdownMenuItem
                      key={p.id}
                      onSelect={() => setActiveProjectId(p.id)}
                    >
                      <span className="flex-1 truncate">{p.name}</span>
                      <span className="font-mono text-[10.5px] text-[var(--text-tertiary)]">
                        {p._count?.memories ?? 0}
                      </span>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:flex h-8 w-[220px] items-center justify-between gap-2 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-1)] px-2.5 text-[12px] text-[var(--text-tertiary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-secondary)] cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <MagnifyingGlass size={13} aria-hidden="true" />
                Search memories...
              </span>
              <kbd className="kbd-cap">⌘K</kbd>
            </button>

            <span className="hidden xl:inline-flex items-center gap-1.5 rounded-full border border-[var(--status-success-text)]/20 bg-[var(--status-success-soft)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--status-success-text)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--status-success-dot)]" />
              PostgreSQL Live
            </span>

            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              <Sun className="hidden dark:block" size={16} aria-hidden="true" />
              <Moon className="block dark:hidden" size={16} aria-hidden="true" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Account menu"
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--surface-2)] text-[11px] font-semibold text-[var(--text-primary)] hover:border-[var(--brand-border)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--ring)]"
                >
                  {userInitials}
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-[220px]">
                <DropdownMenuLabel className="normal-case tracking-normal">
                  <div className="truncate text-[12.5px] font-medium text-[var(--text-primary)]">
                    {user.name}
                  </div>
                  <div className="truncate font-normal text-[11.5px] text-[var(--text-tertiary)]">
                    {user.email}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => router.push("/settings")}>
                  <Gear size={14} aria-hidden="true" />
                  Account Settings
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={handleLogout}>
                  <SignOut size={14} aria-hidden="true" />
                  Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      <CommandPalette />
      <CreateMemoryDialog />
    </div>
  );
}
