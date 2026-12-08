import { describe, expect, it, vi } from "vitest";

let user: { id: string } | null = null;
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user } }) },
    // RLS: someone else's project is simply not found.
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }),
  }),
}));

const { GET } = await import("@/app/api/creatives/[id]/route");
const { creativePalette } = await import("@/app/api/creatives/render");
const ID = "22222222-2222-4222-8222-222222222222";
const call = (id: string, q: string) => GET(new Request(`https://x/api/creatives/${id}?${q}`), { params: Promise.resolve({ id }) });

describe("creatives (carousel and ad images)", () => {
  it("validates input before touching the database", async () => {
    expect((await call("not-a-uuid", "kind=ad")).status).toBe(404);
    expect((await call(ID, "kind=slide&c=9&s=0")).status).toBe(400);
    expect((await call(ID, "kind=other")).status).toBe(400);
  });

  it("only serves signed-in owners", async () => {
    user = null;
    expect((await call(ID, "kind=ad")).status).toBe(401);
    user = { id: "u1" };
    expect((await call(ID, "kind=ad")).status).toBe(404);
  });

  it("resolves the page theme into plain colours and the right heading face", () => {
    expect(creativePalette({ accent: "gold", style: "luxury" })).toMatchObject({ heading: "serif", ink: "#f5f1ea" });
    expect(creativePalette({ accent: "orange", style: "bold", font: "impact" }).heading).toBe("impact");
    expect(creativePalette({ accent: "magenta", style: "vibrant" }).background).toMatch(/^linear-gradient\(135deg, #db2777/);
  });
});
