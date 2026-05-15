import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center px-6 py-10 text-center">
      <div className="mx-auto max-w-md space-y-4">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">404</p>
        <h1 className="text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="text-sm text-muted-foreground">
          The page you are looking for does not exist or you may not have access.
        </p>
        <Button asChild>
          <Link href="/">
            <ArrowLeft className="mr-1.5 size-4" />
            Back to home
          </Link>
        </Button>
      </div>
    </div>
  );
}
