import { apiJson } from "./client";
import {
  DryRunResultSchema,
  OwnerConfigSchema,
  type DryRunResult,
  type OwnerConfig,
} from "./schemas";

export async function getOwnerConfig(branchId: number): Promise<OwnerConfig> {
  const data = await apiJson<unknown>(`/api/owner-config/${branchId}`);
  return OwnerConfigSchema.parse(data);
}

export async function saveOwnerConfig(branchId: number, config: Partial<OwnerConfig>): Promise<OwnerConfig> {
  const data = await apiJson<unknown>(`/api/owner-config/${branchId}`, { json: config });
  return OwnerConfigSchema.parse(data);
}

export async function startDryRun(branchId: number): Promise<DryRunResult> {
  const data = await apiJson<unknown>("/api/dry-run", { json: { branch_id: branchId } });
  return DryRunResultSchema.parse(data);
}

export async function testSendSms(message: string): Promise<{ sent: boolean; to?: string; error?: string }> {
  return apiJson("/api/test-send-sms", { json: { message } });
}

export async function testSendEmail(payload: { subject?: string; html_content?: string; message?: string }): Promise<
  { sent: boolean; to?: string; error?: string }
> {
  return apiJson("/api/test-send-email", { json: payload });
}
