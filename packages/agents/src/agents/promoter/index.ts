import { asData } from "../../data";
import {
  type AudienceMap,
  type Briefing,
  type Copy,
  type OfferSkeleton,
  type PromotionAssets,
  PromotionAssetsSchema,
  type PromotionPlan,
  PromotionPlanSchema,
} from "../../schemas";
import type { AgentDefinition } from "../../types";
import { LANGUAGE_NAMES } from "../shared";
import { ASSETS_SYSTEM, PLAN_SYSTEM, VERSION } from "./prompt.v1";

export type PromoterInput = {
  briefing: Briefing;
  offer: OfferSkeleton;
  audience: AudienceMap;
  copy?: Copy;
  /** Link the creator shares (published page), if any. */
  pageUrl?: string;
};

function context({ briefing, offer, audience, copy, pageUrl }: PromoterInput): string {
  return [
    `Write every text field in ${LANGUAGE_NAMES[briefing.language]}.`,
    "Briefing:",
    asData("briefing", briefing),
    "Audience map (pains, desires, objections, triggers, vocabulary):",
    asData("audience_map", audience),
    "Offer:",
    asData("offer", { productName: offer.productName, promise: offer.promise, bigIdea: offer.bigIdea, format: offer.format, price: offer.suggestedPrice, guarantee: offer.guarantee, modules: offer.modules.map((m) => m.title), bonuses: offer.bonuses.map((b) => b.title) }),
    copy ? `Sales copy highlights:\n${asData("copy", { headline: copy.headline, benefits: copy.salesPage.benefits, faq: copy.salesPage.faq })}` : "",
    pageUrl ? `The sales page link (use "link na bio" in posts; the link itself only in DMs): ${pageUrl}` : "",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export const promoterPlan: AgentDefinition<PromoterInput, PromotionPlan> = {
  name: "promoter",
  version: VERSION,
  role: "Plans 30 days of organic promotion",
  system: PLAN_SYSTEM,
  outputSchema: PromotionPlanSchema,
  buildPrompt: context,
};

export const promoterAssets: AgentDefinition<PromoterInput, PromotionAssets> = {
  name: "promoter",
  version: VERSION,
  role: "Writes carousels, objection replies and DM scripts",
  system: ASSETS_SYSTEM,
  outputSchema: PromotionAssetsSchema,
  buildPrompt: context,
};
