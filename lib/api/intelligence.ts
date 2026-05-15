import { apiJson } from "./client";

export async function getRfm(branchId: number): Promise<unknown> {
  return apiJson(`/api/intelligence/${branchId}/rfm`);
}

export async function getCooccurrence(branchId: number): Promise<unknown> {
  return apiJson(`/api/intelligence/${branchId}/cooccurrence`);
}

export async function getBaselines(branchId: number): Promise<unknown> {
  return apiJson(`/api/intelligence/${branchId}/baselines`);
}

export async function refreshIntelligence(): Promise<unknown> {
  return apiJson("/api/refresh-intelligence", { method: "POST", json: {} });
}

export async function getRefreshStatus(): Promise<unknown> {
  return apiJson("/api/refresh-status");
}
