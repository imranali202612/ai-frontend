import { apiJson } from "./client";
import { WhoamiSchema, type Whoami } from "./schemas";

export async function getWhoami(): Promise<Whoami> {
  const data = await apiJson<unknown>("/api/whoami");
  return WhoamiSchema.parse(data);
}
