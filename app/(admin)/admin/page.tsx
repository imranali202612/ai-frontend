import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { PageHeader } from "@/components/app/page-header";
import { safeFetch } from "@/lib/api/client";
import { fetchAdminOverview } from "@/lib/api/overview";

export const dynamic = "force-dynamic";

/**
 * Admin home — single-pane investor/operator view of MIA system health,
 * pilot scope, pipeline activity, and recent decisions. All data comes
 * from `/api/admin/overview` (a single backend round-trip), with
 * graceful degradation if any sub-fetch in that endpoint fails.
 */
export default async function AdminHome() {
  const overview = await safeFetch(() => fetchAdminOverview(), null);
  return (
    <>
      <PageHeader
        title="Admin"
        description="MIA system health, pilot scope, and live decision activity at a glance."
      />
      <AdminDashboard overview={overview} />
    </>
  );
}
