import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import { appUrl } from "@/lib/site";

/** Crawlers, link previews and scripts are not counted. */
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|discord|skype|curl|wget|python|headless|lighthouse|monitor/i;

export function isBot(userAgent: string | null): boolean {
  return !userAgent || BOT.test(userAgent);
}

/** Half of the visitors see the alternative headline, when there is one. No cookies: chosen per view. */
export function pickVariant(hasAlternative: boolean, random: () => number = Math.random): "a" | "b" {
  return hasAlternative && random() < 0.5 ? "b" : "a";
}

/** Absolute link of the counting redirect (works from the pages subdomain too). */
export function goHref(slug: string, variant: "a" | "b"): string {
  return `${appUrl()}/go/${slug}?v=${variant}`;
}

/** Best effort: statistics never break the page. */
export async function recordPageEvent(slug: string, variant: "a" | "b", kind: "view" | "click", userAgent: string | null) {
  if (isBot(userAgent)) return;
  try {
    await createSupabaseAdminClient().rpc("record_page_event", { p_slug: slug, p_variant: variant, p_kind: kind });
  } catch {
    // ignore
  }
}
