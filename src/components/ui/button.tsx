import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[6px] text-[13px] font-medium transition-colors duration-150 cursor-pointer disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--brand-fill)] text-white hover:bg-[var(--brand-fill-hover)] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
        secondary:
          "bg-[var(--surface-2)] text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--surface-3)] hover:border-[var(--border-strong)]",
        outline:
          "bg-transparent text-[var(--text-primary)] border border-[var(--border-default)] hover:bg-[var(--surface-2)] hover:border-[var(--border-strong)]",
        ghost:
          "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-2)]",
        destructive:
          "bg-[var(--status-danger-fill)] text-white hover:opacity-90",
        "destructive-soft":
          "bg-[var(--status-danger-soft)] text-[var(--status-danger-text)] border border-[var(--status-danger-text)]/20 hover:bg-[var(--status-danger-soft)]/80",
      },
      size: {
        xs: "h-7 px-2 text-[12px]",
        sm: "h-8 px-2.5 text-[12.5px]",
        default: "h-9 px-3.5",
        lg: "h-10 px-4 text-[13.5px]",
        icon: "h-8 w-8",
        "icon-sm": "h-7 w-7",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
