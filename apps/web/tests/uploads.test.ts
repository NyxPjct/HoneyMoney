import sharp from "sharp";
import { beforeEach, describe, expect, it, vi } from "vitest";

const USER = "11111111-1111-4111-8111-111111111111";
let user: { id: string } | null = { id: USER };
const uploaded: { path: string; body: Buffer; type: string }[] = [];
let existing = 0;
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({ auth: { getUser: async () => ({ data: { user } }) } }),
  createSupabaseAdminClient: () => ({
    storage: {
      from: () => ({
        list: async () => ({ data: Array.from({ length: existing }, (_, i) => ({ name: `${i}.webp` })) }),
        upload: async (path: string, body: Buffer, o: { contentType: string }) => (uploaded.push({ path, body, type: o.contentType }), { error: null }),
      }),
    },
  }),
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = "https://abc.supabase.co";
const { POST } = await import("@/app/api/uploads/route");
const { sniffImage, ownAssetPrefix } = await import("@/lib/page-assets");
const { PageDocumentSchema } = await import("@honeymoney/agents");

const send = (body: Blob, origin = "https://app.example.com") => {
  const form = new FormData();
  form.append("file", body, "foto.jpg");
  return POST(new Request("https://app.example.com/api/uploads", { method: "POST", body: form, headers: { origin } }));
};

beforeEach(() => {
  user = { id: USER };
  uploaded.length = 0;
  existing = 0;
});

describe("page image uploads", () => {
  it("re-encodes a real image as a square WebP without metadata in the user's folder", async () => {
    const jpeg = await sharp({ create: { width: 1200, height: 900, channels: 3, background: "#f59e0b" } })
      .withMetadata({ exif: { IFD0: { Copyright: "segredo" } } })
      .jpeg()
      .toBuffer();
    const res = await send(new Blob([new Uint8Array(jpeg)], { type: "image/jpeg" }));
    expect(res.status).toBe(200);
    const { url } = (await res.json()) as { url: string };
    expect(url.startsWith(ownAssetPrefix(USER))).toBe(true);
    expect(url).toMatch(/\.webp$/);
    const meta = await sharp(uploaded[0]!.body).metadata();
    expect([meta.format, meta.width, meta.height, meta.exif]).toEqual(["webp", 800, 800, undefined]);
    expect(uploaded[0]!.path.startsWith(`${USER}/`)).toBe(true);
    // The URL is accepted by the page schema.
    expect(PageDocumentSchema.shape.blocks.element.safeParse({ type: "author", title: "T", name: "", text: "x", photoUrl: url }).success).toBe(true);
  });

  it("rejects non-images, other origins, anonymous users and too many files", async () => {
    const html = new Blob(["<html><script>alert(1)</script>"], { type: "image/jpeg" });
    expect((await send(html)).status).toBe(415);
    expect((await send(html, "https://evil.example")).status).toBe(403);
    user = null;
    expect((await send(html)).status).toBe(401);
    user = { id: USER };
    existing = 50;
    const png = await sharp({ create: { width: 10, height: 10, channels: 3, background: "#000" } }).png().toBuffer();
    expect((await send(new Blob([new Uint8Array(png)]))).status).toBe(429);
    expect(uploaded).toHaveLength(0);
  });

  it("recognizes images by their bytes, not their name", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe("jpeg");
    expect(sniffImage(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});
