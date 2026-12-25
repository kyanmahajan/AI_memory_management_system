"use client";

import { useState } from "react";
import { Check, Copy, Eye, EyeSlash } from "@phosphor-icons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cn, maskSecret } from "@/lib/utils";

interface SecretKeyFieldProps {
  value: string;
  label?: string;
  defaultRevealed?: boolean;
  canReveal?: boolean;
  className?: string;
}

export function SecretKeyField({
  value,
  label,
  defaultRevealed = false,
  canReveal = true,
  className,
}: SecretKeyFieldProps) {
  const [revealed, setRevealed] = useState(defaultRevealed);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      toast.success(label ? `${label} copied to clipboard` : "Copied to clipboard");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Unable to copy to clipboard");
    }
  };

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-2 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-canvas)] px-3 py-1.5",
        className,
      )}
    >
      <code className="min-w-0 flex-1 truncate font-mono text-[12px] text-[var(--text-primary)] select-all">
        {revealed ? value : maskSecret(value)}
      </code>
      <div className="flex shrink-0 items-center gap-1">
        {canReveal && (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setRevealed((r) => !r)}
            aria-label={revealed ? "Hide secret value" : "Reveal secret value"}
          >
            {revealed ? (
              <EyeSlash size={13} aria-hidden="true" />
            ) : (
              <Eye size={13} aria-hidden="true" />
            )}
            <span>{revealed ? "Hide" : "Reveal"}</span>
          </Button>
        )}
        <Button
          type="button"
          variant="secondary"
          size="xs"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : "Copy value"}
        >
          {copied ? (
            <Check size={13} className="text-[var(--status-success-text)]" aria-hidden="true" />
          ) : (
            <Copy size={13} aria-hidden="true" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>
    </div>
  );
}
