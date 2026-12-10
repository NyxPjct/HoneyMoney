"use client";

import type { PageDocument } from "@honeymoney/agents";
import { Alert, Button, Card, FieldHint } from "@honeymoney/ui";
import { ImagePlus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";

/** The creator's photo on the "Quem criou" block. */
export function PhotoCard({ doc, onChange }: { doc: PageDocument; onChange: (doc: PageDocument) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const index = doc.blocks.findIndex((b) => b.type === "author");
  const author = index >= 0 ? doc.blocks[index] : undefined;
  if (!author || author.type !== "author") return null;

  const setPhoto = (photoUrl: string | undefined) =>
    onChange({ ...doc, blocks: doc.blocks.map((b, i) => (i === index && b.type === "author" ? { ...b, photoUrl } : b)) });

  return (
    <Card className="space-y-3 p-5">
      <h2 className="font-semibold">Sua foto</h2>
      <div className="flex items-center gap-4">
        {author.photoUrl ? (
          <img src={author.photoUrl} alt="Sua foto atual" className="h-16 w-16 rounded-full object-cover" />
        ) : (
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-stone-100 text-stone-400 dark:bg-stone-800">
            <ImagePlus className="h-6 w-6" aria-hidden />
          </span>
        )}
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" disabled={busy} onClick={() => input.current?.click()}>
            {busy ? "Enviando…" : author.photoUrl ? "Trocar foto" : "Enviar foto"}
          </Button>
          {author.photoUrl && (
            <Button size="sm" variant="ghost" onClick={() => setPhoto(undefined)}>
              <Trash2 aria-hidden /> Remover
            </Button>
          )}
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file) return;
          setBusy(true);
          setError(null);
          try {
            const body = new FormData();
            body.append("file", file);
            const res = await fetch("/api/uploads", { method: "POST", body });
            const data = (await res.json()) as { url?: string; error?: string };
            if (!res.ok || !data.url) throw new Error(data.error ?? "Não foi possível enviar a imagem.");
            setPhoto(data.url);
          } catch (err) {
            setError((err as Error).message);
          } finally {
            setBusy(false);
          }
        }}
      />
      {error && <Alert tone="error">{error}</Alert>}
      <FieldHint>JPG, PNG ou WebP até 4 MB. Cortamos em quadrado e removemos dados escondidos da foto (como localização).</FieldHint>
    </Card>
  );
}
