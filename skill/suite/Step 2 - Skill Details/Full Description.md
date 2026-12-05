# FORM FIELD: Full Description *
Step: 2 — Skill Details | Paste into the Write tab (Markdown supported)
Order: problem → How it works → Frameworks & tools → Why this beats prompting
it yourself → Use cases → Known limitations.

---

## COPY-PASTE EVERYTHING BELOW THIS LINE

Recruiters drown in applications. One backend role pulls hundreds of PDF
resumes, spreadsheet exports and JSON talent-pool dumps — all in different
formats, all needing comparison against the same job requirements. Manual
screening takes days, varies by reviewer, and produces shortlists nobody can
explain. TalentScreen AI ends that: it ingests every format into one normalized
talent profile, scores each candidate 0–100 against the job with explainable
Gemini AI, and returns a ranked Top 10/20 shortlist where every score carries
its reasoning. AI supports the decision — the human still makes it.

## How it works

1. **Define the job (Jobs page).** Create a role with title, description,
   required skills, minimum experience, education, location and employment type
   — or upload the JD as `.txt`/`.md` to auto-fill the description.
2. **Ingest candidates (Applicants page).** Paste JSON, drag-drop CSV/Excel,
   bulk-upload PDF resumes, or fetch a profile URL. Every input is normalized
   into a canonical `structuredProfile` (skills with levels, dated experience,
   education, certifications, projects, languages, availability, social links).
   Duplicates are detected by similarity scoring and merged in one click.
3. **Run AI screening (Screenings page).** Pick the job, toggle Top 10 or Top 20,
   click Run. A deterministic TypeScript scorer computes every number first —
   skills 40, experience 30, education 15, completeness 15 — then Gemini 2.0
   Flash writes the evidence-based narrative (explanation, strengths,
   gaps/risks) without ever touching the numbers.
4. **Review and decide (Dashboard).** The Recruiter Command Center shows live
   metrics, latest screening runs, and shortlisted vs unshortlisted candidates
   with match scores. Open any candidate for the deep-dive: score ring,
   sub-score bars, matched vs missing skills, and a Strongly Recommend →
   Do Not Recommend verdict.

## Frameworks & tools

Next.js 15, React 18, TypeScript, Tailwind CSS, Redux Toolkit + RTK Query,
Mongoose on MongoDB 7/Atlas, Google Gemini 2.0 Flash, PapaParse (CSV),
xlsx (Excel), pdf-parse (resumes). REST APIs for jobs, applicants
(single/bulk/resume-upload), screening runs and dashboard metrics.

## Why this beats prompting it yourself

- **Two-layer anti-hallucination design.** The deterministic scorer is the source
  of truth — Gemini only colors the narrative and is prompt-forbidden from
  inventing or changing any score, skill, or year of experience.
- **Missing data scores zero.** No assumptions, no gap-filling; every strength
  and gap cites the profile field it came from.
- **Alias-aware matching.** `JS` matches `JavaScript`, `k8s` matches
  `Kubernetes`, `pg` matches `PostgreSQL` — plus keyword-level education
  matching and date-derived experience years calculated from work history.
- **Never blocked by quota.** If the Gemini API fails or rate-limits, an
  identical-weight template fallback produces the shortlist, clearly labeled.
- **Persistent and re-runnable.** Jobs, applicants and every screening run live
  in MongoDB — re-run Top 10 vs Top 20, compare runs, audit later.
- **Dedup built in.** Levenshtein + email/phone/skill/profile similarity with
  merge keeps bulk imports clean — something a bare prompt can never do.

## Use cases

- Graduate and high-volume screening: 500 applicants → defensible Top 20.
- Agency shortlists: one import, one run, one client-ready ranked table.
- Startup hiring sprints: founder screens a weekend's applications in minutes.
- Audit-ready panels: every shortlist ships with per-candidate reasoning.

## Known limitations

- PDF parsing can miss heavily designed or scanned resume layouts.
- Scoring quality follows input quality — thin profiles score thinly.
- No live external verification (e.g. LinkedIn employment checks).
- AI narratives need a Gemini API key with quota; without it you get accurate
  deterministic scores with template explanations.
- English-language profiles perform best; salary/visa logic is out of scope.

---

## END OF COPY-PASTE
