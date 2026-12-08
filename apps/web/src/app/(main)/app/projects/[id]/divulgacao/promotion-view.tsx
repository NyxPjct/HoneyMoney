import type { PromotionKit } from "@honeymoney/agents";
import { Badge, Card } from "@honeymoney/ui";
import { ArrowLeft, Download } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CopyButton } from "./copy-button";


const FORMAT_LABELS: Record<PromotionKit["calendar"][number]["format"], string> = {
  reels: "Reels / TikTok",
  carousel: "Carrossel",
  post: "Post",
  story: "Stories",
  live: "Live",
};

const PHASES = [
  { title: "Semana 1–2: criar confiança", from: 1, to: 10 },
  { title: "Semana 2–3: mostrar o método", from: 11, to: 20 },
  { title: "Semana 3–4: abrir as vendas", from: 21, to: 30 },
];

function Section({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="text-xl font-bold tracking-tight">{title}</h2>
        {intro && <p className="text-sm text-stone-600 dark:text-stone-400">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

/** The Promoter's kit. Carousel and ad images are rendered by /api/creatives in the page theme. */
export function PromotionKitView({ id, kit }: { id: string; kit: PromotionKit }) {
  return (
    <div className="space-y-10">
      <div>
        <Link href={`/app/projects/${id}`} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Escritório
        </Link>
        <h1 className="mt-1 text-2xl font-bold tracking-tight">Kit de divulgação</h1>
        <p className="mt-2 max-w-3xl text-stone-700 dark:text-stone-300">{kit.strategy}</p>
      </div>

      {kit.safety.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <p className="font-medium">Revise antes de postar:</p>
          <ul className="mt-1 list-disc pl-5">
            {kit.safety.slice(0, 8).map((n, i) => (
              <li key={i}>{n.problem}</li>
            ))}
          </ul>
        </div>
      )}

      <Section title="Imagem para post ou anúncio" intro="1080×1080, com a headline da sua página. Use no feed ou em um anúncio.">
        <figure className="w-64 space-y-1.5">
          <img src={`/api/creatives/${id}?kind=ad`} alt="Imagem quadrada com a headline" width={1080} height={1080} loading="lazy" className="aspect-square w-full rounded-xl bg-stone-100 shadow-sm" />
          <a href={`/api/creatives/${id}?kind=ad`} download="anuncio-1080.png" className="inline-flex items-center gap-1 text-xs text-stone-600 hover:underline dark:text-stone-400">
            <Download className="h-3 w-3" aria-hidden /> Baixar PNG
          </a>
        </figure>
      </Section>

      <Section title="Bio do perfil">
        <Card className="flex items-start justify-between gap-3 p-4">
          <p>{kit.bio}</p>
          <CopyButton text={kit.bio} />
        </Card>
      </Section>

      <Section title="Pilares de conteúdo" intro="Os temas que se alternam no calendário.">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {kit.pillars.map((p) => (
            <Card key={p.name} className="p-4">
              <p className="font-semibold">{p.name}</p>
              <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">{p.description}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Calendário de 30 dias" intro="Um conteúdo por dia. Copie, adapte com o seu jeito de falar e poste.">
        {PHASES.map((phase) => {
          const items = kit.calendar.filter((c) => c.day >= phase.from && c.day <= phase.to);
          if (!items.length) return null;
          return (
            <div key={phase.title} className="space-y-3">
              <h3 className="font-semibold text-stone-500">{phase.title}</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {items.map((c) => {
                  const full = `${c.hook}\n\n${c.body}\n\n${c.cta}`;
                  return (
                    <Card key={c.day} className="space-y-2 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold">Dia {c.day}</span>
                          <Badge tone="blue">{FORMAT_LABELS[c.format]}</Badge>
                          <span className="text-xs text-stone-500">{c.pillar}</span>
                        </div>
                        <CopyButton text={full} />
                      </div>
                      <p className="font-semibold">{c.hook}</p>
                      <p className="whitespace-pre-line text-sm text-stone-700 dark:text-stone-300">{c.body}</p>
                      <p className="text-sm font-medium text-amber-700 dark:text-amber-400">{c.cta}</p>
                    </Card>
                  );
                })}
              </div>
            </div>
          );
        })}
      </Section>

      <Section title="Carrosséis prontos" intro="Imagens 1080×1350 nas cores da sua página, prontas para postar. Baixe slide por slide e copie a legenda.">
        <div className="space-y-6">
          {kit.carousels.map((c, ci) => (
            <Card key={ci} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{c.title}</p>
                <CopyButton text={c.caption} label="Copiar legenda" />
              </div>
              <div className="flex snap-x gap-3 overflow-x-auto pb-2">
                {c.slides.map((_, si) => {
                  const src = `/api/creatives/${id}?kind=slide&c=${ci}&s=${si}`;
                  return (
                    <figure key={si} className="w-52 shrink-0 snap-start space-y-1.5">
                      <img src={src} alt={`Slide ${si + 1}: ${c.slides[si]!.heading}`} width={1080} height={1350} loading="lazy" className="aspect-[4/5] w-full rounded-xl bg-stone-100 object-cover shadow-sm" />
                      <a href={src} download={`carrossel-${ci + 1}-slide-${si + 1}.png`} className="inline-flex items-center gap-1 text-xs text-stone-600 hover:underline dark:text-stone-400">
                        <Download className="h-3 w-3" aria-hidden /> Baixar PNG
                      </a>
                    </figure>
                  );
                })}
              </div>
              <details className="text-sm">
                <summary className="cursor-pointer text-stone-500">Legenda</summary>
                <p className="mt-2 whitespace-pre-line">{c.caption}</p>
              </details>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Respostas para objeções" intro="Para comentários e direct. Responda com calma e sem pressionar.">
        <div className="grid gap-3 md:grid-cols-2">
          {kit.objectionReplies.map((o, i) => (
            <Card key={i} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">“{o.objection}”</p>
                <CopyButton text={o.reply} />
              </div>
              <p className="whitespace-pre-line text-sm text-stone-700 dark:text-stone-300">{o.reply}</p>
            </Card>
          ))}
        </div>
      </Section>

      <Section title="Mensagens para direct e WhatsApp">
        <div className="grid gap-3 md:grid-cols-2">
          {kit.dmScripts.map((d, i) => (
            <Card key={i} className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{d.situation}</p>
                <CopyButton text={d.message} />
              </div>
              <p className="whitespace-pre-line text-sm text-stone-700 dark:text-stone-300">{d.message}</p>
            </Card>
          ))}
        </div>
      </Section>
    </div>
  );
}
