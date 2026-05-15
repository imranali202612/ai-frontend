import { PageHeader } from "@/components/app/page-header";
import { UsersClient } from "@/components/admin/users-client";
import { safeFetch } from "@/lib/api/client";
import { listAdminUsers } from "@/lib/api/users";
import { listBranches } from "@/lib/api/branches";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const [users, branches] = await Promise.all([
    safeFetch(() => listAdminUsers(), []),
    safeFetch(() => listBranches(), []),
  ]);

  return (
    <>
      <PageHeader
        title="Users"
        description="Invite Innowi admins and restaurant operators. Cognito handles email + password resets."
      />
      <UsersClient initialUsers={users} branches={branches} />
    </>
  );
}
