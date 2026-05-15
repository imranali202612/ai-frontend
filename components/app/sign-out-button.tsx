"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { signOutLocal } from "@/lib/auth/cognito";

export function SignOutButton() {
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

  return (
    <Button variant="ghost" size="sm" onClick={onClick} disabled={loading} className="justify-start gap-2">
      <LogOut className="size-4" />
      Sign out
    </Button>
  );
}
