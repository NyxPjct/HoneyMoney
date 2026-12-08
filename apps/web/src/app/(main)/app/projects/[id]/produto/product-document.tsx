import type { PageDocument, ProductContent, ProductFormat } from "@honeymoney/agents";
import { cn } from "@honeymoney/ui";
import { pageTokens, ProductMockup } from "@honeymoney/ui/page";
import { ArrowLeft, Lightbulb } from "lucide-react";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { PrintButton } from "../pdf/print-button";
import { CsvButton } from "./csv-button";

const display =
  "font-[family-name:var(--hm-display)] [font-weight:var(--hm-display-weight)] tracking-[var(--hm-display-tracking)]";

function Prose({ text, className }: { text: string; className?: string }) {
  return (
    <div className={cn("space-y-3.5", className)}>
      {text.split(/\n{2,}/).map((p, i) => (
        <p key={i} className="whitespace-pre-line text-pretty">
          {p}
        </p>
      ))}
    </div>
  );
}

function Sheet({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("pdf-sheet bg-white px-[20mm] py-[18mm] text-[#24211e]", className)}>{children}</section>;
}

export type ProductDocumentProps = {
  projectId: string;
  product: ProductContent;
  format: ProductFormat;
  author?: string;
  theme: PageDocument["theme"];
};

/** The written product as A4 pages; the browser prints it to PDF. */
export function ProductDocument({ projectId, product, format, author, theme }: ProductDocumentProps) {
  const tokens = pageTokens({ ...theme, style: theme.style === "dark" || theme.style === "luxury" ? "clean" : theme.style });
  const year = new Date().getFullYear();
  const tables = product.chapters.flatMap((c, i) => (c.table ? [{ table: c.table, chapter: i + 1 }] : []));

  return (
    <div style={tokens as CSSProperties}>
      <style>{`
        @page { size: A4; margin: 18mm 0 16mm; }
        @page :first { margin: 0; }
        @media print {
          html, body { background: #fff !important; }
          .pdf-toolbar { display: none !important; }
          .pdf-sheet { box-shadow: none !important; margin: 0 !important; padding-top: 0 !important; padding-bottom: 0 !important; }
          .pdf-break { break-before: page; }
          .pdf-cover { height: 296mm !important; padding: 20mm !important; }
          .pdf-avoid { break-inside: avoid; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        }
      `}</style>

      <div className="pdf-toolbar mb-6 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href={`/app/projects/${projectId}`} className="inline-flex items-center gap-1 text-sm text-stone-500 hover:underline">
            <ArrowLeft className="h-4 w-4" aria-hidden /> Escritório
          </Link>
          <div className="flex items-center gap-3">
            <p className="hidden text-sm text-stone-500 sm:block">Na janela de impressão, escolha “Salvar como PDF”.</p>
            <PrintButton />
          </div>
        </div>
        {tables.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-stone-500">Tabelas para planilha (abrem no Google Sheets e no Excel):</span>
            {tables.map(({ table, chapter }) => (
              <CsvButton key={chapter} table={table} name={`capitulo-${chapter}-${table.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 40)}`} />
            ))}
          </div>
        )}
        {product.safety.length > 0 && (
          <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
            <p className="font-medium">Revise antes de vender ({product.safety.length} {product.safety.length === 1 ? "trecho" : "trechos"}):</p>
            <ul className="mt-1 list-disc pl-5">
              {product.safety.slice(0, 8).map((n, i) => (
                <li key={i}>
                  {n.severity === "blocker" ? "Importante: " : ""}
                  {n.problem}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mx-auto w-full max-w-[210mm] space-y-8 font-[family-name:var(--hm-body)] text-[11pt] leading-[1.65] print:max-w-none print:space-y-0 [&>.pdf-sheet]:shadow-[0_10px_40px_-12px_rgb(0_0_0/0.25)]">
        {/* Cover */}
        <section className="pdf-sheet pdf-cover relative flex min-h-[297mm] flex-col items-center justify-between overflow-hidden p-[20mm] text-center text-[var(--hm-on-accent)] [background:var(--hm-band)]">
          <span aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-[120mm] w-[120mm] rounded-full bg-white/10" />
          <p className="relative text-sm font-semibold opacity-85">{author ? `por ${author}` : " "}</p>
          <div className="relative">
            <h1 className={`${display} text-[3.2rem] leading-[1.04]`}>{product.title}</h1>
            <p className="mx-auto mt-5 max-w-[42ch] text-lg opacity-95">{product.subtitle}</p>
          </div>
          <div className="relative w-[100mm] rounded-2xl bg-white/95 p-6" style={tokens as CSSProperties}>
            <ProductMockup title={product.title} format={format} className="w-full" />
          </div>
        </section>

        {/* Rights + how to use */}
        <Sheet className="pdf-break">
          <h2 className={`${display} text-[1.9rem]`}>Antes de começar</h2>
          <ul className="mt-6 space-y-3">
            {product.howToUse.map((h, i) => (
              <li key={i} className="pdf-avoid flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--hm-accent)] text-xs font-bold text-[var(--hm-on-accent)]">
                  {i + 1}
                </span>
                <span>{h}</span>
              </li>
            ))}
          </ul>
          <div className="mt-[40mm] space-y-2 border-t border-[#e7e3dd] pt-5 text-[9pt] text-[#6b655e]">
            <p>
              © {year} {author ?? "Autor(a)"}. Todos os direitos reservados. Este material é de uso pessoal de quem o adquiriu;
              não pode ser revendido, copiado ou distribuído sem autorização.
            </p>
            <p>
              As orientações deste material são informativas e não substituem o acompanhamento de um profissional. Os resultados
              variam de pessoa para pessoa e não são garantidos.
            </p>
          </div>
        </Sheet>

        {/* Contents */}
        <Sheet className="pdf-break">
          <h2 className={`${display} text-[1.9rem]`}>Sumário</h2>
          <ol className="mt-6 divide-y divide-[#e7e3dd] border-y border-[#e7e3dd]">
            <li className="flex gap-5 py-3">
              <span className={`${display} w-10 text-[var(--hm-accent)]`}>·</span>
              <span className="font-semibold">Boas-vindas</span>
            </li>
            {product.chapters.map((c, i) => (
              <li key={i} className="flex gap-5 py-3">
                <span className={`${display} w-10 text-xl text-[var(--hm-accent)]`}>{String(i + 1).padStart(2, "0")}</span>
                <span>
                  <span className="block font-semibold">{c.title}</span>
                  <span className="text-[9.5pt] text-[#6b655e]">{c.summary}</span>
                </span>
              </li>
            ))}
            <li className="flex gap-5 py-3">
              <span className={`${display} w-10 text-[var(--hm-accent)]`}>·</span>
              <span className="font-semibold">Conclusão e próximos passos</span>
            </li>
          </ol>
        </Sheet>

        {/* Welcome */}
        <Sheet className="pdf-break">
          <h2 className={`${display} mb-6 text-[1.9rem]`}>Boas-vindas</h2>
          <Prose text={product.welcome} />
        </Sheet>

        {/* Chapters */}
        {product.chapters.map((c, i) => (
          <Sheet key={i} className="pdf-break">
            <header className="mb-8 border-b-2 border-[var(--hm-accent)] pb-6">
              <p className={`${display} text-[3.4rem] leading-none text-[var(--hm-accent)]`}>{String(i + 1).padStart(2, "0")}</p>
              <h2 className={`${display} mt-3 text-[2rem] leading-tight`}>{c.title}</h2>
              <p className="mt-2 text-[#5d5852]">{c.summary}</p>
            </header>
            <div className="space-y-7">
              {c.sections.map((sec, j) => (
                <div key={j}>
                  <h3 className="pdf-avoid mb-2 text-[13pt] font-bold text-[#1f1d1b]">{sec.heading}</h3>
                  <Prose text={sec.body} />
                </div>
              ))}

              {c.table && (
                <div className="pdf-avoid">
                  <p className="mb-2 font-bold">{c.table.title}</p>
                  <table className="w-full border-collapse text-[9.5pt]">
                    <thead>
                      <tr>
                        {c.table.columns.map((col, k) => (
                          <th key={k} className="border border-[#d9d3ca] bg-[var(--hm-accent-soft)] px-2 py-1.5 text-left font-semibold">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {c.table.rows.map((row, r) => (
                        <tr key={r}>
                          {c.table!.columns.map((_, k) => (
                            <td key={k} className="border border-[#e4dfd7] px-2 py-1.5 align-top">
                              {row[k] ?? ""}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {c.tip && (
                <div className="pdf-avoid flex gap-3 rounded-lg bg-[#f6f4f1] p-4">
                  <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-[var(--hm-accent-strong)]" aria-hidden />
                  <p>
                    <strong>Dica:</strong> {c.tip}
                  </p>
                </div>
              )}

              <div className="pdf-avoid rounded-lg border-2 border-[var(--hm-accent)] p-5">
                <p className={`${display} mb-3 text-lg text-[var(--hm-accent-strong)]`}>Na prática</p>
                <ul className="space-y-2">
                  {c.actionSteps.map((a, k) => (
                    <li key={k} className="flex gap-3">
                      <span aria-hidden className="mt-1 h-4 w-4 shrink-0 rounded border-2 border-[var(--hm-accent)]" />
                      <span>{a}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Sheet>
        ))}

        {/* Conclusion */}
        <Sheet className="pdf-break">
          <h2 className={`${display} mb-6 text-[1.9rem]`}>Conclusão</h2>
          <Prose text={product.conclusion} />
          <h3 className={`${display} mb-3 mt-10 text-xl`}>Próximos passos</h3>
          <ol className="space-y-2">
            {product.nextSteps.map((n, i) => (
              <li key={i} className="flex gap-3">
                <span className="font-bold text-[var(--hm-accent-strong)]">{i + 1}.</span>
                <span>{n}</span>
              </li>
            ))}
          </ol>
        </Sheet>
      </div>
    </div>
  );
}
