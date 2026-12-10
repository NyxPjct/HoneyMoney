import { PageDocumentSchema, SLUG_PATTERN } from "@honeymoney/agents";
import { safeCheckoutUrl } from "@honeymoney/ui/page";
import { recordPageEvent } from "@/lib/page-stats";
import { publishedUrl } from "@/lib/site";
import { createSupabaseAnonClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Buy buttons on published pages go through here: count the click, then redirect to the checkout
 * link of the PUBLISHED snapshot (approved by the Sentinel, https only). Nothing else can be a target.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!SLUG_PATTERN.test(slug)) return new Response("Not found", { status: 404 });
  const variant = new URL(req.url).searchParams.get("v") === "b" ? "b" : "a";
  const { data } = await createSupabaseAnonClient().rpc("get_published_page", { p_slug: slug });
  const doc = PageDocumentSchema.safeParse(data?.[0]?.blocks);
  const target = doc.success ? safeCheckoutUrl(doc.data.checkoutUrl) : null;
  if (!target) return Response.redirect(publishedUrl(slug), 302);
  await recordPageEvent(slug, variant, "click", req.headers.get("user-agent"));
  return new Response(null, {
    status: 302,
    headers: { Location: target, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer", "X-Robots-Tag": "noindex" },
  });
}
