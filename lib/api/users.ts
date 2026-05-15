import { z } from "zod";
import { apiJson } from "./client";
import { AdminUserSchema, type AdminUser } from "./schemas";

export async function listAdminUsers(): Promise<AdminUser[]> {
  const data = await apiJson<{ users: unknown[] }>("/api/admin/users");
  return z.array(AdminUserSchema).parse(data.users);
}

export async function inviteUser(payload: {
  email: string;
  role: "admin" | "business";
  branch_id?: number | string;
  name?: string;
}): Promise<{ invited: boolean }> {
  return apiJson("/api/admin/users/invite", { json: payload });
}

export async function updateUser(
  username: string,
  actions: { enabled?: boolean; role?: "admin" | "business"; branch_id?: number | string },
): Promise<{ updated: boolean }> {
  return apiJson(`/api/admin/users/${encodeURIComponent(username)}`, {
    method: "PATCH",
    json: { actions },
  });
}

export async function deleteUser(username: string): Promise<{ deleted: boolean }> {
  return apiJson(`/api/admin/users/${encodeURIComponent(username)}`, {
    method: "DELETE",
  });
}
