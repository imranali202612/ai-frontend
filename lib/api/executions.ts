import { z } from "zod";
import { apiJson } from "./client";
import { PipelineExecutionSchema, type PipelineExecution } from "./schemas";

export async function listExecutions(): Promise<PipelineExecution[]> {
  const data = await apiJson<unknown>("/api/executions");
  return z.array(PipelineExecutionSchema).parse(data);
}

export async function getExecutionOutput(name: string): Promise<unknown> {
  return apiJson(`/api/executions/${name}/output`);
}
