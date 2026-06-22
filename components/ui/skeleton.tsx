import { cn } from "@/lib/utils"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      // `.skeleton` is a brand-tinted shimmer (see globals.css); falls back
      // to a calm pulse for reduced-motion users via the media query there.
      className={cn("skeleton", className)}
      {...props}
    />
  )
}

export { Skeleton }
