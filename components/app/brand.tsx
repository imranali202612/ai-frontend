import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  className?: string;
  /** "compact" shows just the MIA wordmark; "full" shows the Studio lockup. */
  variant?: "compact" | "full";
  /** Sidebar-sized wordmark (matches investor nav mockup). */
  compact?: boolean;
  /** Explicit logo height override (Tailwind h-* class). Wins over compact. */
  heightClass?: string;
}

export function Brand({ href = "/", className, variant = "compact", compact = false, heightClass }: BrandProps) {
  if (variant === "full") {
    return (
      <Link href={href} className={cn("inline-flex items-center", className)} aria-label="MIA Studio">
        <Image
          src="/brand/mia-studio-wordmark-light.png"
          alt="MIA Studio"
          width={1024}
          height={512}
          priority
          className="block h-12 w-auto dark:hidden"
        />
        <Image
          src="/brand/mia-studio-wordmark-dark.png"
          alt="MIA Studio"
          width={1024}
          height={682}
          priority
          className="hidden h-12 w-auto dark:block"
        />
      </Link>
    );
  }

  const logoHeight = heightClass ?? (compact ? "h-9" : "h-14");

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="MIA by Innowi"
    >
      <Image
        src="/brand/mia-wordmark-light.png"
        alt="MIA"
        width={484}
        height={181}
        priority
        className={cn("block w-auto dark:hidden", logoHeight)}
      />
      <Image
        src="/brand/mia-wordmark-dark.png"
        alt="MIA"
        width={484}
        height={181}
        priority
        className={cn("hidden w-auto dark:block", logoHeight)}
      />
      <span className={cn("inline-flex items-center gap-2", compact ? "" : "hidden sm:inline-flex")}>
        <span className="h-4 w-px bg-border/80" aria-hidden />
        <span className="text-[10px] font-medium tracking-wide text-muted-foreground">by Innowi</span>
      </span>
    </Link>
  );
}
