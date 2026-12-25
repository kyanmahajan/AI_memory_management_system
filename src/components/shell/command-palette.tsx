"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Command } from "cmdk";
import { useTheme } from "next-themes";
import {
  Brain,
  FolderSimple,
  Gear,
  Key,
  MagnifyingGlass,
  Moon,
  PlugsConnected,
  Plus,
  Pulse,
  SquaresFour,
  Sun,
  TerminalWindow,
  WarningCircle,
  WebhooksLogo,
} from "@phosphor-icons/react";
import { useAuthUser, useMemories } from "@/hooks/use-memlayer";
import { useUiStore } from "@/stores/ui-store";

export function CommandPalette() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const { data: user } = useAuthUser();
  const {
    commandOpen,
    setCommandOpen,
    setCreateMemoryOpen,
    selectMemory,
  } = useUiStore();
  const { data: memories = [] } = useMemories({}, Boolean(user) && commandOpen);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen(!commandOpen);
      } else if (e.key === "Escape" && commandOpen) {
        setCommandOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [commandOpen, setCommandOpen]);

  if (!commandOpen) return null;

  const run = (fn: () => void) => {
    setCommandOpen(false);
    fn();
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-[var(--surface-scrim)] pt-[12vh] px-4 backdrop-blur-[2px]"
      onClick={() => setCommandOpen(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Command palette"
    >
      <div
        className="w-full max-w-[560px] overflow-hidden rounded-[12px] border border-[var(--border-strong)] bg-[var(--surface-1)] shadow-[var(--shadow-command)]"
        onClick={(e) => e.stopPropagation()}
      >
        <Command label="Global Command Menu" className="w-full">
          <div className="flex items-center gap-2.5 border-b border-[var(--border-subtle)] px-4 py-3">
            <MagnifyingGlass size={16} className="shrink-0 text-[var(--text-tertiary)]" aria-hidden="true" />
            <Command.Input
              autoFocus
              placeholder="Search your memories or jump to a page..."
              className="w-full bg-transparent text-[13.5px] text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)] outline-none"
            />
            <kbd className="kbd-cap">ESC</kbd>
          </div>

          <Command.List className="max-h-[360px] overflow-y-auto p-2">
            <Command.Empty className="py-10 text-center text-[13px] text-[var(--text-secondary)]">
              No matching memories or commands.
            </Command.Empty>

            <Command.Group
              heading="Quick Actions"
              className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
            >
              <CommandItem
                onSelect={() => run(() => setCreateMemoryOpen(true))}
                icon={<Plus size={15} aria-hidden="true" />}
                label="Create new memory"
                shortcut="C"
              />
              <CommandItem
                onSelect={() => run(() => setTheme(theme === "dark" ? "light" : "dark"))}
                icon={theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                label={`Switch to ${theme === "dark" ? "Light" : "Dark"} mode`}
              />
            </Command.Group>

            <Command.Group
              heading="Navigate"
              className="mt-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
            >
              <CommandItem onSelect={() => run(() => router.push("/"))} icon={<SquaresFour size={15} />} label="Dashboard" />
              <CommandItem onSelect={() => run(() => router.push("/memories"))} icon={<Brain size={15} />} label="All Memories" />
              <CommandItem onSelect={() => run(() => router.push("/collections"))} icon={<FolderSimple size={15} />} label="Projects" />
              <CommandItem onSelect={() => run(() => router.push("/triage"))} icon={<WarningCircle size={15} />} label="Needs Review" />
              <CommandItem onSelect={() => run(() => router.push("/playground"))} icon={<TerminalWindow size={15} />} label="Search" />
              <CommandItem onSelect={() => run(() => router.push("/integrations"))} icon={<PlugsConnected size={15} />} label="AI & MCP (Coming Soon)" />
              <CommandItem onSelect={() => run(() => router.push("/api-keys"))} icon={<Key size={15} />} label="API Keys (Coming Soon)" />
              <CommandItem onSelect={() => run(() => router.push("/webhooks"))} icon={<WebhooksLogo size={15} />} label="Webhooks (Coming Soon)" />
              <CommandItem onSelect={() => run(() => router.push("/activity"))} icon={<Pulse size={15} />} label="Activity (Coming Soon)" />
              <CommandItem onSelect={() => run(() => router.push("/settings"))} icon={<Gear size={15} />} label="Settings" />
            </Command.Group>

            {memories.length > 0 && (
              <Command.Group
                heading="Your Memories"
                className="mt-1 [&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:py-1.5 [&_[cmdk-group-heading]]:text-[10.5px] [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:uppercase [&_[cmdk-group-heading]]:tracking-[0.06em] [&_[cmdk-group-heading]]:text-[var(--text-tertiary)]"
              >
                {memories.slice(0, 8).map((m) => (
                  <Command.Item
                    key={m.id}
                    value={`${m.code} ${m.title} ${m.tags.join(" ")}`}
                    onSelect={() =>
                      run(() => {
                        selectMemory(m.id);
                        router.push("/memories");
                      })
                    }
                    className="flex cursor-pointer items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--surface-3)]"
                  >
                    <span className="shrink-0 font-mono text-[11.5px] text-[var(--text-tertiary)]">
                      {m.code}
                    </span>
                    <span className="min-w-0 flex-1 truncate">{m.title}</span>
                    <span className="shrink-0 font-mono text-[11px] text-[var(--text-tertiary)]">
                      {m._count?.chunks ?? 0} ch
                    </span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
          </Command.List>
        </Command>
      </div>
    </div>
  );
}

function CommandItem({
  icon,
  label,
  shortcut,
  onSelect,
}: {
  icon: React.ReactNode;
  label: string;
  shortcut?: string;
  onSelect: () => void;
}) {
  return (
    <Command.Item
      onSelect={onSelect}
      className="flex cursor-pointer items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-[13px] text-[var(--text-primary)] aria-selected:bg-[var(--surface-3)]"
    >
      <span className="text-[var(--text-secondary)]">{icon}</span>
      <span className="flex-1 truncate">{label}</span>
      {shortcut && <kbd className="kbd-cap">{shortcut}</kbd>}
    </Command.Item>
  );
}
