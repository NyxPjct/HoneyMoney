import { createSupabaseAnonClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

/**
 * Daily ping (Vercel Cron, see vercel.json) so a free Supabase project is never paused for
 * inactivity. It runs one harmless public query. With CRON_SECRET set, only Vercel Cron can call it.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  const { error } = await createSupabaseAnonClient().rpc("get_published_page", { p_slug: "keepalive-check" });
  return Response.json({ ok: !error }, { status: error ? 503 : 200, headers: { "Cache-Control": "no-store" } });
}
