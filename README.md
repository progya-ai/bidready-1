# BidReady

**BidReady** is a global Grant & RFP Response Automation Platform that turns unstructured RFP, grant call, or tender text into a scored compliance matrix, evidence-backed proposal draft, and gated submission workflow.

## Problem

Bid managers, grant writers, and technical leads lose hours manually breaking down solicitation documents, checking whether past delivery evidence covers mandatory clauses, tracking reviewer sign-offs, and catching missing certifications before submission deadlines.

## Target Users

- **Bid Managers** coordinating response stages, owners, and deadlines.
- **Technical & Security Leads** validating compliance claims and attaching evidence.
- **Finance Leads** verifying pricing ceilings and commercial terms.
- **Reviewers** auditing citations, commenting on gaps, and approving final sections.

## Key Features

- **Deterministic Intake & Extraction**: Paste RFP text or upload `.txt` / `.md` files (up to 1 MB). Automatically extracts mandatory (`must`, `shall`, `required`) and optional (`should`, `may`, `preferred`) requirements plus metadata (`Title`, `Issuing Organisation`, `Submission Deadline`, `Budget Ceiling`).
- **Evidence Library & Instant Matching**: Editable library (pre-seeded with fictional Brightpath Labs sample data) using case-insensitive comma-separated match tags. Manual attach/detach overrides survive re-matching.
- **Readiness Scoring & Verdict**: Live score out of 100 with visible formula breakdown and Go / Conditional / No-Go verdict.
- **Proposal Drafting with Citations**: Five structured proposal sections generated directly from matched evidence (`[E#]`). Uncovered requirements emit explicit `[NEEDS INPUT: requirement R# - ...]` markers — no invented facts.
- **Optional Gemini AI Refinement**: Per-section `Improve with AI` calls `POST /api/improve` with a 15-second timeout and strict evidence-only system rules. Fails safely without blocking or overwriting drafts when no key/backend is present.
- **Collaboration & Workflow Gating**: Switchable team members (`Acting as`), category-based auto-assignment, requirement comments, 50-item activity log, and a six-stage submission stepper locking `Ready to Submit` and `Submitted` while blockers remain.
- **Browser Exports**: Formula-safe quoted CSV compliance matrix and HTML-escaped Word-compatible `.doc` proposal document generated locally via Blob downloads.
- **Public Verification Page (`/features`)**: Ten testable claims with verification steps, expected results, and direct `Try it` links.

## Architecture

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`. Zero external UI, state, routing, chart, or database libraries.
- **State Persistence**: Single `localStorage` key (`bidready:v1`), wrapped in `try/catch` with schema validation and automatic seed fallback.
- **Core Engine (`src/engine.ts`)**: Pure deterministic TypeScript functions for parsing, matching, scoring, drafting, gating, and exporting. Runs fully in static deployments with no server.
- **Optional Server (`server.ts`)**: Express server hosting Vite dev middleware (or static `dist/` SPA fallback in production) plus `POST /api/improve` calling Gemini Flash (`gemini-helium`) via `@google/genai` with `GEMINI_API_KEY` kept strictly on the server.
- **Routing**: History API (`/` and `/features`) with Express SPA fallback and `vercel.json` rewrite rule.

## Readiness Scoring Formula

```
score = round(
  60 * (mandatoryCovered / mandatoryTotal) +
  10 * (optionalCovered / optionalTotal) +
  20 * (sectionsApproved / sectionsTotal) +
  10 * (requirementsWithOwner / requirementsTotal)
)
```

If any denominator is zero, that component contributes `0`.

- **No-Go**: Any mandatory requirement is a Gap.
- **Go**: Zero mandatory gaps and `score >= 80`.
- **Conditional**: Zero mandatory gaps and `score < 80`.

### Expected Seed Demo Progression

1. Fresh seed: **56** (`No-Go`, 2 mandatory gaps: `R3`, `R6`)
2. Auto-assign owners: **66**
3. Generate drafts & approve all 5: **86** (still `No-Go`)
4. Add sample `E12` (ISO 27001) & `E13` (EU hosting): **98** (`Go`, submission stays locked while drafts hold mandatory `[NEEDS INPUT]` markers)
5. Refresh drafts and approve: **98** (submission unlocked)

## How to Run

```bash
npm install
npm run dev      # Starts Express + Vite on http://localhost:3000
npm run build    # Produces static dist/ that runs with no backend
npm run lint     # TypeScript type-check (tsc --noEmit)
```

Optional: set `GEMINI_API_KEY` in the server environment to enable `Improve with AI`. Without it, the app continues working normally and shows `"AI unavailable. Your rule-based draft is kept."` when invoked.

## Honest Limitations

- Rule-based extraction relies on explicit requirement keywords and may miss implied obligations.
- PDF files must be pasted as text or converted to `.txt` / `.md` before upload.
- Data is stored locally in this browser (`bidready:v1`); there is no database or real-time multi-user sync.
- The demo company (Brightpath Labs) and its sample evidence records are fictional.
- Marking an opportunity as `Submitted` tracks status locally only and does not transmit files to a funder.
