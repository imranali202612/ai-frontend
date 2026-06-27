"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { signOutLocal } from "@/lib/auth/cognito";

export function SignOutButton({ collapsed = false }: { collapsed?: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onClick() {
    setLoading(true);
    try {
      signOutLocal();
      await fetch("/api/auth/session", { method: "DELETE" });
    } finally {
      setLoading(false);
      router.push("/login");
      router.refresh();
    }
  }

  if (collapsed) {
    return (
      <Button
        variant="ghost"
        size="icon-sm"
        onClick={onClick}
        disabled={loading}
        title="Sign out"
        aria-label="Sign out"
        className="text-muted-foreground hover:text-foreground"
      >
        <LogOut className="size-4" />
      </Button>
    );
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={onClick}
      disabled={loading}
      className="w-full justify-start gap-2 text-muted-foreground hover:text-foreground"
    >
      <LogOut className="size-4" />
      Sign out
    </Button>
  );
}
