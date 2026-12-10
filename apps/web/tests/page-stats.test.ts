import { beforeEach, describe, expect, it, vi } from "vitest";

const events: unknown[] = [];
let published: unknown = null;
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseAnonClient: () => ({ rpc: async () => ({ data: published ? [{ blocks: published }] : [] }) }),
  createSupabaseAdminClient: () => ({ rpc: async (_fn: string, args: unknown) => (events.push(args), { error: null }) }),
}));

const { GET } = await import("@/app/go/[slug]/route");
const { isBot, pickVariant, goHref } = await import("@/lib/page-stats");

const doc = (checkoutUrl: string) => ({
  theme: { accent: "amber", style: "clean" },
  checkoutUrl,
  blocks: [{ type: "hero", headline: "H", subheadline: "S", ctaLabel: "Quero" }],
});
const go = (slug: string, q = "", ua = "Mozilla/5.0 (iPhone)") =>
  GET(new Request(`https://app.example.com/go/${slug}${q}`, { headers: { "user-agent": ua } }), { params: Promise.resolve({ slug }) });

beforeEach(() => {
  events.length = 0;
  published = null;
});

describe("counting redirect (/go)", () => {
  it("redirects only to the https checkout of the published snapshot and counts the click", async () => {
    published = doc("https://pay.example.com/abc");
    const res = await go("minha-pagina", "?v=b");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://pay.example.com/abc");
    expect(res.headers.get("referrer-policy")).toBe("no-referrer");
    expect(events).toEqual([{ p_slug: "minha-pagina", p_variant: "b", p_kind: "click" }]);
  });

  it("never redirects anywhere else", async () => {
    published = doc("javascript:alert(1)");
    const res = await go("minha-pagina");
    expect(res.headers.get("location")).not.toContain("javascript");
    expect(events).toEqual([]);
    expect((await go("../../evil")).status).toBe(404);
  });

  it("does not count bots and link previews", async () => {
    published = doc("https://pay.example.com/abc");
    await go("minha-pagina", "", "WhatsApp/2.23");
    expect(events).toEqual([]);
    expect(isBot(null)).toBe(true);
    expect(isBot("Mozilla/5.0 (Windows NT 10.0) Chrome/130")).toBe(false);
  });

  it("splits visitors only when there is an alternative headline", () => {
    expect(pickVariant(false, () => 0.1)).toBe("a");
    expect(pickVariant(true, () => 0.1)).toBe("b");
    expect(pickVariant(true, () => 0.9)).toBe("a");
    expect(goHref("x", "b")).toMatch(/\/go\/x\?v=b$/);
  });
});
