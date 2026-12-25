"use client";

import {
  CheckCircle,
  CircleDashed,
  Clock,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react";
import type { MemoryStatus } from "@/types/memlayer";
import { cn } from "@/lib/utils";

type IndicatorState =
  | "connected"
  | "syncing"
  | "attention"
  | "disconnected"
  | "active"
  | "failing"
  | "paused";

const STATE_MAP: Record<IndicatorState, { label: string; dot: string; text: string; bg: string }> = {
  connected: {
    label: "Connected",
    dot: "bg-[var(--status-success-dot)]",
    text: "text-[var(--status-success-text)]",
    bg: "bg-[var(--status-success-soft)]",
  },
  active: {
    label: "Active",
    dot: "bg-[var(--status-success-dot)]",
    text: "text-[var(--status-success-text)]",
    bg: "bg-[var(--status-success-soft)]",
  },
  syncing: {
    label: "Syncing",
    dot: "bg-[var(--status-info-dot)]",
    text: "text-[var(--status-info-text)]",
    bg: "bg-[var(--status-info-soft)]",
  },
  attention: {
    label: "Needs auth",
    dot: "bg-[var(--status-warning-dot)]",
    text: "text-[var(--status-warning-text)]",
    bg: "bg-[var(--status-warning-soft)]",
  },
  failing: {
    label: "Failing",
    dot: "bg-[var(--status-danger-text)]",
    text: "text-[var(--status-danger-text)]",
    bg: "bg-[var(--status-danger-soft)]",
  },
  paused: {
    label: "Planned",
    dot: "bg-[var(--text-tertiary)]",
    text: "text-[var(--text-secondary)]",
    bg: "bg-[var(--surface-2)]",
  },
  disconnected: {
    label: "Not connected",
    dot: "bg-[var(--text-tertiary)]",
    text: "text-[var(--text-secondary)]",
    bg: "bg-[var(--surface-2)]",
  },
};

export function StatusIndicator({
  state,
  label,
  className,
}: {
  state: IndicatorState;
  label?: string;
  className?: string;
}) {
  const s = STATE_MAP[state];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2 py-0.5 text-[11.5px] font-medium",
        s.bg,
        s.text,
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", s.dot)} aria-hidden="true" />
      <span>{label ?? s.label}</span>
    </span>
  );
}

export function MemoryStatusIcon({
  status,
  size = 15,
}: {
  status: MemoryStatus;
  size?: number;
}) {
  switch (status) {
    case "VERIFIED":
      return (
        <CheckCircle
          size={size}
          weight="fill"
          className="shrink-0 text-[var(--status-success-text)]"
          aria-label="Verified"
        />
      );
    case "ACTIVE":
      return (
        <CircleDashed
          size={size}
          weight="bold"
          className="shrink-0 text-[var(--brand-text)]"
          aria-label="Active"
        />
      );
    case "REVIEW":
      return (
        <WarningCircle
          size={size}
          weight="fill"
          className="shrink-0 text-[var(--status-warning-text)]"
          aria-label="Needs review"
        />
      );
    case "ARCHIVED":
      return (
        <Clock
          size={size}
          className="shrink-0 text-[var(--text-tertiary)]"
          aria-label="Archived"
        />
      );
    default:
      return <XCircle size={size} className="shrink-0 text-[var(--text-tertiary)]" />;
  }
}
