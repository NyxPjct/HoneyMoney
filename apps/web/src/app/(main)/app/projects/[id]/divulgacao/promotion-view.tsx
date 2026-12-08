import type { PageDocument, PromotionKit } from "@honeymoney/agents";
import { Badge, Card } from "@honeymoney/ui";
import { pageTokens } from "@honeymoney/ui/page";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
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

export function PromotionKitView({ id, kit, theme, name }: { id: string; kit: PromotionKit; theme: PageDocument["theme"]; name: string }) {
  const project = { name };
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

      <Section title="Carrosséis prontos" intro="Cada slide em 1080×1350. Copie os textos ou use como base no Canva.">
        <div className="space-y-6">
          {kit.carousels.map((c, ci) => (
            <Card key={ci} className="space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{c.title}</p>
                <CopyButton text={c.caption} label="Copiar legenda" />
              </div>
              <div className="flex snap-x gap-3 overflow-x-auto pb-2" style={pageTokens(theme) as CSSProperties}>
                {c.slides.map((s, si) => (
                  <div
                    key={si}
                    className="flex aspect-[4/5] w-52 shrink-0 snap-start flex-col justify-between rounded-xl p-4 text-[var(--hm-on-accent)] [background:var(--hm-band)]"
                  >
                    <span className="text-xs opacity-80">
                      {si + 1}/{c.slides.length}
                    </span>
                    <div>
                      <p className="font-[family-name:var(--hm-display)] text-lg leading-tight [font-weight:var(--hm-display-weight)]">
                        {s.heading}
                      </p>
                      {s.body && <p className="mt-2 text-xs opacity-90">{s.body}</p>}
                    </div>
                    <span className="text-[10px] opacity-70">{project.name}</span>
                  </div>
                ))}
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
