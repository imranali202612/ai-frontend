import Image from "next/image";
import Link from "next/link";

import { cn } from "@/lib/utils";

interface BrandProps {
  href?: string;
  className?: string;
  /** "compact" shows just the MIA wordmark; "full" shows the Studio lockup. */
  variant?: "compact" | "full";
}

export function Brand({ href = "/", className, variant = "compact" }: BrandProps) {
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

  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="MIA by Innowi"
    >
      <Image
        src="/brand/mia-wordmark-light.png"
        alt="MIA"
        width={1024}
        height={682}
        priority
        className="block h-14 w-auto dark:hidden"
      />
      <Image
        src="/brand/mia-wordmark-dark.png"
        alt="MIA"
        width={1024}
        height={682}
        priority
        className="hidden h-14 w-auto dark:block"
      />
      <span className="hidden items-center gap-2 sm:inline-flex">
        <span className="h-5 w-px bg-border" aria-hidden />
        <span className="text-[11px] font-medium tracking-wide text-primary">by Innowi</span>
      </span>
    </Link>
  );
}
