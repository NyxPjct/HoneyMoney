"use client";

import { useEffect, useRef } from "react";

type RunLike = { id: string; agent: string; status: string };
type Snapshot = { projectStatus: string; runs: readonly RunLike[] };

const AGENT_DONE: Record<string, string> = {
  producer: "A Produtora terminou de escrever o produto.",
  promoter: "A Divulgadora terminou o kit de divulgação.",
};

/** What finished between two snapshots of a project (pure, for tests). */
export function finishedMessages(before: Snapshot, after: Snapshot): string[] {
  const out: string[] = [];
  if (before.projectStatus === "generating" && after.projectStatus !== "generating") {
    out.push(after.projectStatus === "draft" ? "Os agentes pararam. Abra o projeto para ver o motivo." : "Os agentes terminaram a sua oferta.");
  }
  const was = new Map(before.runs.map((r) => [r.id, r.status]));
  for (const run of after.runs) {
    const message = AGENT_DONE[run.agent];
    if (message && was.get(run.id) === "running" && run.status === "succeeded") out.push(message);
  }
  return out;
}

/** Browser notification when work finishes while the HoneyMoney tab is in the background. */
export function useFinishNotification(snapshot: Snapshot | undefined, projectName: string | undefined) {
  const previous = useRef<Snapshot | undefined>(undefined);
  useEffect(() => {
    if (!snapshot) return;
    const before = previous.current;
    previous.current = snapshot;
    if (!before || typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden) return;
    for (const body of finishedMessages(before, snapshot)) {
      new Notification(projectName ? `HoneyMoney · ${projectName}` : "HoneyMoney", { body, icon: "/icons/icon-192.png" });
    }
  }, [snapshot, projectName]);
}
