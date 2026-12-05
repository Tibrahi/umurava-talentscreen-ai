# FORM FIELD: What it does *
Step: 2 — Skill Details | 3 to 6 items, plain words, each starts with a verb

## HOW TO FILL
Click "Add a feature" 6 times and paste one item per feature, in order:

## COPY-PASTE (6 features)
1. Ingests candidates from PDF resumes, CSV, Excel, JSON and profile URLs into one normalized talent profile
2. Scores every applicant 0–100 against the job's skills, experience, education and profile completeness
3. Ranks applicants into an explainable Top 10 / Top 20 shortlist with strengths, gaps and hire recommendations
4. Detects and merges duplicate candidates across bulk uploads with similarity scoring
5. Gives recruiters a live dashboard with match scores, ranked shortlists and candidate deep-dives
6. Falls back to deterministic scoring when the Gemini quota is exhausted, so screening never blocks

## COVERAGE CHECK (whole system)
1 → Applicants page ingest + `normalize-applicant.ts` · 2 → `gemini.ts` Layer 1
scorer (40/30/15/15) · 3 → Screenings page + `screenings/run` API · 4 →
`duplicate-detection.ts` · 5 → Dashboard page · 6 → quota fallback path.
