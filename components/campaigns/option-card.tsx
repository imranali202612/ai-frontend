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
        "spotlight group relative w-full overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "active:scale-[0.99]",
        active
          ? "border-primary/60 bg-primary/[0.06] shadow-md shadow-primary/10 ring-1 ring-primary/30"
          : "border-border/60 bg-card hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md hover:shadow-primary/5",
        disabled && "cursor-not-allowed opacity-50 hover:translate-y-0 hover:shadow-none",
      )}
    >
      {/* Selected accent rail */}
      <span
        className={cn(
          "pointer-events-none absolute inset-y-0 left-0 w-1 rounded-r-full bg-gradient-to-b from-primary to-brand transition-opacity duration-300",
          active ? "opacity-100" : "opacity-0",
        )}
        aria-hidden="true"
      />
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className={cn("text-sm font-semibold transition-colors", active && "text-primary")}>{title}</p>
          {detail && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>}
        </div>
        <span
          className={cn(
            "grid size-5 shrink-0 place-items-center rounded-full border transition-all duration-300",
            active
              ? "scale-100 border-primary bg-gradient-to-br from-primary to-brand text-primary-foreground shadow-sm shadow-primary/25"
              : "scale-90 border-border bg-transparent group-hover:border-primary/40",
          )}
          aria-hidden="true"
        >
          {active && <Check className="size-3" />}
        </span>
      </div>
    </button>
  );
}
