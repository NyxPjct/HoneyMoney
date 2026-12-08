import { readFile } from "node:fs/promises";
import { join } from "node:path";

type Font = { name: string; data: Buffer; weight: 400 | 500 | 800; style: "normal" };

/** WOFF files (Satori reads WOFF/TTF, not WOFF2). Shipped with the functions via outputFileTracingIncludes. */
export const FONTS_DIR = join(process.cwd(), "src/app/api/creatives/fonts");

let cache: Promise<Font[]> | null = null;

export function loadFonts(): Promise<Font[]> {
  const file = async (name: string, family: string, weight: Font["weight"]): Promise<Font> => ({
    name: family,
    data: await readFile(join(FONTS_DIR, name)),
    weight,
    style: "normal",
  });
  cache ??= Promise.all([
    file("figtree-latin-500-normal.woff", "Figtree", 500),
    file("figtree-latin-800-normal.woff", "Figtree", 800),
    file("anton-latin-400-normal.woff", "Anton", 400),
    file("dm-serif-display-latin-400-normal.woff", "DM Serif Display", 400),
  ]);
  return cache;
}
