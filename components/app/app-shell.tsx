import type { ReactNode } from "react";

import { SideNav } from "@/components/app/side-nav";
import { TopNav } from "@/components/app/top-nav";
import type { SessionUser } from "@/lib/auth/roles";

interface AppShellProps {
  user: SessionUser;
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh w-full">
      <SideNav user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav user={user} />
        <main className="flex-1 overflow-x-hidden bg-muted/20 px-4 py-6 lg:px-8 lg:py-8">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
