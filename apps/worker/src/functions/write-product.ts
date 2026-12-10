import {
  type ProductChapter,
  ProductContentSchema,
  type ProductFrame,
  producerChapter,
  producerFrame,
  runAgent,
  safetyNotes,
} from "@honeymoney/agents";
import { NonRetriableError } from "inngest";
import { inngest } from "../client";
import { resolveCaller } from "../keys";
import { notifyFinished } from "../notify";
import { reserveModelCall } from "../store";
import { getAdminClient } from "../supabase";
import { failOpenRuns, loadJob, startJobRun, updateJobRun } from "./on-demand";

/** The Producer writes the product: opening and closing first, then one chapter per module. */
export const writeProduct = inngest.createFunction(
  {
    id: "write-product",
    name: "Write the product (Producer)",
    retries: 2,
    concurrency: [{ key: "event.data.userId", limit: 1 }],
    onFailure: async ({ event, error }) => {
      await failOpenRuns(getAdminClient(), event.data.event.data.projectId, "producer", error);
    },
  },
  { event: "product/write.requested" },
  async ({ event, step }) => {
    const admin = getAdminClient();
    const { projectId, userId } = event.data;

    const job = await step.run("load", () => loadJob(admin, projectId, userId));
    const offer = job.deliverables.strategist;
    if (!offer) throw new NonRetriableError("The offer is not ready yet");
    const context = { briefing: job.briefing, offer, audience: job.deliverables.researcher, copy: job.deliverables.copywriter };

    // Resolved on every invocation and kept in memory only: never returned from a step.
    const caller = await resolveCaller(admin, { user_id: userId, ai_provider: job.project.ai_provider });
    const runId = await step.run("start", () =>
      startJobRun(admin, {
        projectId,
        userId,
        agent: "producer",
        promptVersion: producerFrame.version,
        keySource: caller.keySource,
        input: { modules: offer.modules.map((m) => m.title) },
      }),
    );
    const totalChapters = offer.modules.length;
    let tokens = { inputTokens: 0, outputTokens: 0 };

    const frame = await step.run("frame", async () => {
      await reserveModelCall(admin, userId, caller.keySource);
      const result = await runAgent(producerFrame, context, caller.call);
      await updateJobRun(admin, runId, { output: { ...result.output, chapters: [], totalChapters, safety: [] } });
      return { output: result.output, usage: result.usage };
    });
    tokens = add(tokens, frame.usage);

    const chapters: ProductChapter[] = [];
    for (let index = 0; index < totalChapters; index++) {
      const chapter = await step.run(`chapter-${index + 1}`, async () => {
        await reserveModelCall(admin, userId, caller.keySource);
        const result = await runAgent(producerChapter, { ...context, index }, caller.call);
        await updateJobRun(admin, runId, {
          output: { ...frame.output, chapters: [...chapters, result.output], totalChapters, safety: [] },
        });
        return { output: result.output, usage: result.usage };
      });
      chapters.push(chapter.output);
      tokens = add(tokens, chapter.usage);
    }

    await step.run("finish", async () => {
      const content = finishProduct(frame.output, chapters, totalChapters);
      await updateJobRun(admin, runId, { output: content, status: "succeeded", ...tokens });
    });
    await step.run("notify", () => notifyFinished(admin, { userId, projectId, kind: "product" }));
    return { chapters: chapters.length };
  },
);

export function finishProduct(frame: ProductFrame, chapters: ProductChapter[], totalChapters: number) {
  const draft = { ...frame, chapters, totalChapters };
  return ProductContentSchema.parse({ ...draft, safety: safetyNotes(draft, "product").slice(0, 60) });
}

function add(a: { inputTokens: number; outputTokens: number }, b: { inputTokens: number; outputTokens: number }) {
  return { inputTokens: a.inputTokens + b.inputTokens, outputTokens: a.outputTokens + b.outputTokens };
}
