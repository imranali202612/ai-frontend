import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Small uppercase label shown above the title. */
  eyebrow?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <div className="anim-fade-up mb-8 flex flex-col gap-5 border-b border-border/40 pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div className="page-header-accent space-y-2">
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary/80">
            {eyebrow}
          </p>
        )}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">{title}</h1>
        {description && (
          <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>
        )}
      </div>
      {actions && (
        <div className="anim-fade-up delay-100 flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      )}
    </div>
  );
}
