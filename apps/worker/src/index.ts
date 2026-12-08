import { generateOffer } from "./functions/generate-offer";
import { promote } from "./functions/promote";
import { reviewPage } from "./functions/review-page";
import { writeProduct } from "./functions/write-product";

export { inngest } from "./client";
export type { Events } from "./events";
export { readLimits, instanceModelConfigured } from "./limits";
export { inngestEnv } from "./inngest-env";

/** All queue functions. Served by apps/web at /api/inngest, or standalone by src/server.ts. */
export const functions = [generateOffer, reviewPage, writeProduct, promote];
