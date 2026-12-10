import { PromotionKitSchema, promoterAssets, promoterPlan, runAgent, safetyNotes } from "@honeymoney/agents";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { resolveCaller } from "../keys";
import { notifyFinished } from "../notify";
import { reserveModelCall } from "../store";
import { getAdminClient } from "../supabase";
import { failOpenRuns, loadJob, startJobRun, updateJobRun } from "./on-demand";

/** Link the creator shares, when the page is published (same rule as the web app). */
export function pageLink(slug: string, env: Record<string, string | undefined> = process.env): string {
  const domain = env.NEXT_PUBLIC_PAGES_DOMAIN?.trim().toLowerCase();
  if (domain) return `https://${slug}.${domain}`;
  return `${(env.NEXT_PUBLIC_APP_URL ?? "").replace(/\/+$/, "")}/sites/${slug}`;
}

/** The Promoter builds the organic promotion kit: 30-day plan, then carousels and conversation scripts. */
export const promote = inngest.createFunction(
  {
    id: "promote",
    name: "Promotion kit (Promoter)",
    retries: 2,
    concurrency: [{ key: "event.data.userId", limit: 1 }],
    onFailure: async ({ event, error }) => {
      await failOpenRuns(getAdminClient(), event.data.event.data.projectId, "promoter", error);
    },
  },
  { event: "promotion/requested" },
  async ({ event, step }) => {
    const admin = getAdminClient();
    const { projectId, userId } = event.data;

    const job = await step.run("load", async () => {
      const loaded = await loadJob(admin, projectId, userId);
      const { data: page } = await admin.from("pages").select("slug, published_at").eq("project_id", projectId).maybeSingle();
      return { ...loaded, pageUrl: page?.published_at ? pageLink(page.slug) : undefined };
    });
    const { strategist: offer, researcher: audience } = job.deliverables;
    if (!offer || !audience) throw new NonRetriableError("The offer is not ready yet");
    const input = { briefing: job.briefing, offer, audience, copy: job.deliverables.copywriter, pageUrl: job.pageUrl };

    const caller = await resolveCaller(admin, { user_id: userId, ai_provider: job.project.ai_provider });
    const runId = await step.run("start", () =>
      startJobRun(admin, { projectId, userId, agent: "promoter", promptVersion: promoterPlan.version, keySource: caller.keySource, input: {} }),
    );

    const plan = await step.run("plan", async () => {
      await reserveModelCall(admin, userId, caller.keySource);
      const result = await runAgent(promoterPlan, input, caller.call);
      return { output: result.output, usage: result.usage };
    });
    const assets = await step.run("assets", async () => {
      await reserveModelCall(admin, userId, caller.keySource);
      const result = await runAgent(promoterAssets, input, caller.call);
      return { output: result.output, usage: result.usage };
    });

    await step.run("finish", async () => {
      const draft = { ...plan.output, ...assets.output };
      const kit = PromotionKitSchema.parse({ ...draft, safety: safetyNotes(draft, "promotion").slice(0, 60) });
      await updateJobRun(admin, runId, {
        output: kit,
        status: "succeeded",
        inputTokens: plan.usage.inputTokens + assets.usage.inputTokens,
        outputTokens: plan.usage.outputTokens + assets.usage.outputTokens,
      });
    });
    await step.run("notify", () => notifyFinished(admin, { userId, projectId, kind: "promotion" }));
    return { days: plan.output.calendar.length };
  },
);
