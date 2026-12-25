"use client";

import { Archive, CheckCircle, WarningCircle } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/brand-mark";
import { useAuthUser, useMemories, useUpdateMemory } from "@/hooks/use-memlayer";
import { formatRelativeTime } from "@/lib/utils";

export default function TriagePage() {
  const { data: user } = useAuthUser();
  const { data: reviewItems = [], isLoading } = useMemories(
    { status: "REVIEW" },
    Boolean(user),
  );
  const updateMemory = useUpdateMemory();

  return (
    <div className="mx-auto w-full max-w-[1080px] space-y-5 p-4 sm:p-6">
      <div>
        <h1 className="text-[20px] font-semibold tracking-[-0.025em] text-[var(--text-primary)]">
          Needs Review
        </h1>
        <p className="mt-0.5 text-[13px] text-[var(--text-secondary)]">
          Memories flagged with status <code className="font-mono">REVIEW</code> awaiting verification or archiving.
        </p>
      </div>

      {isLoading ? (
        <div className="p-8 text-center text-[13px] text-[var(--text-tertiary)]">
          Loading review queue...
        </div>
      ) : reviewItems.length === 0 ? (
        <EmptyState
          icon={<CheckCircle size={22} className="text-[var(--status-success-text)]" />}
          title="Nothing waiting for review"
          description="All your memories are clean. Any memory marked as Needs Review will appear here."
        />
      ) : (
        <div className="space-y-3.5">
          {reviewItems.map((m) => (
            <Card key={m.id} className="p-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <WarningCircle
                      size={16}
                      weight="fill"
                      className="text-[var(--status-warning-text)]"
                    />
                    <span className="font-mono text-[12px] text-[var(--text-tertiary)]">
                      {m.code}
                    </span>
                    <Badge variant="neutral" className="capitalize">
                      {m.scope.toLowerCase()}
                    </Badge>
                    <span className="font-mono text-[11px] text-[var(--text-tertiary)]">
                      {formatRelativeTime(m.updatedAt)}
                    </span>
                  </div>
                  <h2 className="text-[14.5px] font-semibold text-[var(--text-primary)]">
                    {m.title}
                  </h2>
                  {m.content && (
                    <p className="max-w-[68ch] text-[12.5px] leading-5 text-[var(--text-secondary)]">
                      {m.content}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => {
                      updateMemory.mutate({ id: m.id, data: { status: "ARCHIVED" } });
                      toast.success(`${m.code} archived`);
                    }}
                  >
                    <Archive size={14} />
                    Archive
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => {
                      updateMemory.mutate({ id: m.id, data: { status: "VERIFIED" } });
                      toast.success(`${m.code} verified`);
                    }}
                  >
                    <CheckCircle size={14} />
                    Verify
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
