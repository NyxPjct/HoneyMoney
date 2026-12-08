import type { PageDocument } from "@honeymoney/agents";
import { ACCENT_COLORS, DEFAULT_FONT, shiftHue } from "@honeymoney/ui/page";

type Theme = PageDocument["theme"];

export type CreativePalette = { background: string; ink: string; muted: string; accent: string; onAccent: string; heading: "sans" | "serif" | "impact" };

/** Satori (next/og) has no CSS variables: resolve the page theme into plain colours. */
export function creativePalette(theme: Theme): CreativePalette {
  const a = ACCENT_COLORS[theme.accent] ?? ACCENT_COLORS.amber;
  const font = theme.font ?? DEFAULT_FONT[theme.style];
  const heading = font === "impact" ? "impact" : ["editorial", "elegant", "classic"].includes(font) ? "serif" : "sans";
  switch (theme.style) {
    case "dark":
    case "luxury":
      return {
        background: `linear-gradient(160deg, #1d1b18 0%, #0f0e0c 100%)`,
        ink: "#f5f1ea",
        muted: "#b8afa3",
        accent: a.dark,
        onAccent: "#111111",
        heading,
      };
    case "minimal":
      return { background: "#ffffff", ink: "#0a0a0a", muted: "#525252", accent: a.accent, onAccent: a.on, heading };
    case "magazine":
    case "elegant":
      return { background: "#fbf9f6", ink: "#1d1b18", muted: "#5b554c", accent: a.accent, onAccent: a.on, heading };
    case "vibrant":
      return {
        background: `linear-gradient(135deg, ${a.accent} 0%, ${shiftHue(a.accent, 42, -0.04)} 100%)`,
        ink: a.on,
        muted: a.on,
        accent: "#ffffff",
        onAccent: a.strong,
        heading,
      };
    default:
      return {
        background: `linear-gradient(160deg, ${a.accent} 0%, ${a.strong} 100%)`,
        ink: a.on,
        muted: a.on,
        accent: a.on === "#ffffff" ? "#ffffff" : a.strong,
        onAccent: a.on === "#ffffff" ? a.strong : "#ffffff",
        heading,
      };
  }
}

const FAMILY: Record<CreativePalette["heading"], string> = { sans: "Figtree", serif: "DM Serif Display", impact: "Anton" };

/** One carousel slide, 1080×1350 (Instagram portrait). */
export function Slide({
  p,
  heading,
  body,
  index,
  total,
  brand,
}: {
  p: CreativePalette;
  heading: string;
  body?: string;
  index: number;
  total: number;
  brand: string;
}) {
  const first = index === 0;
  const last = index === total - 1;
  const size = heading.length > 70 ? 74 : heading.length > 40 ? 88 : 104;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 90, background: p.background, color: p.ink, fontFamily: "Figtree" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 30, fontWeight: 500, opacity: 0.85 }}>
        <span>{brand}</span>
        <span>
          {index + 1}/{total}
        </span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 36 }}>
        <div style={{ width: 90, height: 10, borderRadius: 5, background: p.accent }} />
        <div style={{ fontFamily: FAMILY[p.heading], fontWeight: p.heading === "sans" ? 800 : 400, fontSize: size, lineHeight: 1.05, letterSpacing: p.heading === "sans" ? -2 : 0 }}>
          {heading}
        </div>
        {body ? <div style={{ fontSize: 42, lineHeight: 1.35, color: p.muted, opacity: 0.92 }}>{body}</div> : null}
      </div>
      <div style={{ display: "flex", justifyContent: last ? "center" : "flex-end", fontSize: 32, fontWeight: 800 }}>
        {last ? (
          <span style={{ background: p.accent, color: p.onAccent, padding: "22px 46px", borderRadius: 999 }}>Link na bio</span>
        ) : (
          <span style={{ opacity: 0.85 }}>{first ? "Arraste para o lado →" : "→"}</span>
        )}
      </div>
    </div>
  );
}

/** Square ad / feed post, 1080×1080. */
export function AdSquare({ p, headline, cta, brand }: { p: CreativePalette; headline: string; cta: string; brand: string }) {
  const size = headline.length > 80 ? 70 : headline.length > 50 ? 82 : 96;
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 90, background: p.background, color: p.ink, fontFamily: "Figtree" }}>
      <div style={{ display: "flex", fontSize: 32, fontWeight: 800, opacity: 0.9 }}>{brand}</div>
      <div style={{ fontFamily: FAMILY[p.heading], fontWeight: p.heading === "sans" ? 800 : 400, fontSize: size, lineHeight: 1.05, letterSpacing: p.heading === "sans" ? -2 : 0 }}>
        {headline}
      </div>
      <div style={{ display: "flex" }}>
        <span style={{ background: p.accent, color: p.onAccent, padding: "24px 50px", borderRadius: 999, fontSize: 36, fontWeight: 800 }}>{cta}</span>
      </div>
    </div>
  );
}
