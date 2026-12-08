import { asData } from "../../data";
import {
  type AudienceMap,
  type Briefing,
  type Copy,
  type OfferSkeleton,
  type ProductChapter,
  ProductChapterSchema,
  type ProductFrame,
  ProductFrameSchema,
} from "../../schemas";
import type { AgentDefinition } from "../../types";
import { LANGUAGE_NAMES } from "../shared";
import { CHAPTER_SYSTEM, FRAME_SYSTEM, VERSION } from "./prompt.v1";

export type ProducerContext = {
  briefing: Briefing;
  offer: OfferSkeleton;
  audience?: AudienceMap;
  copy?: Copy;
};

export type ProducerChapterInput = ProducerContext & { index: number };

function context({ briefing, offer, audience, copy }: ProducerContext): string[] {
  return [
    `Write every text field in ${LANGUAGE_NAMES[briefing.language]}. Product format: ${offer.format}.`,
    "Briefing (the creator's own experience is the main source):",
    asData("briefing", briefing),
    "Offer skeleton (modules, lessons, promise, guarantee):",
    asData("offer", offer),
    audience ? `Audience map:\n${asData("audience_map", audience)}` : "",
    copy ? `Promise made on the sales page:\n${asData("sales_promise", { headline: copy.headline, subheadline: copy.subheadline, benefits: copy.salesPage.benefits })}` : "",
  ];
}

/** Opening and closing of the product. */
export const producerFrame: AgentDefinition<ProducerContext, ProductFrame> = {
  name: "producer",
  version: VERSION,
  role: "Writes the product itself",
  system: FRAME_SYSTEM,
  outputSchema: ProductFrameSchema,
  buildPrompt: (input) => context(input).filter(Boolean).join("\n\n"),
};

/** One chapter per module of the offer. */
export const producerChapter: AgentDefinition<ProducerChapterInput, ProductChapter> = {
  name: "producer",
  version: VERSION,
  role: "Writes the product itself",
  system: CHAPTER_SYSTEM,
  outputSchema: ProductChapterSchema,
  buildPrompt: (input) => {
    const module = input.offer.modules[input.index];
    if (!module) throw new Error(`The offer has no module ${input.index + 1}`);
    return [
      ...context(input),
      "Outline of the whole material (for continuity):",
      asData("outline", input.offer.modules.map((m, i) => `${i + 1}. ${m.title}`)),
      `Write chapter ${input.index + 1} of ${input.offer.modules.length}:`,
      asData("chapter_to_write", module),
    ]
      .filter(Boolean)
      .join("\n\n");
  },
};
