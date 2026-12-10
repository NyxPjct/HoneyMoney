import nodemailer from "nodemailer";
import type { AdminClient } from "./supabase";

export type FinishedKind = "offer" | "product" | "promotion";

const COPY: Record<FinishedKind, { subject: string; line: string; path: string }> = {
  offer: { subject: "Sua oferta está pronta", line: "Os agentes terminaram a oferta e a página de vendas.", path: "" },
  product: { subject: "Seu produto está escrito", line: "A Produtora terminou de escrever o seu produto. O PDF já pode ser baixado.", path: "/produto" },
  promotion: { subject: "Seu kit de divulgação está pronto", line: "A Divulgadora terminou o plano de 30 dias, os carrosséis e as respostas.", path: "/divulgacao" },
};

/** One line, no control characters: values that go into mail headers. */
export function headerSafe(value: string): string {
  // eslint-disable-next-line no-control-regex
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, 120);
}

export function finishedEmail(kind: FinishedKind, projectName: string, projectId: string, appUrl: string) {
  const c = COPY[kind];
  const name = headerSafe(projectName);
  const link = `${appUrl.replace(/\/+$/, "")}/app/projects/${projectId}${c.path}`;
  return {
    subject: `${c.subject}: ${name}`,
    text: [
      "Olá!",
      "",
      `${c.line} Projeto: ${name}.`,
      "",
      `Abra o HoneyMoney para revisar: ${link}`,
      "",
      "Você recebe este aviso porque pediu o trabalho aos agentes. Para não receber mais, desligue em Configurações > Perfil.",
    ].join("\n"),
  };
}

/**
 * E-mails the creator when on-demand work finishes. Only when the instance configured SMTP
 * (SMTP_URL, e.g. smtps://user:app-password@smtp.gmail.com:465) and the person did not opt out.
 * Never throws: a failed e-mail must not fail the job.
 */
export async function notifyFinished(
  admin: AdminClient,
  args: { userId: string; projectId: string; kind: FinishedKind },
  env: Record<string, string | undefined> = process.env,
): Promise<"sent" | "skipped" | "failed"> {
  const smtp = env.SMTP_URL?.trim();
  if (!smtp) return "skipped";
  try {
    const [{ data: profile }, { data: project }, { data: user }] = await Promise.all([
      admin.from("profiles").select("notify_email").eq("id", args.userId).maybeSingle(),
      admin.from("projects").select("name").eq("id", args.projectId).eq("user_id", args.userId).maybeSingle(),
      admin.auth.admin.getUserById(args.userId),
    ]);
    const to = user?.user?.email;
    if (!profile?.notify_email || !project || !to) return "skipped";
    const mail = finishedEmail(args.kind, project.name, args.projectId, env.NEXT_PUBLIC_APP_URL ?? "");
    await nodemailer.createTransport(smtp).sendMail({
      from: env.SMTP_FROM?.trim() || "HoneyMoney <no-reply@honeymoney.app>",
      to,
      subject: mail.subject,
      text: mail.text,
    });
    return "sent";
  } catch {
    return "failed";
  }
}
