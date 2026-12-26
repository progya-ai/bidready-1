import type {
  Evidence,
  Opportunity,
  ReadinessBreakdown,
  Requirement,
  RequirementCategory,
  Section,
} from "./types";

const MANDATORY_REGEX = /\b(must|shall|required)\b/i;
const OPTIONAL_REGEX = /\b(should|may|preferred)\b/i;

export function parseDeadlineToISO(raw: string): string {
  const cleaned = raw.trim();
  if (!cleaned) return "";
  const direct = Date.parse(cleaned);
  if (!Number.isNaN(direct)) {
    return new Date(direct).toISOString();
  }
  const withoutComma = cleaned.replace(/,/g, " ");
  const fallback = Date.parse(withoutComma);
  if (!Number.isNaN(fallback)) {
    return new Date(fallback).toISOString();
  }
  return "";
}

export function parseOpportunityMetadata(sourceText: string): {
  title: string;
  funder: string;
  deadlineISO: string;
  budgetCeiling: string;
} {
  const lines = sourceText.split(/\r?\n/);
  let title = "";
  let funder = "";
  let deadlineRaw = "";
  let budgetCeiling = "";

  for (const line of lines) {
    const trimmed = line.trim();
    const titleMatch = trimmed.match(/^Title:\s*(.+)$/i);
    if (titleMatch && !title) title = titleMatch[1].trim();

    const funderMatch = trimmed.match(/^Issuing Organisation:\s*(.+)$/i);
    if (funderMatch && !funder) funder = funderMatch[1].trim();

    const deadlineMatch = trimmed.match(/^Submission Deadline:\s*(.+)$/i);
    if (deadlineMatch && !deadlineRaw) deadlineRaw = deadlineMatch[1].trim();

    const budgetMatch = trimmed.match(/^Budget Ceiling:\s*(.+)$/i);
    if (budgetMatch && !budgetCeiling) budgetCeiling = budgetMatch[1].trim();
  }

  return {
    title: title || "Untitled opportunity",
    funder: funder || "Unspecified funder",
    deadlineISO: parseDeadlineToISO(deadlineRaw),
    budgetCeiling: budgetCeiling || "Not specified",
  };
}

export function categorizeRequirement(text: string): RequirementCategory {
  const lower = text.toLowerCase();
  if (
    lower.includes("iso") ||
    lower.includes("encrypt") ||
    lower.includes("security") ||
    lower.includes("hosted") ||
    lower.includes("data")
  ) {
    return "Security";
  }
  if (
    lower.includes("wcag") ||
    lower.includes("accessibility") ||
    lower.includes("multilingual")
  ) {
    return "Accessibility";
  }
  if (
    lower.includes("price") ||
    lower.includes("budget") ||
    lower.includes("cost")
  ) {
    return "Commercial";
  }
  if (
    lower.includes("implementation") ||
    lower.includes("milestone") ||
    lower.includes("training") ||
    lower.includes("support") ||
    lower.includes("project manager")
  ) {
    return "Delivery";
  }
  if (
    lower.includes("registered") ||
    lower.includes("similar projects") ||
    lower.includes("certification")
  ) {
    return "Eligibility";
  }
  return "General";
}

function stripLeadingListPrefix(value: string): string {
  return value.replace(/^\s*(?:\d+[.)]\s+|[-*•–—]\s+)/, "").trim();
}

export function extractRequirements(sourceText: string): Requirement[] {
  const rawLines = sourceText.split(/\r?\n/);
  const fragments: string[] = [];

  for (const line of rawLines) {
    const cleanedLine = stripLeadingListPrefix(line);
    if (!cleanedLine) continue;
    // Split on . ! ? followed by whitespace so numbers like "2.2" stay intact.
    const parts = cleanedLine.split(/(?<=[.!?])\s+/);
    for (const part of parts) {
      const cleaned = stripLeadingListPrefix(part);
      if (cleaned.length >= 15) {
        fragments.push(cleaned);
      }
    }
  }

  const requirements: Requirement[] = [];
  for (const text of fragments) {
    let mandatory: boolean | null = null;
    if (MANDATORY_REGEX.test(text)) {
      mandatory = true;
    } else if (OPTIONAL_REGEX.test(text)) {
      mandatory = false;
    }
    if (mandatory === null) continue;

    requirements.push({
      id: `R${requirements.length + 1}`,
      text,
      mandatory,
      category: categorizeRequirement(text),
      evidenceIds: [],
      manualAttachedIds: [],
      manualDetachedIds: [],
      owner: "",
      status: "Gap",
      comments: [],
    });
  }

  return requirements;
}

export function matchRequirements(
  requirements: Requirement[],
  evidence: Evidence[]
): Requirement[] {
  const validEvidenceIds = new Set(evidence.map((e) => e.id));

  return requirements.map((req) => {
    const lowerText = req.text.toLowerCase();
    const manualAttached = (req.manualAttachedIds ?? []).filter((id) =>
      validEvidenceIds.has(id)
    );
    const manualDetached = (req.manualDetachedIds ?? []).filter((id) =>
      validEvidenceIds.has(id)
    );
    const detachedSet = new Set(manualDetached);
    const matchedIds = new Set<string>();

    for (const item of evidence) {
      if (detachedSet.has(item.id)) continue;
      const hasMatch = item.tags.some((tag) => {
        const cleaned = tag.trim().toLowerCase();
        return cleaned.length > 0 && lowerText.includes(cleaned);
      });
      if (hasMatch) {
        matchedIds.add(item.id);
      }
    }

    for (const attachedId of manualAttached) {
      if (!detachedSet.has(attachedId)) {
        matchedIds.add(attachedId);
      }
    }

    const evidenceIds = sortEvidenceIds(Array.from(matchedIds));
    return {
      ...req,
      evidenceIds,
      manualAttachedIds: manualAttached,
      manualDetachedIds: manualDetached,
      status: evidenceIds.length > 0 ? "Covered" : "Gap",
    };
  });
}

function sortEvidenceIds(ids: string[]): string[] {
  return [...ids].sort((a, b) => {
    const numA = parseInt(a.replace(/\D/g, ""), 10);
    const numB = parseInt(b.replace(/\D/g, ""), 10);
    if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
      return numA - numB;
    }
    return a.localeCompare(b);
  });
}

export function calculateReadiness(
  requirements: Requirement[],
  sections: Section[]
): ReadinessBreakdown {
  const mandatoryReqs = requirements.filter((r) => r.mandatory);
  const optionalReqs = requirements.filter((r) => !r.mandatory);

  const mandatoryTotal = mandatoryReqs.length;
  const mandatoryCovered = mandatoryReqs.filter(
    (r) => r.evidenceIds.length > 0
  ).length;
  const mandatoryGaps = mandatoryTotal - mandatoryCovered;

  const optionalTotal = optionalReqs.length;
  const optionalCovered = optionalReqs.filter(
    (r) => r.evidenceIds.length > 0
  ).length;

  const sectionsTotal = sections.length;
  const sectionsApproved = sections.filter(
    (s) => s.status === "Approved"
  ).length;

  const requirementsTotal = requirements.length;
  const requirementsWithOwner = requirements.filter(
    (r) => r.owner.trim().length > 0
  ).length;

  const mandatoryScore =
    mandatoryTotal > 0 ? (60 * mandatoryCovered) / mandatoryTotal : 0;
  const optionalScore =
    optionalTotal > 0 ? (10 * optionalCovered) / optionalTotal : 0;
  const sectionsScore =
    sectionsTotal > 0 ? (20 * sectionsApproved) / sectionsTotal : 0;
  const ownersScore =
    requirementsTotal > 0
      ? (10 * requirementsWithOwner) / requirementsTotal
      : 0;

  const score = Math.round(
    mandatoryScore + optionalScore + sectionsScore + ownersScore
  );

  let verdict: "Go" | "Conditional" | "No-Go";
  let verdictReason: string;

  if (mandatoryGaps > 0) {
    verdict = "No-Go";
    verdictReason = `${mandatoryGaps} mandatory requirement ${
      mandatoryGaps === 1 ? "gap remains" : "gaps remain"
    } without evidence.`;
  } else if (score >= 80) {
    verdict = "Go";
    verdictReason = `All mandatory requirements are covered and readiness score (${score}) meets the 80+ threshold.`;
  } else {
    verdict = "Conditional";
    verdictReason = `All mandatory requirements are covered, but readiness score (${score}) is below 80.`;
  }

  return {
    score,
    mandatoryScore: Math.round(mandatoryScore * 10) / 10,
    mandatoryCovered,
    mandatoryTotal,
    optionalScore: Math.round(optionalScore * 10) / 10,
    optionalCovered,
    optionalTotal,
    sectionsScore: Math.round(sectionsScore * 10) / 10,
    sectionsApproved,
    sectionsTotal,
    ownersScore: Math.round(ownersScore * 10) / 10,
    requirementsWithOwner,
    requirementsTotal,
    verdict,
    verdictReason,
  };
}

export function getDefaultOwnerForCategory(
  category: RequirementCategory
): string {
  if (category === "Security" || category === "Accessibility") {
    return "David Chen";
  }
  if (category === "Commercial") {
    return "Maria Gomez";
  }
  if (category === "Delivery") {
    return "Aisha Rahman";
  }
  return "Samuel Okafor";
}

export function autoAssignOwners(requirements: Requirement[]): {
  requirements: Requirement[];
  assignedCount: number;
} {
  let assignedCount = 0;
  const updated = requirements.map((req) => {
    if (req.owner.trim().length > 0) return req;
    assignedCount += 1;
    return { ...req, owner: getDefaultOwnerForCategory(req.category) };
  });
  return { requirements: updated, assignedCount };
}

export function getSectionRequirements(
  section: Section,
  requirements: Requirement[]
): Requirement[] {
  const categorySet = new Set(section.categories);
  return requirements.filter((r) => categorySet.has(r.category));
}

export function computeSectionEvidenceSignature(
  section: Section,
  requirements: Requirement[],
  evidence: Evidence[]
): string {
  const evMap = new Map(evidence.map((e) => [e.id, e.detail]));
  const sectionReqs = getSectionRequirements(section, requirements);
  return sectionReqs
    .map(
      (r) =>
        `${r.id}:${r.evidenceIds
          .map((id) => `${id}=${evMap.get(id) ?? ""}`)
          .join(",")}`
    )
    .join("|");
}

function shortRequirementText(text: string): string {
  const trimmed = text.replace(/[.!?]+$/, "").trim();
  if (trimmed.length <= 72) return trimmed;
  return `${trimmed.slice(0, 69).trim()}...`;
}

export function generateSectionDraft(
  section: Section,
  opportunity: Opportunity,
  requirements: Requirement[],
  evidence: Evidence[]
): string {
  const evMap = new Map(evidence.map((e) => [e.id, e]));
  const sectionReqs = getSectionRequirements(section, requirements);

  if (sectionReqs.length === 0) {
    return `This section addresses ${section.title} for ${opportunity.title}. No extracted requirements currently map to this section.`;
  }

  const covered = sectionReqs.filter((r) => r.evidenceIds.length > 0);
  const gaps = sectionReqs.filter((r) => r.evidenceIds.length === 0);

  const paragraphs: string[] = [];

  if (section.id === "S1") {
    paragraphs.push(
      `Brightpath Labs submits this response to ${opportunity.funder} for the ${opportunity.title} (${opportunity.type}). Across ${sectionReqs.length} extracted requirements, our current evidence library substantiates ${covered.length} items, leaving ${gaps.length} requiring additional input prior to final submission.`
    );
  } else {
    paragraphs.push(
      `For ${section.title}, Brightpath Labs addresses ${sectionReqs.length} mapped ${
        sectionReqs.length === 1 ? "requirement" : "requirements"
      } from ${opportunity.funder}'s ${opportunity.title} specification. ${covered.length} ${
        covered.length === 1 ? "item is" : "items are"
      } supported by attached company evidence, and ${gaps.length} ${
        gaps.length === 1 ? "item remains" : "items remain"
      } open for confirmation.`
    );
  }

  const evidenceSentences: string[] = [];
  for (const req of covered) {
    const items = req.evidenceIds
      .map((id) => evMap.get(id))
      .filter((e): e is Evidence => Boolean(e));
    if (items.length === 0) continue;
    const citations = items
      .map((item) => `${item.detail.replace(/\.$/, "")}. [${item.id}]`)
      .join(" ");
    evidenceSentences.push(
      `Regarding ${req.id} (${req.category}${
        req.mandatory ? ", mandatory" : ", optional"
      }): ${citations}`
    );
  }

  if (evidenceSentences.length > 0) {
    // Group sentences into readable paragraphs of 3 statements each
    for (let i = 0; i < evidenceSentences.length; i += 3) {
      paragraphs.push(evidenceSentences.slice(i, i + 3).join(" "));
    }
  }

  if (gaps.length > 0) {
    const markers = gaps.map(
      (req) =>
        `[NEEDS INPUT: requirement ${req.id} - ${shortRequirementText(req.text)}]`
    );
    paragraphs.push(
      `Open items requiring verified evidence before final commitment: ${markers.join(
        " "
      )}`
    );
  }

  return paragraphs.join("\n\n");
}

export function generateAllDrafts(
  sections: Section[],
  opportunity: Opportunity,
  requirements: Requirement[],
  evidence: Evidence[]
): Section[] {
  return sections.map((section) => ({
    ...section,
    content: generateSectionDraft(section, opportunity, requirements, evidence),
    edited: false,
    outdated: false,
    generatedSignature: computeSectionEvidenceSignature(
      section,
      requirements,
      evidence
    ),
  }));
}

export function findNeedsInputRequirementIds(content: string): string[] {
  const matches = content.matchAll(
    /\[NEEDS INPUT:\s*requirement\s+(R\d+)\b/gi
  );
  const ids = new Set<string>();
  for (const m of matches) {
    if (m[1]) ids.add(m[1].toUpperCase());
  }
  return Array.from(ids);
}

export function getMandatoryNeedsInputIds(
  section: Section,
  requirements: Requirement[]
): string[] {
  const mandatorySet = new Set(
    requirements.filter((r) => r.mandatory).map((r) => r.id.toUpperCase())
  );
  return findNeedsInputRequirementIds(section.content).filter((id) =>
    mandatorySet.has(id)
  );
}

export function hasAnyNeedsInput(sections: Section[]): boolean {
  return sections.some((s) => s.content.includes("[NEEDS INPUT"));
}

export function getSubmissionBlockers(
  requirements: Requirement[],
  sections: Section[]
): string[] {
  const blockers: string[] = [];

  const mandatoryGaps = requirements.filter(
    (r) => r.mandatory && r.evidenceIds.length === 0
  );
  for (const gap of mandatoryGaps) {
    blockers.push(
      `Mandatory gap ${gap.id}: ${shortRequirementText(gap.text)}`
    );
  }

  for (const section of sections) {
    if (section.status !== "Approved") {
      blockers.push(
        `Section "${section.title}" is not Approved (currently ${section.status}).`
      );
    }
  }

  for (const section of sections) {
    const mandatoryMarkers = getMandatoryNeedsInputIds(section, requirements);
    if (mandatoryMarkers.length > 0) {
      blockers.push(
        `Section "${section.title}" still contains mandatory [NEEDS INPUT] markers (${mandatoryMarkers.join(
          ", "
        )}).`
      );
    }
  }

  return blockers;
}

export function getNextEvidenceId(evidence: Evidence[]): string {
  let max = 0;
  for (const item of evidence) {
    const num = parseInt(item.id.replace(/\D/g, ""), 10);
    if (!Number.isNaN(num) && num > max) max = num;
  }
  return `E${max + 1}`;
}

export function getDaysUntilDeadline(deadlineISO: string): number | null {
  if (!deadlineISO) return null;
  const target = Date.parse(deadlineISO);
  if (Number.isNaN(target)) return null;
  const diffMs = target - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatDeadlineDisplay(deadlineISO: string): string {
  if (!deadlineISO) return "Not set";
  const parsed = Date.parse(deadlineISO);
  if (Number.isNaN(parsed)) return "Invalid date";
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(parsed));
}

export function csvSafeCell(raw: string): string {
  const needsPrefix = /^[=+\-@\t\r]/.test(raw);
  const neutralized = needsPrefix ? `'${raw}` : raw;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildCsvExport(requirements: Requirement[]): string {
  const header = [
    "id",
    "requirement",
    "mandatory",
    "category",
    "status",
    "evidence ids",
    "owner",
  ]
    .map(csvSafeCell)
    .join(",");

  const rows = requirements.map((req) =>
    [
      req.id,
      req.text,
      req.mandatory ? "Yes" : "No",
      req.category,
      req.status,
      req.evidenceIds.join("; "),
      req.owner || "Unassigned",
    ]
      .map(csvSafeCell)
      .join(",")
  );

  return [header, ...rows].join("\r\n");
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildDocExport(
  opportunity: Opportunity,
  sections: Section[],
  requirements: Requirement[],
  evidence: Evidence[],
  readiness: ReadinessBreakdown
): string {
  const sectionBlocks = sections
    .map((section) => {
      const paragraphs = (section.content.trim() || "No draft content yet.")
        .split(/\n{2,}/)
        .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br/>")}</p>`)
        .join("\n");
      return `
        <h2>${escapeHtml(section.title)}</h2>
        <p style="color:#475569;font-size:10pt;">Status: ${escapeHtml(section.status)}</p>
        ${paragraphs}
      `;
    })
    .join("\n<hr style=\"border:0;border-top:1px solid #cbd5e1;margin:20px 0;\"/>\n");

  const evidenceRows = evidence
    .map(
      (e) =>
        `<tr>
          <td style="border:1px solid #cbd5e1;padding:6px;vertical-align:top;"><strong>${escapeHtml(e.id)}</strong></td>
          <td style="border:1px solid #cbd5e1;padding:6px;vertical-align:top;">${escapeHtml(e.title)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;vertical-align:top;">${escapeHtml(e.detail)}</td>
        </tr>`
    )
    .join("\n");

  const reqRows = requirements
    .map(
      (r) =>
        `<tr>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.id)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.text)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${r.mandatory ? "Mandatory" : "Optional"}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.status)}</td>
          <td style="border:1px solid #cbd5e1;padding:6px;">${escapeHtml(r.evidenceIds.join(", ") || "None")}</td>
        </tr>`
    )
    .join("\n");

  return `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(opportunity.title)} — Proposal Draft</title>
</head>
<body style="font-family:Calibri,Arial,sans-serif;font-size:11pt;line-height:1.5;color:#0f172a;">
  <h1 style="margin-bottom:4px;">${escapeHtml(opportunity.title)}</h1>
  <p style="margin-top:0;color:#475569;">
    <strong>Issuing Organisation:</strong> ${escapeHtml(opportunity.funder)}<br/>
    <strong>Type:</strong> ${escapeHtml(opportunity.type)} | <strong>Reference:</strong> ${escapeHtml(opportunity.id)}<br/>
    <strong>Deadline:</strong> ${escapeHtml(formatDeadlineDisplay(opportunity.deadlineISO))}<br/>
    <strong>Budget Ceiling:</strong> ${escapeHtml(opportunity.budgetCeiling)}<br/>
    <strong>Readiness Score:</strong> ${readiness.score}/100 (${escapeHtml(readiness.verdict)})
  </p>
  <hr style="border:0;border-top:2px solid #0f172a;margin:16px 0;" />
  ${sectionBlocks}
  <h2>Appendix A: Compliance Summary</h2>
  <table style="border-collapse:collapse;width:100%;font-size:10pt;">
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">ID</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Requirement</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Priority</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Status</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Evidence</th>
      </tr>
    </thead>
    <tbody>
      ${reqRows}
    </tbody>
  </table>
  <h2>Appendix B: Evidence Index</h2>
  <table style="border-collapse:collapse;width:100%;font-size:10pt;">
    <thead>
      <tr style="background:#f1f5f9;">
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">ID</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Title</th>
        <th style="border:1px solid #cbd5e1;padding:6px;text-align:left;">Detail</th>
      </tr>
    </thead>
    <tbody>
      ${evidenceRows}
    </tbody>
  </table>
</body>
</html>`;
}

export function triggerBlobDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
