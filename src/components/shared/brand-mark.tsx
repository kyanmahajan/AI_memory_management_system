import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[var(--brand-fill)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1.75L14 5.25L8 8.75L2 5.25L8 1.75Z"
          fill="currentColor"
          fillOpacity="0.95"
        />
        <path
          d="M2 8.25L8 11.75L14 8.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.78"
        />
        <path
          d="M2 11.25L8 14.75L14 11.25"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.46"
        />
      </svg>
    </span>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[8px] border border-dashed border-[var(--border-default)] bg-[var(--surface-1)]/60 px-6 py-12 text-center">
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-[8px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--text-secondary)]">
        {icon}
      </div>
      <h3 className="text-[14px] font-semibold text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 max-w-[360px] text-[12.5px] leading-5 text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
