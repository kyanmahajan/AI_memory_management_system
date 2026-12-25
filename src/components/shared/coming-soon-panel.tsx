import Link from "next/link";
import { ArrowRight } from "@phosphor-icons/react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function ComingSoonPanel({
  title,
  description,
  icon,
  plannedItems,
}: {
  title: string;
  description: string;
  icon: React.ReactNode;
  plannedItems: string[];
}) {
  return (
    <div className="mx-auto w-full max-w-[960px] p-4 sm:p-6">
      <Card className="p-8 sm:p-10">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--border-default)] bg-[var(--surface-2)] text-[var(--brand-text)]">
            {icon}
          </div>
          <Badge variant="brand">Deferred — Next Phase</Badge>
        </div>
        <h1 className="mt-5 text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
          {title}
        </h1>
        <p className="mt-1.5 max-w-[60ch] text-[13px] leading-6 text-[var(--text-secondary)]">
          {description}
        </p>

        <ul className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {plannedItems.map((item) => (
            <li
              key={item}
              className="flex items-center gap-2 rounded-[6px] border border-[var(--border-subtle)] bg-[var(--surface-2)]/50 px-3 py-2 text-[12.5px] text-[var(--text-secondary)]"
            >
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-fill)]" />
              {item}
            </li>
          ))}
        </ul>

        <div className="mt-7">
          <Button asChild size="sm">
            <Link href="/memories">
              Back to Memories
              <ArrowRight size={14} />
            </Link>
          </Button>
        </div>
      </Card>
    </div>
  );
}
