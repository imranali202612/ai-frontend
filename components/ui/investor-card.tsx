import * as React from "react";

import { cn } from "@/lib/utils";

interface InvestorCardProps extends React.ComponentProps<"div"> {
  accent?: boolean;
  hover?: boolean;
}

function InvestorCard({ className, accent, hover = true, ...props }: InvestorCardProps) {
  return (
    <div
      data-slot="investor-card"
      className={cn(
        "relative overflow-hidden rounded-2xl border border-border/50 bg-card/95 shadow-sm backdrop-blur-sm",
        hover && "transition-all duration-300 hover:border-primary/20 hover:shadow-lg hover:shadow-primary/[0.06]",
        accent && "before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-gradient-to-r before:from-transparent before:via-primary/40 before:to-transparent",
        className,
      )}
      {...props}
    />
  );
}

function InvestorCardHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex flex-col gap-1.5 px-6 pt-6 pb-4 sm:flex-row sm:items-center sm:justify-between", className)}
      {...props}
    />
  );
}

function InvestorCardTitle({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("text-base font-semibold tracking-tight", className)} {...props} />;
}

function InvestorCardDescription({ className, ...props }: React.ComponentProps<"p">) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

function InvestorCardContent({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("px-6 pb-6", className)} {...props} />;
}

export { InvestorCard, InvestorCardHeader, InvestorCardTitle, InvestorCardDescription, InvestorCardContent };
