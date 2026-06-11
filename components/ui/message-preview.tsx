"use client";

import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** iPhone-style SMS bubble frame for investor demos. */
export function SmsPreviewFrame({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-sm", className)}>
      <div className="overflow-hidden rounded-[1.75rem] border border-border/60 bg-gradient-to-b from-muted/50 to-card shadow-xl shadow-primary/10 ring-1 ring-black/5">
        <div className="flex items-center justify-center gap-1 border-b border-border/50 bg-muted/30 px-4 py-2">
          <span className="size-1 rounded-full bg-muted-foreground/30" />
          <span className="size-1 rounded-full bg-muted-foreground/30" />
          <span className="size-1 rounded-full bg-muted-foreground/30" />
          <span className="ml-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            SMS preview
          </span>
        </div>
        <div className="space-y-3 p-5">
          <div className="flex justify-end">
            <div className="max-w-[88%] break-words [overflow-wrap:anywhere] rounded-2xl rounded-br-md bg-gradient-to-br from-primary to-[oklch(0.45_0.08_210)] px-4 py-3 text-sm leading-relaxed text-primary-foreground shadow-md shadow-primary/25">
              {message}
            </div>
          </div>
          <p className="text-center text-[10px] text-muted-foreground">Delivered · Reply STOP to opt out</p>
        </div>
      </div>
    </div>
  );
}

/** Email client chrome for HTML preview iframe. */
export function EmailPreviewFrame({
  subject,
  children,
  className,
}: {
  subject: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("overflow-hidden rounded-2xl border border-border/50 bg-card shadow-lg shadow-primary/5", className)}>
      <div className="flex items-center gap-2 border-b border-border/40 bg-muted/25 px-4 py-3">
        <span className="grid size-8 place-items-center rounded-lg bg-primary/10 text-primary">
          <span className="text-xs font-bold">@</span>
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Email preview
          </p>
          <p className="truncate text-sm font-semibold">{subject}</p>
        </div>
      </div>
      <div className="bg-white dark:bg-zinc-950">{children}</div>
    </div>
  );
}
