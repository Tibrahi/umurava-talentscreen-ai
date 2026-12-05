# FORM FIELD: Extra Details (Recommended)
Anything reviewers and buyers should know that has no other field.

## COPY-PASTE (add as listed details / paragraphs)
Version: 1.0.0 (initial Agensi submission, MIT licensed).

What's included: complete Next.js 15 + TypeScript source (dashboard, jobs,
applicants, screenings), REST APIs, Mongoose models, Gemini two-layer screening
engine with deterministic quota fallback, duplicate detection, validation, and
this SKILL.md with setup + usage instructions.

Roadmap: interview-kit export (per-candidate question sheets), ATS webhooks
(Greenhouse/Lever), screening-run comparison view, multi-language profiles.

Support: open an issue in the repo with your screening ID (last 6 chars), job
title and Top N — include the fallback banner text if one appeared.

Credits: built for the Umurava AI Hackathon by Tuyizere Ibrahim. AI (Gemini 2.0
Flash) writes explanations only — all scores are computed deterministically, and
final hiring decisions stay human.

## REVIEWER SHORTCUTS
- Fastest verify path: `npm install` → add demo `.env.local` → `npm run dev` →
  Jobs → create role → Applicants → paste 3 JSON profiles → Screenings → Run Top 10.
- No seed scripts needed; the UI accepts hand-pasted JSON for instant data.
