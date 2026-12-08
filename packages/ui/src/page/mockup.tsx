import type { ProductFormat } from "@honeymoney/agents";

/** Splits a title into at most `maxLines` lines of about `width` characters. */
export function wrapTitle(title: string, width: number, maxLines: number): string[] {
  const words = title.trim().split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > width && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    kept[maxLines - 1] = `${kept[maxLines - 1]!.replace(/[.,;:!?]?$/, "")}…`;
    return kept;
  }
  return lines;
}

type MockupProps = { title: string; subtitle?: string; format: ProductFormat; className?: string };

/**
 * Product mockup drawn in SVG (no images, nothing to upload). Colours and the heading typeface come
 * from the page tokens (--hm-*), so it follows the chosen template.
 */
export function ProductMockup({ title, subtitle, format, className }: MockupProps) {
  const label = `${title}${subtitle ? `: ${subtitle}` : ""}`;
  if (format === "spreadsheet" || format === "template") return <SheetMockup title={title} className={className} label={label} />;
  if (format === "course" || format === "mentoring") {
    return <PhoneMockup title={title} subtitle={subtitle} mentoring={format === "mentoring"} className={className} label={label} />;
  }
  return <BookMockup title={title} subtitle={subtitle} className={className} label={label} />;
}

const display = { fontFamily: "var(--hm-display)", fontWeight: "var(--hm-display-weight)" };

function BookMockup({ title, subtitle, className, label }: { title: string; subtitle?: string; className?: string; label: string }) {
  const lines = wrapTitle(title, 11, 4);
  // The text area is ~145 px wide; bold display faces average ~0.62 em per character.
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const size = Math.min(lines.length > 3 ? 22 : 30, Math.floor(145 / (longest * 0.62)));
  const sub = subtitle ? wrapTitle(subtitle, 24, 3) : [];
  return (
    <svg viewBox="0 0 320 380" className={className} role="img" aria-label={label}>
      <defs>
        <linearGradient id="hm-cover" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--hm-accent)" />
          <stop offset="1" stopColor="var(--hm-accent-strong)" />
        </linearGradient>
        <linearGradient id="hm-shine" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="160" cy="358" rx="122" ry="12" fill="#000" opacity="0.14" />
      {/* pages */}
      <path d="M246 34 L262 44 L262 352 L246 346Z" fill="#e7e2d9" />
      <path d="M249 40 L258 46 M249 100 L258 106 M249 160 L258 166 M249 220 L258 226 M249 280 L258 286" stroke="#cfc8bc" strokeWidth="1" />
      <path d="M62 346 L246 346 L262 352 L78 352Z" fill="#d9d2c6" />
      {/* cover */}
      <rect x="58" y="28" width="190" height="320" rx="6" fill="url(#hm-cover)" />
      <rect x="58" y="28" width="14" height="320" fill="#000" opacity="0.18" />
      <circle cx="226" cy="300" r="70" fill="#fff" opacity="0.08" />
      <circle cx="96" cy="70" r="40" fill="#fff" opacity="0.07" />
      <rect x="88" y="62" width="34" height="4" rx="2" fill="var(--hm-on-accent)" opacity="0.7" />
      <g fill="var(--hm-on-accent)" style={display}>
        {lines.map((l, i) => (
          <text key={i} x="88" y={110 + i * (size + 6)} fontSize={size}>
            {l}
          </text>
        ))}
      </g>
      <g fill="var(--hm-on-accent)" opacity="0.85" style={{ fontFamily: "var(--hm-body)" }}>
        {sub.map((l, i) => (
          <text key={i} x="88" y={130 + lines.length * (size + 6) + i * 16} fontSize="12">
            {l}
          </text>
        ))}
      </g>
      <rect x="58" y="28" width="190" height="320" rx="6" fill="url(#hm-shine)" />
    </svg>
  );
}

function SheetMockup({ title, className, label }: { title: string; className?: string; label: string }) {
  const lines = wrapTitle(title, 30, 1);
  const rows = [0, 1, 2, 3, 4, 5];
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={label}>
      <ellipse cx="200" cy="286" rx="170" ry="9" fill="#000" opacity="0.12" />
      {/* laptop */}
      <rect x="52" y="20" width="296" height="200" rx="12" fill="#1f2328" />
      <rect x="62" y="30" width="276" height="180" rx="4" fill="#ffffff" />
      <path d="M20 232 L380 232 L360 270 L40 270Z" fill="#d4d4d8" />
      <rect x="170" y="236" width="60" height="6" rx="3" fill="#a1a1aa" />
      {/* sheet */}
      <rect x="62" y="30" width="276" height="26" fill="var(--hm-accent)" />
      <text x="74" y="48" fontSize="12" fill="var(--hm-on-accent)" style={display}>
        {lines[0]}
      </text>
      {rows.map((r) => (
        <g key={r}>
          <rect x="70" y={66 + r * 23} width="260" height="19" rx="3" fill={r % 2 ? "#f4f4f5" : "#fafafa"} />
          <rect x="76" y={71 + r * 23} width="10" height="10" rx="2" fill={r < 4 ? "var(--hm-accent)" : "#e4e4e7"} />
          {r < 4 && <path d={`M78 ${76 + r * 23} l2.5 2.5 l4 -5`} stroke="var(--hm-on-accent)" strokeWidth="1.6" fill="none" />}
          <rect x="94" y={74 + r * 23} width={90 - (r % 3) * 18} height="4" rx="2" fill="#a1a1aa" />
          <rect x="210" y={74 + r * 23} width="36" height="4" rx="2" fill="#d4d4d8" />
          <rect x="262" y={73 + r * 23} width={30 + ((r * 13) % 28)} height="6" rx="3" fill="var(--hm-accent)" opacity="0.55" />
        </g>
      ))}
    </svg>
  );
}

function PhoneMockup({
  title,
  subtitle,
  mentoring,
  className,
  label,
}: {
  title: string;
  subtitle?: string;
  mentoring: boolean;
  className?: string;
  label: string;
}) {
  const lines = wrapTitle(title, 15, 3);
  return (
    <svg viewBox="0 0 260 400" className={className} role="img" aria-label={label}>
      <ellipse cx="130" cy="388" rx="92" ry="9" fill="#000" opacity="0.13" />
      <rect x="48" y="8" width="164" height="370" rx="28" fill="#1f2328" />
      <rect x="56" y="16" width="148" height="354" rx="21" fill="#ffffff" />
      <rect x="104" y="22" width="52" height="8" rx="4" fill="#1f2328" />
      {/* video area */}
      <rect x="64" y="42" width="132" height="96" rx="10" fill="var(--hm-accent)" />
      {mentoring ? (
        <g fill="var(--hm-on-accent)">
          <circle cx="104" cy="84" r="16" opacity="0.9" />
          <circle cx="156" cy="84" r="16" opacity="0.6" />
          <rect x="86" y="104" width="36" height="20" rx="10" opacity="0.9" />
          <rect x="138" y="104" width="36" height="20" rx="10" opacity="0.6" />
        </g>
      ) : (
        <g>
          <circle cx="130" cy="90" r="20" fill="var(--hm-on-accent)" opacity="0.95" />
          <path d="M124 80 L140 90 L124 100Z" fill="var(--hm-accent)" />
        </g>
      )}
      <g fill="var(--hm-ink, #1c1a18)" style={display}>
        {lines.map((l, i) => (
          <text key={i} x="66" y={162 + i * 18} fontSize="15">
            {l}
          </text>
        ))}
      </g>
      {subtitle && (
        <text x="66" y={172 + lines.length * 18} fontSize="9" fill="#71717a" style={{ fontFamily: "var(--hm-body)" }}>
          {wrapTitle(subtitle, 28, 1)[0]}
        </text>
      )}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <rect x="64" y={226 + i * 34} width="132" height="26" rx="7" fill="#f4f4f5" />
          <circle cx="78" cy={239 + i * 34} r="6" fill={i < 2 ? "var(--hm-accent)" : "#d4d4d8"} />
          <rect x="90" y={236 + i * 34} width={80 - i * 8} height="5" rx="2.5" fill="#a1a1aa" />
        </g>
      ))}
      <rect x="64" y="358" width="132" height="4" rx="2" fill="#e4e4e7" />
      <rect x="64" y="358" width="70" height="4" rx="2" fill="var(--hm-accent)" />
    </svg>
  );
}
