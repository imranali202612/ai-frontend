import type { ReactNode } from "react";

import { AppShell } from "@/components/app/app-shell";
import { PageMotion } from "@/components/app/page-motion";
import { requireRole } from "@/lib/auth/session";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { user } = await requireRole("admin");
  return (
    <AppShell user={user}>
      <PageMotion>{children}</PageMotion>
    </AppShell>
  );
}
