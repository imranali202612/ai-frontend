import type { ReactNode } from "react";

import { AttributionNotifier } from "@/components/app/attribution-notifier";
import { SideNav } from "@/components/app/side-nav";
import { TopNav } from "@/components/app/top-nav";
import type { SessionUser } from "@/lib/auth/roles";

interface AppShellProps {
  user: SessionUser;
  children: ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  return (
    <div className="flex min-h-dvh w-full bg-background">
      {/* Real-time "order attributed to MIA" toasts for the operator's own
          branch. Headless; business role only (admins have no branch). */}
      {user.role === "business" && user.branchId ? (
        <AttributionNotifier branchId={user.branchId} />
      ) : null}
      <SideNav user={user} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNav user={user} />
        <main className="studio-main flex-1 overflow-x-hidden px-4 py-6 lg:px-8 lg:py-10">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
