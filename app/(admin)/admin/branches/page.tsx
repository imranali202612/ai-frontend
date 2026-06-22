import { PageHeader } from "@/components/app/page-header";
import { RestaurantsClient } from "@/components/admin/restaurants-client";
import { Reveal } from "@/components/motion/primitives";
import { listBranches } from "@/lib/api/branches";
import { safeFetch } from "@/lib/api/client";
import { listAdminUsers } from "@/lib/api/users";

export const dynamic = "force-dynamic";

export default async function AdminBranchesPage() {
  const [branches, users] = await Promise.all([
    safeFetch(() => listBranches(), []),
    safeFetch(() => listAdminUsers(), []),
  ]);

  return (
    <>
      <PageHeader
        title="Restaurants"
        description="Manage pilot restaurants and their operator accounts. Onboarding creates a Cognito user scoped to a single branch."
      />
      <Reveal direction="up">
        <RestaurantsClient branches={branches} initialUsers={users} />
      </Reveal>
    </>
  );
}
