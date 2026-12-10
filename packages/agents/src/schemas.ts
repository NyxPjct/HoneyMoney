import { z } from "zod";

const text = (max: number, min = 1) => z.string().trim().min(min).max(max);

export const LOCALES = ["pt-BR", "es", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export const PRODUCT_FORMATS = ["ebook", "course", "spreadsheet", "mentoring", "template", "other"] as const;
export type ProductFormat = (typeof PRODUCT_FORMATS)[number];

export const CURRENCIES = ["BRL", "USD", "EUR"] as const;
export type Currency = (typeof CURRENCIES)[number];

// ---------------------------------------------------------------------------
// Briefing (user input)
// ---------------------------------------------------------------------------

/** Max serialized briefing size accepted by the API (the DB also caps it at 16 KB). */
export const MAX_BRIEFING_BYTES = 8 * 1024;

export const BriefingSchema = z.object({
  skill: text(600, 3).describe("What the person knows how to do / the skill behind the product"),
  audience: text(600, 3).describe("Who they want to help"),
  format: z.enum(PRODUCT_FORMATS),
  formatDetails: z.string().trim().max(300).optional(),
  priceCents: z.number().int().min(0).max(10_000_000).optional(),
  currency: z.enum(CURRENCIES),
  language: z.enum(LOCALES),
  extra: z.string().trim().max(1500).optional(),
  answers: z
    .array(z.object({ question: text(300), answer: text(600) }))
    .max(10)
    .optional(),
});
export type Briefing = z.infer<typeof BriefingSchema>;

export function briefingSize(briefing: unknown): number {
  return new TextEncoder().encode(JSON.stringify(briefing)).length;
}

// ---------------------------------------------------------------------------
// Optional catalog reference (Phase 2 feeds it; the pipeline already treats it as data)
// ---------------------------------------------------------------------------

export const CatalogReferenceSchema = z.object({
  name: z.string(),
  format: z.string(),
  niche: z.string(),
  funnel: z.string().nullable(),
  audience: z.string().nullable(),
  pains: z.array(z.string()),
});
export type CatalogReference = z.infer<typeof CatalogReferenceSchema>;

// ---------------------------------------------------------------------------
// Deliverables
// ---------------------------------------------------------------------------

export const ManagerOutputSchema = z.object({
  status: z.enum(["ready", "needs_info", "rejected"]),
  summary: text(600),
  questions: z.array(text(300, 3)).max(3),
  rejectionReason: z.string().max(400).nullable(),
});
export type ManagerOutput = z.infer<typeof ManagerOutputSchema>;

export const AWARENESS_LEVELS = ["unaware", "problem_aware", "solution_aware", "product_aware", "most_aware"] as const;

export const AudienceMapSchema = z.object({
  niche: text(120),
  subNiche: text(160),
  audienceProfile: text(800),
  pains: z.array(text(240)).min(3).max(8),
  desires: z.array(text(240)).min(2).max(8),
  objections: z.array(text(240)).min(2).max(8),
  awarenessLevel: z.enum(AWARENESS_LEVELS),
  vocabulary: z.array(text(80)).max(12),
  /** Moments that make the audience look for a solution right now (v2). */
  triggers: z.array(text(200)).max(6).optional(),
  /** What they already tried and why it did not work for them (v2). */
  failedAttempts: z.array(text(200)).max(6).optional(),
});
export type AudienceMap = z.infer<typeof AudienceMapSchema>;

/** What the Researcher must deliver from prompt v2 on (stored maps from v1 stay valid). */
export const AudienceMapOutputSchema = AudienceMapSchema.extend({
  triggers: z.array(text(200)).min(2).max(6),
  failedAttempts: z.array(text(200)).min(2).max(6),
});

export const OfferSkeletonSchema = z.object({
  productName: text(100),
  promise: text(280),
  format: z.enum(PRODUCT_FORMATS),
  formatRationale: text(400),
  suggestedPrice: z.object({
    amountCents: z.number().int().min(0).max(10_000_000),
    currency: z.enum(CURRENCIES),
    rationale: text(400),
  }),
  modules: z
    .array(
      z.object({
        title: text(120),
        description: text(400),
        lessons: z.array(text(160)).min(1).max(12),
      }),
    )
    .min(3)
    .max(12),
  bonuses: z.array(z.object({ title: text(120), description: text(300) })).max(5),
  guarantee: text(300),
  differentiators: z.array(text(200)).min(1).max(6),
  /** The single central idea the whole offer is built around (v2). */
  bigIdea: z.string().trim().max(300).optional(),
  /** Concrete before/after of the buyer's situation, without promising results (v2). */
  transformation: z.object({ before: text(300), after: text(300) }).optional(),
});
export type OfferSkeleton = z.infer<typeof OfferSkeletonSchema>;

export const OfferSkeletonOutputSchema = OfferSkeletonSchema.extend({
  bigIdea: text(300),
  transformation: z.object({ before: text(300), after: text(300) }),
});

export const CopySchema = z.object({
  headline: text(160),
  subheadline: text(300),
  salesPage: z.object({
    hook: text(600),
    problem: text(1200),
    solution: text(1200),
    benefits: z.array(text(240)).min(3).max(10),
    forWho: z.array(text(200)).min(2).max(8),
    notForWho: z.array(text(200)).min(1).max(6),
    faq: z.array(z.object({ question: text(200), answer: text(600) })).min(3).max(10),
    guaranteeText: text(600),
    cta: text(60),
    /** One line under the buy buttons that removes friction (v2). */
    ctaMicrocopy: z.string().trim().max(160).optional(),
    /** Short label above the headline (v2). */
    eyebrow: z.string().trim().max(80).optional(),
    /** 2–4 very short scannable highlights for the top of the page (v2). */
    highlights: z.array(text(90)).max(4).optional(),
    /** How buying and using the product works, step by step (v2). */
    howItWorks: z.array(z.object({ title: text(80), description: text(240) })).max(5).optional(),
    /** Who created it and why, using only facts from the briefing (v2). */
    authorStory: z.string().trim().max(900).optional(),
    /** Routine without vs with the product: situations, not promised results (v2). */
    beforeAfter: z.array(z.object({ without: text(160), with: text(160) })).max(6).optional(),
    /** Headline of the final call to action (v2). */
    closingHeadline: z.string().trim().max(160).optional(),
  }),
  emails: z.array(z.object({ subject: text(120), body: text(2500) })).min(3).max(5),
  ads: z.array(z.object({ primaryText: text(600), headline: text(80), description: text(120) })).min(2).max(5),
});
export type Copy = z.infer<typeof CopySchema>;

export const CopyOutputSchema = CopySchema.extend({
  salesPage: CopySchema.shape.salesPage.extend({
    ctaMicrocopy: text(160),
    eyebrow: text(80),
    highlights: z.array(text(90)).min(2).max(4),
    howItWorks: z.array(z.object({ title: text(80), description: text(240) })).min(3).max(5),
    authorStory: text(900),
    beforeAfter: z.array(z.object({ without: text(160), with: text(160) })).min(3).max(6),
    closingHeadline: text(160),
  }),
});

// --- Page (Designer) --------------------------------------------------------

export const ACCENTS = [
  "amber",
  "emerald",
  "sky",
  "violet",
  "rose",
  "slate",
  "teal",
  "orange",
  "indigo",
  "navy",
  "forest",
  "burgundy",
  "gold",
  "coral",
  "plum",
  "petrol",
  "mocha",
  "magenta",
  "black",
] as const;
/**
 * Page templates. Each one changes structure as well as colour:
 * clean = light and airy, bold = strong colour blocks, elegant = refined, dark = premium dark,
 * vibrant = centred hero on a two-colour gradient, minimal = black and white with lots of space,
 * luxury = dark, serif, fine lines, magazine = editorial and centred, playful = pastel "sticker" cards.
 */
export const PAGE_STYLES = ["clean", "bold", "elegant", "dark", "vibrant", "minimal", "luxury", "magazine", "playful"] as const;
/** Heading typefaces. */
export const PAGE_FONTS = ["modern", "editorial", "friendly", "elegant", "classic", "impact", "tech", "clean", "geometric"] as const;

/** Public URL of an image stored by the app: <supabase>/storage/v1/object/public/page-assets/<user>/<id>.webp */
export const PAGE_ASSET_URL =
  /^https:\/\/[a-z0-9.-]+(?::\d+)?\/storage\/v1\/object\/public\/page-assets\/[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/;

const listItem = z.object({ title: text(120), description: text(400) });

export const PageBlockSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("hero"),
    headline: text(160),
    subheadline: text(300),
    ctaLabel: text(60),
    eyebrow: z.string().trim().max(80).optional(),
    highlights: z.array(text(90)).max(4).optional(),
    /** Small reassurance line under the button, e.g. "Acesso imediato · 7 dias de garantia". */
    trustLine: z.string().trim().max(160).optional(),
    /** Alternative headline for an A/B test: half of the visitors see it. */
    headlineB: z.string().trim().max(160).optional(),
    /** Draws a product mockup (book cover, spreadsheet on a laptop, course on a phone) next to the headline. */
    mockup: z
      .object({ title: text(100), subtitle: z.string().trim().max(120).optional(), format: z.enum(PRODUCT_FORMATS) })
      .optional(),
  }),
  z.object({ type: z.literal("problem"), title: text(120), text: text(1500) }),
  z.object({ type: z.literal("solution"), title: text(120), text: text(1500) }),
  z.object({ type: z.literal("benefits"), title: text(120), items: z.array(text(240)).min(1).max(12) }),
  z.object({ type: z.literal("modules"), title: text(120), items: z.array(listItem).min(1).max(12) }),
  z.object({
    type: z.literal("audience"),
    title: text(120),
    forWho: z.array(text(200)).min(1).max(8),
    notForWho: z.array(text(200)).max(6),
  }),
  z.object({ type: z.literal("bonuses"), title: text(120), items: z.array(listItem).min(1).max(5) }),
  z.object({
    type: z.literal("price"),
    title: text(120),
    priceLabel: text(60),
    ctaLabel: text(60),
    note: z.string().trim().max(300),
    /** What the buyer gets, listed inside the price card. */
    includes: z.array(text(160)).max(12).optional(),
    badge: z.string().trim().max(40).optional(),
  }),
  z.object({
    type: z.literal("guarantee"),
    title: text(120),
    text: text(800),
    days: z.number().int().min(1).max(90).optional(),
  }),
  z.object({ type: z.literal("steps"), title: text(120), items: z.array(listItem).min(2).max(6) }),
  z.object({
    type: z.literal("comparison"),
    title: text(120),
    withoutLabel: text(60),
    withLabel: text(60),
    rows: z.array(z.object({ without: text(160), with: text(160) })).min(2).max(8),
  }),
  z.object({
    type: z.literal("author"),
    title: text(120),
    name: z.string().trim().max(80),
    text: text(1200),
    /** Uploaded through the app only (re-encoded WebP in the page-assets bucket). */
    photoUrl: z.string().regex(PAGE_ASSET_URL).optional(),
  }),
  z.object({ type: z.literal("highlight"), text: text(280) }),
  z.object({
    type: z.literal("faq"),
    title: text(120),
    items: z.array(z.object({ question: text(200), answer: text(600) })).min(1).max(12),
  }),
  z.object({
    type: z.literal("cta"),
    headline: text(160),
    ctaLabel: text(60),
    subheadline: z.string().trim().max(240).optional(),
  }),
  z.object({ type: z.literal("text"), title: text(120), text: text(2000) }),
]);
export type PageBlock = z.infer<typeof PageBlockSchema>;
export type PageBlockType = PageBlock["type"];

/** Checkout links must be https. Empty string means "not configured yet". */
export const CheckoutUrlSchema = z
  .string()
  .trim()
  .max(500)
  .refine((v) => v === "" || /^https:\/\/[^\s<>"']+$/i.test(v), "must be an https:// link");

export const PageDocumentSchema = z.object({
  theme: z.object({ accent: z.enum(ACCENTS), style: z.enum(PAGE_STYLES), font: z.enum(PAGE_FONTS).optional() }),
  checkoutUrl: CheckoutUrlSchema,
  blocks: z.array(PageBlockSchema).min(1).max(30),
});
export type PageDocument = z.infer<typeof PageDocumentSchema>;

// --- Sentinel ---------------------------------------------------------------

export const ISSUE_CATEGORIES = [
  "income_claim",
  "guaranteed_result",
  "health_claim",
  "prohibited_topic",
  "price_mismatch",
  "language",
  "copied_text",
  "consistency",
  "quality",
  "other",
] as const;
export type IssueCategory = (typeof ISSUE_CATEGORIES)[number];

export const SentinelIssueSchema = z.object({
  agent: z.enum(["researcher", "strategist", "copywriter", "designer"]),
  severity: z.enum(["blocker", "warning"]),
  category: z.enum(ISSUE_CATEGORIES),
  location: z.string().trim().max(200),
  problem: text(400),
  suggestion: z.string().trim().max(400),
});
export type SentinelIssue = z.infer<typeof SentinelIssueSchema>;

export const SentinelReportSchema = z.object({
  approved: z.boolean(),
  summary: text(600),
  issues: z.array(SentinelIssueSchema).max(30),
});
export type SentinelReport = z.infer<typeof SentinelReportSchema>;

/** Everything the pipeline produces, by agent. */
// --- Product (Producer) -------------------------------------------------------

/** A table the buyer can use as a spreadsheet tab (exported as CSV). */
export const ProductTableSchema = z.object({
  title: text(120),
  columns: z.array(text(60)).min(1).max(8),
  rows: z.array(z.array(z.string().trim().max(200)).max(8)).max(40),
});
export type ProductTable = z.infer<typeof ProductTableSchema>;

export const ProductChapterSchema = z.object({
  title: text(140),
  summary: text(400),
  sections: z.array(z.object({ heading: text(140), body: text(4000) })).min(2).max(8),
  actionSteps: z.array(text(240)).min(1).max(8),
  tip: z.string().trim().max(400).optional(),
  table: ProductTableSchema.optional(),
});
export type ProductChapter = z.infer<typeof ProductChapterSchema>;

/** Opening and closing of the material, written before the chapters. */
export const ProductFrameSchema = z.object({
  title: text(120),
  subtitle: text(200),
  welcome: text(2500),
  howToUse: z.array(text(240)).min(2).max(6),
  conclusion: text(2500),
  nextSteps: z.array(text(240)).min(2).max(6),
});
export type ProductFrame = z.infer<typeof ProductFrameSchema>;

export const ProductSafetyNoteSchema = z.object({
  severity: z.enum(["blocker", "warning"]),
  location: z.string().max(200),
  problem: z.string().max(400),
  suggestion: z.string().max(400),
});

/** The full product as stored: frame + chapters, plus the deterministic safety review. */
export const ProductContentSchema = ProductFrameSchema.extend({
  chapters: z.array(ProductChapterSchema).max(12),
  /** How many chapters the outline has (the producer fills them one by one). */
  totalChapters: z.number().int().min(1).max(12),
  safety: z.array(ProductSafetyNoteSchema).max(60).default([]),
});
export type ProductContent = z.infer<typeof ProductContentSchema>;

// --- Promotion kit (Promoter) ---------------------------------------------------

export const CONTENT_FORMATS = ["reels", "carousel", "post", "story", "live"] as const;

/** First call: positioning, content pillars and a 30-day calendar. */
export const PromotionPlanSchema = z.object({
  strategy: text(800),
  bio: text(150),
  pillars: z.array(z.object({ name: text(60), description: text(240) })).min(3).max(5),
  calendar: z
    .array(
      z.object({
        day: z.number().int().min(1).max(30),
        format: z.enum(CONTENT_FORMATS),
        pillar: text(60),
        hook: text(160),
        body: text(700),
        cta: text(160),
      }),
    )
    .min(10)
    .max(30),
});
export type PromotionPlan = z.infer<typeof PromotionPlanSchema>;

/** Second call: ready-made carousels, objection replies and direct-message scripts. */
export const PromotionAssetsSchema = z.object({
  carousels: z
    .array(
      z.object({
        title: text(100),
        caption: text(1500),
        slides: z.array(z.object({ heading: text(90), body: z.string().trim().max(240) })).min(4).max(8),
      }),
    )
    .min(1)
    .max(3),
  objectionReplies: z.array(z.object({ objection: text(200), reply: text(700) })).min(4).max(10),
  dmScripts: z.array(z.object({ situation: text(160), message: text(700) })).min(3).max(6),
});
export type PromotionAssets = z.infer<typeof PromotionAssetsSchema>;

export const PromotionKitSchema = PromotionPlanSchema.extend({
  ...PromotionAssetsSchema.shape,
  safety: z.array(ProductSafetyNoteSchema).max(60).default([]),
});
export type PromotionKit = z.infer<typeof PromotionKitSchema>;

export type Deliverables = {
  manager: ManagerOutput;
  researcher: AudienceMap;
  strategist: OfferSkeleton;
  copywriter: Copy;
  designer: PageDocument;
  sentinel: SentinelReport;
  producer: ProductContent;
  promoter: PromotionKit;
};

export const DELIVERABLE_SCHEMAS = {
  manager: ManagerOutputSchema,
  researcher: AudienceMapSchema,
  strategist: OfferSkeletonSchema,
  copywriter: CopySchema,
  designer: PageDocumentSchema,
  sentinel: SentinelReportSchema,
  producer: ProductContentSchema,
  promoter: PromotionKitSchema,
} as const;
