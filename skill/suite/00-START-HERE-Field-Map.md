# START HERE — Agensi "New Skill" Field Map
Skill: TalentScreen AI Resume Ranker & Shortlister (whole-system submission)
Author: Tuyizere Ibrahim | Date: 2026-12-04

Every file in `skill/suite/` is named after its Agensi form input label,
so you can open the file and paste/upload/select straight into the form.
Work top to bottom, Step 1 → Submit.

## How to use this suite
1. Open the Agensi "New skill" draft.
2. For each row below, open the file, copy the COPY-PASTE block (or upload
   the referenced asset), and fill the matching form field.
3. Character limits were verified — see counts inside each file.

## Field map

| Step | Form field (label) | File |
|------|--------------------|------|
| 1 | Upload your skill ZIP * | `Step 1 - Skill ZIP Upload/Upload your skill ZIP.md` → upload `talentscreen-ai-skill.zip` |
| 1 | Agensi tools (Optional) | `Step 1 - Skill ZIP Upload/Agensi tools.md` → keep "None yet" |
| 2 | Skill logo | `Step 2 - Skill Details/Skill logo.md` + asset `Skill logo-512x512.svg` |
| 2 | Screenshots (optional) | `Step 2 - Skill Details/Screenshots (optional).md` |
| 2 | Demo video (optional) | `Step 2 - Skill Details/Demo video (optional).md` |
| 2 | Or paste a YouTube or Loom link | `Step 2 - Skill Details/Or paste a YouTube or Loom link.md` |
| 2 | Skill Name * | `Step 2 - Skill Details/Skill Name.md` |
| 2 | Summary * | `Step 2 - Skill Details/Summary.md` |
| 2 | What it does * | `Step 2 - Skill Details/What it does.md` |
| 2 | Who it's for | `Step 2 - Skill Details/Who it's for.md` |
| 2 | Full Description * | `Step 2 - Skill Details/Full Description.md` |
| 2 | Technical details | `Step 2 - Skill Details/Technical details.md` |
| 3 | The request (what the buyer types) | `Step 3 - See it in action (demo)/The request (what the buyer types).md` |
| 3 | The result (what your agent delivers) | `Step 3 - See it in action (demo)/The result (what your agent delivers).md` |
| 4 | Compatibility Note | `Step 4 - Compatibility/Compatibility Note.md` |
| 5 | Pricing Model * | `Step 5 - Pricing/Pricing Model.md` |
| — | Tags, Categories, Usecases | `Tags, Categories, Usecases/Tags, Categories, Usecases.md` |
| — | Requires | `Permissions/Requires.md` |
| — | Optional | `Permissions/Optional.md` |
| — | Note for buyers (optional) | `Permissions/Note for buyers (optional).md` |
| — | Tools Used | `Permissions/Tools Used.md` |
| — | Needs access to | `Permissions/Needs access to.md` |
| — | Other tool | `Permissions/Other tool.md` |
| — | File Scopes | `Permissions/File Scopes.md` |
| — | Notes (optional) | `Permissions/Notes (optional).md` |
| — | Extra Details | `Extra Details/Extra Details.md` |
| — | FAQ | `FAQ/FAQ.md` |
| — | Submit for Review | `Submit for Review/Submit for Review.md` |

## Skill package (the actual upload)
- `SKILL.md` — the SKILL.md-standard file with frontmatter (auto-populates
  Skill Name, Summary, Description, Tags, Requires on ZIP upload).
- `talentscreen-ai-skill.zip` — ready-to-upload ZIP (SKILL.md at top level,
  full Next.js source, no node_modules, well under the 50 MB limit).

## Scope covered (whole system, all pages)
Dashboard (Recruiter Command Center) · Jobs · Applicants (JSON/CSV/Excel/PDF/URL
ingest + dedup) · Screenings (Gemini Top 10/20 + fallback) · APIs
(`/api/jobs`, `/api/applicants`, `/api/screenings/run`, `/api/dashboard/summary`)
· AI engine (`lib/gemini.ts` two-layer scorer) · MongoDB models.
