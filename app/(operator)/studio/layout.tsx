import type { ReactNode } from "react";

import { AppShell } from "@/components/app/app-shell";
import { requireRole } from "@/lib/auth/session";

export default async function StudioLayout({ children }: { children: ReactNode }) {
  const { user } = await requireRole("business");
  return <AppShell user={user}>{children}</AppShell>;
}
