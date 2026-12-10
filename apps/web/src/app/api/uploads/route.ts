import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { MAX_ASSETS_PER_USER, MAX_UPLOAD_BYTES, ownAssetPrefix, PAGE_ASSETS_BUCKET, sniffImage } from "@/lib/page-assets";
import { createSupabaseAdminClient, createSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/**
 * Upload an image for a sales page (the creator's photo). The file is decoded and re-encoded as a
 * square WebP (800 px, no metadata, so no GPS/EXIF and no polyglot payloads survive) and stored with
 * the service role under the user's own folder.
 */
export async function POST(req: Request) {
  const supabase = await createSupabaseServerClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return json({ error: "Faça login para continuar." }, 401);

  // Same-origin requests only (defense in depth on top of SameSite cookies).
  const origin = req.headers.get("origin");
  if (origin && origin !== new URL(req.url).origin) return json({ error: "Origem não permitida." }, 403);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 64 * 1024) {
    return json({ error: "A imagem pode ter no máximo 4 MB." }, 413);
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "Envie uma imagem." }, 400);
  if (file.size > MAX_UPLOAD_BYTES) return json({ error: "A imagem pode ter no máximo 4 MB." }, 413);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!sniffImage(bytes)) return json({ error: "Use uma imagem JPG, PNG ou WebP." }, 415);

  const admin = createSupabaseAdminClient();
  const folder = auth.user.id;
  const { data: existing } = await admin.storage.from(PAGE_ASSETS_BUCKET).list(folder, { limit: MAX_ASSETS_PER_USER + 1 });
  if ((existing?.length ?? 0) >= MAX_ASSETS_PER_USER) {
    return json({ error: "Você chegou ao limite de imagens. Apague projetos antigos." }, 429);
  }

  let webp: Buffer;
  try {
    webp = await sharp(bytes, { limitInputPixels: 40_000_000 })
      .rotate()
      .resize(800, 800, { fit: "cover", position: "attention" })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    return json({ error: "Não foi possível ler esta imagem." }, 415);
  }

  const path = `${folder}/${randomUUID()}.webp`;
  const { error } = await admin.storage
    .from(PAGE_ASSETS_BUCKET)
    .upload(path, webp, { contentType: "image/webp", upsert: false, cacheControl: "31536000" });
  if (error) return json({ error: "Não foi possível salvar a imagem." }, 500);
  return json({ url: `${ownAssetPrefix(folder)}${path.split("/")[1]}` });
}
