import { type AgentName, PageDocumentSchema, pickLatestDeliverables } from "@honeymoney/agents";
import { ImageResponse } from "next/og";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadFonts } from "../fonts";
import { AdSquare, creativePalette, Slide } from "../render";

export const runtime = "nodejs";

const Query = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("slide"), c: z.coerce.number().int().min(0).max(2), s: z.coerce.number().int().min(0).max(7) }),
  z.object({ kind: z.literal("ad") }),
]);

/** PNG creatives (carousel slides and a square ad) from the owner's promotion kit and copy. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });
  const query = Query.safeParse(Object.fromEntries(new URL(req.url).searchParams));
  if (!query.success) return new Response("Bad request", { status: 400 });

  // The user's own client: RLS only returns the owner's project.
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return new Response("Unauthorized", { status: 401 });
  const { data: project } = await supabase.from("projects").select("id, name").eq("id", id).maybeSingle();
  if (!project) return new Response("Not found", { status: 404 });
  const [{ data: runs }, { data: page }] = await Promise.all([
    supabase.from("agent_runs").select("agent, status, output, edited_output, created_at").eq("project_id", id).limit(300),
    supabase.from("pages").select("blocks").eq("project_id", id).maybeSingle(),
  ]);
  const d = pickLatestDeliverables((runs ?? []).map((r) => ({ ...r, agent: r.agent as AgentName })));
  const doc = PageDocumentSchema.safeParse(page?.blocks);
  const palette = creativePalette(doc.success ? doc.data.theme : { accent: "amber", style: "clean" });
  const brand = d.strategist?.productName ?? project.name;
  const headers = { "Cache-Control": "private, no-store" };
  const options = { fonts: await loadFonts(), headers };

  if (query.data.kind === "ad") {
    if (!d.copywriter) return new Response("Not found", { status: 404 });
    return new ImageResponse(<AdSquare p={palette} headline={d.copywriter.headline} cta={d.copywriter.salesPage.cta} brand={brand} />, {
      width: 1080,
      height: 1080,
      ...options,
    });
  }
  const carousel = d.promoter?.carousels[query.data.c];
  const slide = carousel?.slides[query.data.s];
  if (!carousel || !slide) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    <Slide p={palette} heading={slide.heading} body={slide.body} index={query.data.s} total={carousel.slides.length} brand={brand} />,
    { width: 1080, height: 1350, ...options },
  );
}
