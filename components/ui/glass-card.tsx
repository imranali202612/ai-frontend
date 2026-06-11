import * as React from "react";

import { cn } from "@/lib/utils";

function GlassCard({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="glass-card"
      className={cn("glass-panel rounded-2xl", className)}
      {...props}
    />
  );
}

export { GlassCard };
