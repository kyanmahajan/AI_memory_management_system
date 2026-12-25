import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2 py-0.5 text-[11.5px] font-medium leading-4 transition-colors",
  {
    variants: {
      variant: {
        neutral:
          "bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border-default)]",
        brand:
          "bg-[var(--brand-soft)] text-[var(--brand-text)] border border-[var(--brand-border)]",
        success:
          "bg-[var(--status-success-soft)] text-[var(--status-success-text)] border border-[var(--status-success-text)]/20",
        warning:
          "bg-[var(--status-warning-soft)] text-[var(--status-warning-text)] border border-[var(--status-warning-text)]/20",
        danger:
          "bg-[var(--status-danger-soft)] text-[var(--status-danger-text)] border border-[var(--status-danger-text)]/20",
        info:
          "bg-[var(--status-info-soft)] text-[var(--status-info-text)] border border-[var(--status-info-text)]/20",
        mono:
          "font-mono text-[11px] bg-[var(--surface-2)] text-[var(--text-secondary)] border border-[var(--border-default)] px-1.5",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
