import { type AgentName, BriefingSchema, PageDocumentSchema, pickLatestDeliverables } from "@honeymoney/agents";
import { buttonVariants } from "@honeymoney/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProductDocument } from "./product-document";

export const metadata: Metadata = { title: "Produto (PDF)" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: project } = await supabase.from("projects").select("id, briefing").eq("id", id).maybeSingle();
  if (!project) notFound();
  const [{ data: runs }, { data: page }, { data: profile }] = await Promise.all([
    supabase
      .from("agent_runs")
      .select("agent, status, output, edited_output, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("pages").select("blocks").eq("project_id", id).maybeSingle(),
    supabase.from("profiles").select("display_name").maybeSingle(),
  ]);
  const d = pickLatestDeliverables((runs ?? []).map((r) => ({ ...r, agent: r.agent as AgentName })));
  const doc = PageDocumentSchema.safeParse(page?.blocks);
  const briefing = BriefingSchema.safeParse(project.briefing);

  if (!d.producer || d.producer.chapters.length === 0) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p>O produto ainda não foi escrito. Peça para a Produtora escrever no escritório.</p>
        <Link href={`/app/projects/${id}`} className={buttonVariants({ variant: "link" })}>
          Voltar ao escritório
        </Link>
      </div>
    );
  }
  return (
    <ProductDocument
      projectId={id}
      product={d.producer}
      format={d.strategist?.format ?? (briefing.success ? briefing.data.format : "ebook")}
      author={profile?.display_name ?? undefined}
      theme={doc.success ? doc.data.theme : { accent: "amber", style: "clean" }}
    />
  );
}
