export type OpportunityType = "RFP" | "Grant" | "Tender";

export type Stage =
  | "Intake"
  | "Compliance Review"
  | "Drafting"
  | "Internal Review"
  | "Ready to Submit"
  | "Submitted";

export type RequirementCategory =
  | "Security"
  | "Accessibility"
  | "Commercial"
  | "Delivery"
  | "Eligibility"
  | "General";

export type RequirementStatus = "Covered" | "Gap";

export type SectionStatus = "Draft" | "In review" | "Approved";

export type TabId =
  | "dashboard"
  | "intake"
  | "compliance"
  | "evidence"
  | "proposal"
  | "activity";

export interface TeamMember {
  name: string;
  role: string;
}

export interface Opportunity {
  id: string;
  title: string;
  funder: string;
  type: OpportunityType;
  deadlineISO: string;
  budgetCeiling: string;
  sourceText: string;
  stage: Stage;
  submittedAt?: string;
}

export interface RequirementComment {
  author: string;
  text: string;
  at: string;
}

export interface Requirement {
  id: string;
  text: string;
  mandatory: boolean;
  category: RequirementCategory;
  evidenceIds: string[];
  manualAttachedIds?: string[];
  manualDetachedIds?: string[];
  owner: string;
  status: RequirementStatus;
  comments: RequirementComment[];
}

export interface Evidence {
  id: string;
  title: string;
  detail: string;
  tags: string[];
  sample?: boolean;
}

export interface Section {
  id: string;
  title: string;
  categories: RequirementCategory[];
  content: string;
  status: SectionStatus;
  edited?: boolean;
  outdated?: boolean;
  generatedSignature?: string;
}

export interface Activity {
  at: string;
  actor: string;
  action: string;
}

export interface ReadinessBreakdown {
  score: number;
  mandatoryScore: number;
  mandatoryCovered: number;
  mandatoryTotal: number;
  optionalScore: number;
  optionalCovered: number;
  optionalTotal: number;
  sectionsScore: number;
  sectionsApproved: number;
  sectionsTotal: number;
  ownersScore: number;
  requirementsWithOwner: number;
  requirementsTotal: number;
  verdict: "Go" | "Conditional" | "No-Go";
  verdictReason: string;
}

export interface AppState {
  version: number;
  actingAs: string;
  opportunity: Opportunity;
  requirements: Requirement[];
  evidence: Evidence[];
  sections: Section[];
  activity: Activity[];
  lastExtractionSummary?: string;
}
