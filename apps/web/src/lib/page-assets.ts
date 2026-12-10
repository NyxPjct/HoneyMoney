import "server-only";

export const PAGE_ASSETS_BUCKET = "page-assets";
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const MAX_ASSETS_PER_USER = 50;

/** The only images a page may show: files this user uploaded through the app. */
export function ownAssetPrefix(userId: string, env: Record<string, string | undefined> = process.env): string {
  const base = (env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/${PAGE_ASSETS_BUCKET}/${userId}/`;
}

/** JPEG, PNG or WebP by their magic bytes (the browser's MIME type is not trusted). */
export function sniffImage(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length >= 8 && [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a].every((b, i) => bytes[i] === b)) return "png";
  if (
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  ) {
    return "webp";
  }
  return null;
}
