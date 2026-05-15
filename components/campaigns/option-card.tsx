"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

interface OptionCardProps {
  active: boolean;
  title: string;
  detail?: string;
  onSelect: () => void;
  disabled?: boolean;
}

export function OptionCard({ active, title, detail, onSelect, disabled }: OptionCardProps) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={(e) => {
        e.preventDefault();
        if (!disabled) onSelect();
      }}
      disabled={disabled}
      className={cn(
        "group relative w-full rounded-lg border bg-card p-4 text-left transition",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "active:scale-[0.99]",
        active
          ? "border-primary bg-primary/5 ring-1 ring-primary/30"
          : "hover:border-primary/40 hover:bg-accent/30",
        disabled && "opacity-50 cursor-not-allowed",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-semibold">{title}</p>
          {detail && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>}
        </div>
        <span
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-full border transition",
            active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-transparent",
          )}
          aria-hidden="true"
        >
          {active && <Check className="size-3" />}
        </span>
      </div>
    </button>
  );
}
