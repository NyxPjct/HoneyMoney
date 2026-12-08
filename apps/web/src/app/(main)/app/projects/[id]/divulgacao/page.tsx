import { type AgentName, PageDocumentSchema, pickLatestDeliverables } from "@honeymoney/agents";
import { buttonVariants } from "@honeymoney/ui";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PromotionKitView } from "./promotion-view";

export const metadata: Metadata = { title: "Divulgação" };

export default async function PromotionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  const { data: project } = await supabase.from("projects").select("id, name").eq("id", id).maybeSingle();
  if (!project) notFound();
  const [{ data: runs }, { data: page }] = await Promise.all([
    supabase
      .from("agent_runs")
      .select("agent, status, output, edited_output, created_at")
      .eq("project_id", id)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("pages").select("blocks").eq("project_id", id).maybeSingle(),
  ]);
  const kit = pickLatestDeliverables((runs ?? []).map((r) => ({ ...r, agent: r.agent as AgentName }))).promoter;
  const doc = PageDocumentSchema.safeParse(page?.blocks);
  const theme = doc.success ? doc.data.theme : { accent: "amber" as const, style: "clean" as const };

  if (!kit) {
    return (
      <div className="mx-auto max-w-xl py-16 text-center">
        <p>O plano de divulgação ainda não foi criado. Peça para a Divulgadora no escritório.</p>
        <Link href={`/app/projects/${id}`} className={buttonVariants({ variant: "link" })}>
          Voltar ao escritório
        </Link>
      </div>
    );
  }

  return <PromotionKitView id={id} kit={kit} theme={theme} name={project.name} />;
}
