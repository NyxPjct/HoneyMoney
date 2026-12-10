"use client";

import type { PageDocument } from "@honeymoney/agents";
import { Card, FieldHint, Input, Label } from "@honeymoney/ui";
import { trpc } from "@/lib/trpc/client";

function rate(clicks: number, views: number): string {
  return views ? `${((clicks / views) * 100).toFixed(1).replace(".", ",")}%` : "—";
}

/** Page statistics (last 30 days) and the A/B headline. */
export function StatsCard({
  projectId,
  doc,
  published,
  onChange,
}: {
  projectId: string;
  doc: PageDocument;
  published: boolean;
  onChange: (doc: PageDocument) => void;
}) {
  const stats = trpc.pages.stats.useQuery({ projectId }, { enabled: published });
  const heroIndex = doc.blocks.findIndex((b) => b.type === "hero");
  const hero = heroIndex >= 0 ? doc.blocks[heroIndex] : undefined;
  const headlineB = hero?.type === "hero" ? (hero.headlineB ?? "") : "";
  const ab = Boolean(headlineB);

  const rows = [
    { label: ab ? "Título A" : "Página", ...(stats.data?.a ?? { views: 0, clicks: 0 }) },
    ...(ab ? [{ label: "Título B", ...(stats.data?.b ?? { views: 0, clicks: 0 }) }] : []),
  ];

  return (
    <Card className="space-y-4 p-5">
      <h2 className="font-semibold">Resultados (últimos 30 dias)</h2>
      {published ? (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-stone-500">
              <th className="pb-1 font-medium" />
              <th className="pb-1 font-medium">Visitas</th>
              <th className="pb-1 font-medium">Cliques em comprar</th>
              <th className="pb-1 font-medium">Taxa</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-stone-200 dark:border-stone-800">
                <td className="py-1.5 font-medium">{r.label}</td>
                <td>{r.views}</td>
                <td>{r.clicks}</td>
                <td>{rate(r.clicks, r.views)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="text-sm text-stone-500">Os números aparecem depois que a página for publicada.</p>
      )}
      <FieldHint>Sem cookies e sem rastrear ninguém: contamos só visitas e cliques no botão de compra.</FieldHint>

      {hero?.type === "hero" && (
        <div className="space-y-1.5 border-t border-stone-200 pt-4 dark:border-stone-800">
          <Label htmlFor="headline-b">Teste A/B: título alternativo</Label>
          <Input
            id="headline-b"
            value={headlineB}
            maxLength={160}
            placeholder="Deixe em branco para não testar"
            onChange={(e) => {
              const value = e.target.value;
              const blocks = doc.blocks.map((b, i) =>
                i === heroIndex && b.type === "hero" ? { ...b, headlineB: value.trim() ? value : undefined } : b,
              );
              onChange({ ...doc, blocks });
            }}
          />
          <FieldHint>Metade das visitas vê este título. Compare a taxa de cliques e fique com o melhor.</FieldHint>
        </div>
      )}
    </Card>
  );
}
