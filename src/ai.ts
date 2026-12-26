import type { Evidence, Requirement } from "./types";

export const AI_UNAVAILABLE_MESSAGE =
  "AI unavailable. Your rule-based draft is kept.";

export interface ImproveDraftResult {
  ok: boolean;
  draft?: string;
  message?: string;
}

export async function improveSectionWithAI(params: {
  sectionTitle: string;
  draft: string;
  requirements: Requirement[];
  evidence: Evidence[];
}): Promise<ImproveDraftResult> {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 15000);

  try {
    const response = await fetch("/api/improve", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        sectionTitle: params.sectionTitle,
        draft: params.draft,
        requirements: params.requirements.map((r) => ({
          id: r.id,
          text: r.text,
          mandatory: r.mandatory,
          status: r.status,
        })),
        evidence: params.evidence.map((e) => ({
          id: e.id,
          title: e.title,
          detail: e.detail,
        })),
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return { ok: false, message: AI_UNAVAILABLE_MESSAGE };
    }

    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.includes("application/json")) {
      return { ok: false, message: AI_UNAVAILABLE_MESSAGE };
    }

    const data = (await response.json()) as { draft?: unknown };
    if (typeof data.draft !== "string" || !data.draft.trim()) {
      return { ok: false, message: AI_UNAVAILABLE_MESSAGE };
    }

    return { ok: true, draft: data.draft.trim() };
  } catch {
    return { ok: false, message: AI_UNAVAILABLE_MESSAGE };
  } finally {
    window.clearTimeout(timeoutId);
  }
}
