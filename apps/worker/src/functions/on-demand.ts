import { type AgentName, BriefingSchema, type Deliverables, safeErrorMessage } from "@honeymoney/agents";
import type { Json } from "@honeymoney/db";
import { NonRetriableError } from "inngest";
import { createSupabaseStore } from "../store";
import type { AdminClient } from "../supabase";

/**
 * Shared plumbing for agents that run on demand after the offer exists (Producer, Promoter):
 * one agent_runs row per job, updated with partial output so the office shows progress.
 */
export async function loadJob(admin: AdminClient, projectId: string, userId: string) {
  const { data: project, error } = await admin
    .from("projects")
    .select("id, user_id, briefing, ai_provider")
    .eq("id", projectId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(`load project: ${error.message}`);
  if (!project) throw new NonRetriableError("Project not found");
  const briefing = BriefingSchema.safeParse(project.briefing);
  if (!briefing.success) throw new NonRetriableError("Invalid briefing");
  const deliverables = await createSupabaseStore(admin, { id: projectId, user_id: userId }, "user").loadDeliverables();
  return { project, briefing: briefing.data, deliverables: deliverables as Partial<Deliverables> };
}

export async function startJobRun(
  admin: AdminClient,
  args: { projectId: string; userId: string; agent: AgentName; promptVersion: string; keySource: "user" | "instance"; input: unknown },
): Promise<string> {
  const { data, error } = await admin
    .from("agent_runs")
    .insert({
      project_id: args.projectId,
      user_id: args.userId,
      agent: args.agent,
      prompt_version: args.promptVersion,
      input: args.input as Json,
      status: "running",
      key_source: args.keySource,
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(`start run: ${error?.message}`);
  return data.id;
}

export async function updateJobRun(
  admin: AdminClient,
  runId: string,
  update: { output?: unknown; status?: "succeeded" | "failed"; error?: string; inputTokens?: number; outputTokens?: number },
): Promise<void> {
  const done = update.status !== undefined;
  const { error } = await admin
    .from("agent_runs")
    .update({
      ...(update.output !== undefined ? { output: update.output as Json } : {}),
      ...(done ? { status: update.status, finished_at: new Date().toISOString() } : {}),
      ...(update.error !== undefined ? { error: update.error } : {}),
      ...(update.inputTokens !== undefined ? { input_tokens: update.inputTokens, output_tokens: update.outputTokens ?? 0 } : {}),
    })
    .eq("id", runId);
  if (error) throw new Error(`update run: ${error.message}`);
}

/** Marks the job's open runs as failed (used by onFailure). */
export async function failOpenRuns(admin: AdminClient, projectId: string, agent: AgentName, err: unknown): Promise<void> {
  await admin
    .from("agent_runs")
    .update({ status: "failed", error: safeErrorMessage(err), finished_at: new Date().toISOString() })
    .eq("project_id", projectId)
    .eq("agent", agent)
    .in("status", ["queued", "running"]);
}
