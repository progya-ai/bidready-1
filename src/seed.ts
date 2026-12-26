import type {
  AppState,
  Evidence,
  RequirementCategory,
  Section,
  Stage,
  TeamMember,
} from "./types";

export const TEAM_MEMBERS: TeamMember[] = [
  { name: "Aisha Rahman", role: "Bid Manager" },
  { name: "David Chen", role: "Technical Lead" },
  { name: "Maria Gomez", role: "Finance" },
  { name: "Samuel Okafor", role: "Reviewer" },
];

export const STAGES: Stage[] = [
  "Intake",
  "Compliance Review",
  "Drafting",
  "Internal Review",
  "Ready to Submit",
  "Submitted",
];

export const ALL_CATEGORIES: RequirementCategory[] = [
  "Security",
  "Accessibility",
  "Commercial",
  "Delivery",
  "Eligibility",
  "General",
];

export const SAMPLE_RFP_TEXT = `Title: Digital Public Services Portal
Issuing Organisation: Northbridge City Council
Reference: NCC-2027-014
Submission Deadline: 29 January 2027, 17:00 UTC
Budget Ceiling: USD 250,000
Background: The council is modernising how residents apply for local services online.
1. The bidder must be a registered legal entity with at least three years of operation.
2. The bidder must provide evidence of at least two similar projects.
3. The bidder must hold a valid ISO 27001 certification.
4. A named project manager is required for the full contract period.
5. The solution must encrypt personal data at rest and in transit.
6. All data must be hosted within the European Union.
7. The portal must meet WCAG 2.2 AA accessibility standards.
8. The proposal shall include an implementation plan with milestones.
9. The bidder shall deliver training for at least 50 council staff.
10. The total price must not exceed USD 250,000.
11. The bidder should offer a 24/7 support desk.
12. Use of open-source components is preferred.
13. The portal may offer a multilingual interface.
14. Bidders should include a sustainability statement.`;

export const SEED_EVIDENCE: Evidence[] = [
  {
    id: "E1",
    title: "Company registration",
    detail: "Brightpath Labs has been a registered company since 2019.",
    tags: ["registered legal entity"],
  },
  {
    id: "E2",
    title: "Past delivery record",
    detail:
      "Delivered a permit portal for a regional authority (2023) and a citizen helpdesk for a municipality (2025).",
    tags: ["similar projects"],
  },
  {
    id: "E3",
    title: "Project leadership",
    detail: "Farah Ahmed, PMP, eight years leading public sector software delivery.",
    tags: ["project manager"],
  },
  {
    id: "E4",
    title: "Security practice",
    detail: "AES-256 encryption at rest and TLS 1.3 in transit on all client systems.",
    tags: ["encrypt"],
  },
  {
    id: "E5",
    title: "Accessibility practice",
    detail:
      "Every release is tested against WCAG 2.2 AA with keyboard and screen reader checks.",
    tags: ["accessibility"],
  },
  {
    id: "E6",
    title: "Delivery method",
    detail:
      "Four-phase plan: discovery (3 weeks), build (10 weeks), pilot (3 weeks), launch (2 weeks).",
    tags: ["implementation plan"],
  },
  {
    id: "E7",
    title: "Training programme",
    detail: "Role-based workshops and recorded guides; 120 public servants trained to date.",
    tags: ["training"],
  },
  {
    id: "E8",
    title: "Commercial model",
    detail: "Fixed price of USD 228,000 including one year of maintenance.",
    tags: ["price"],
  },
  {
    id: "E9",
    title: "Support operations",
    detail: "24/7 support desk with a one hour response target for critical issues.",
    tags: ["support desk"],
  },
  {
    id: "E10",
    title: "Open technology",
    detail: "Built on open-source frameworks with no licence lock-in.",
    tags: ["open-source"],
  },
  {
    id: "E11",
    title: "Sustainability policy",
    detail:
      "Carbon-aware hosting choices and a published annual sustainability statement.",
    tags: ["sustainability"],
  },
];

export const SAMPLE_MISSING_EVIDENCE: Evidence[] = [
  {
    id: "E12",
    title: "ISO 27001 certification",
    detail:
      "SAMPLE: Brightpath Labs holds a current ISO/IEC 27001:2022 information security certification covering software delivery and cloud operations (fictional sample record).",
    tags: ["ISO 27001"],
    sample: true,
  },
  {
    id: "E13",
    title: "EU data residency",
    detail:
      "SAMPLE: Production and backup infrastructure is hosted within the European Union in Frankfurt and Dublin regions with EU-only data residency controls (fictional sample record).",
    tags: ["hosted within the European Union"],
    sample: true,
  },
];

export function createInitialSections(): Section[] {
  return [
    {
      id: "S1",
      title: "Executive Summary",
      categories: [...ALL_CATEGORIES],
      content: "",
      status: "Draft",
      edited: false,
      outdated: false,
    },
    {
      id: "S2",
      title: "Eligibility and Experience",
      categories: ["Eligibility"],
      content: "",
      status: "Draft",
      edited: false,
      outdated: false,
    },
    {
      id: "S3",
      title: "Technical and Security Approach",
      categories: ["Security", "Accessibility"],
      content: "",
      status: "Draft",
      edited: false,
      outdated: false,
    },
    {
      id: "S4",
      title: "Delivery Plan",
      categories: ["Delivery"],
      content: "",
      status: "Draft",
      edited: false,
      outdated: false,
    },
    {
      id: "S5",
      title: "Budget and Value",
      categories: ["Commercial"],
      content: "",
      status: "Draft",
      edited: false,
      outdated: false,
    },
  ];
}

export function createSeedState(
  extractFn: (text: string) => AppState["requirements"],
  matchFn: (
    reqs: AppState["requirements"],
    ev: Evidence[]
  ) => AppState["requirements"],
  parseMetaFn: (text: string) => {
    title: string;
    funder: string;
    deadlineISO: string;
    budgetCeiling: string;
  }
): AppState {
  const meta = parseMetaFn(SAMPLE_RFP_TEXT);
  const extracted = extractFn(SAMPLE_RFP_TEXT);
  const evidence = SEED_EVIDENCE.map((item) => ({
    ...item,
    tags: [...item.tags],
  }));
  const matched = matchFn(extracted, evidence);
  const mandatoryCount = matched.filter((r) => r.mandatory).length;
  const optionalCount = matched.length - mandatoryCount;

  return {
    version: 1,
    actingAs: TEAM_MEMBERS[0].name,
    opportunity: {
      id: "NCC-2027-014",
      title: meta.title,
      funder: meta.funder,
      type: "RFP",
      deadlineISO: meta.deadlineISO,
      budgetCeiling: meta.budgetCeiling,
      sourceText: SAMPLE_RFP_TEXT,
      stage: "Compliance Review",
    },
    requirements: matched,
    evidence,
    sections: createInitialSections(),
    activity: [
      {
        at: new Date().toISOString(),
        actor: "Aisha Rahman",
        action: `Loaded sample RFP "${meta.title}" (${matched.length} requirements: ${mandatoryCount} mandatory, ${optionalCount} optional).`,
      },
    ],
    lastExtractionSummary: `${matched.length} requirements: ${mandatoryCount} mandatory, ${optionalCount} optional`,
  };
}
