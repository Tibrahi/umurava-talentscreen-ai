---
name: talentscreen-ai-resume-ranker-shortlister
title: TalentScreen AI Resume Ranker & Shortlister
summary: Screen hundreds of resumes in seconds: ingest PDF, CSV, Excel and JSON, score every candidate against any job with explainable Gemini AI, and get a ranked Top 10/20 shortlist with strengths, gaps and reasoning.
description: AI-powered talent screening for modern recruitment teams. Ingest candidates from PDF resumes, CSV, Excel, JSON and URLs into normalized talent profiles, score each applicant 0-100 against job requirements with a deterministic engine plus Gemini 2.0 Flash narratives, and review ranked Top 10/20 shortlists with strengths, gaps, explanations and hire recommendations on a recruiter dashboard.
version: 1.0.0
author: Tuyizere Ibrahim
license: MIT
tags: [resume-screening, resume-ranker, shortlister, ats, recruitment, hr-tech, talent-acquisition, applicant-tracking, gemini-ai, explainable-ai, ai-ranking, bulk-import, csv-excel-pdf, duplicate-detection, job-matching, nextjs, hiring, shortlist]
categories: [HR & Recruiting, Productivity, AI & Data]
usecases: [High-volume resume screening, Ranked candidate shortlists (Top 10 / Top 20), Explainable hiring decisions with reasoning, Bulk resume import and duplicate cleanup, Job-candidate skill matching]
pricing: free
requires: [Node.js 18+, MongoDB 7+ or free MongoDB Atlas account (MONGODB_URI), Google AI Studio account + Gemini API key (GEMINI_API_KEY), Modern desktop browser (Chrome or Edge recommended)]
compatibility: Works with any SKILL.md-compatible agent (Claude Code, Codex CLI, Cursor, VS Code Copilot, Gemini CLI, +27 more). Requires Node.js 18+, MongoDB 7+/Atlas, Gemini API key.
---

# TalentScreen AI Resume Ranker & Shortlister

AI-powered talent screening and shortlisting. An agent (or human) using this
skill can set up the full system, ingest candidates from any common format,
run explainable AI screening against any job, and deliver ranked shortlists.

## When to use this skill

Use it when the user wants to: screen resumes, rank applicants, build a
shortlist, compare candidates for a role, import/clean candidate data
(CSV/Excel/PDF/JSON), or explain why candidates fit (or don't fit) a job.

Example invocations:

- "Screen all my applicants for the Senior Backend Engineer role and give me
  a ranked Top 10 with scores and reasoning."
- "Import this candidate CSV, remove duplicates, and shortlist the Top 20."
- "Compare my 5 finalists side by side with scores, strengths and risks."

## Setup (agent instructions)

1. `npm install`
2. Create `.env.local` with:
   - `MONGODB_URI` — local MongoDB 7+ or Atlas connection string.
   - `GEMINI_API_KEY` — Google AI Studio key (Gemini 2.0 Flash).
3. `npm run dev` → app at `http://localhost:3000` (redirects to `/dashboard`).
4. Verify: create a Job → add 2+ Applicants (paste JSON) → run a Screening.

Deploy: frontend + API on Vercel, database on MongoDB Atlas, keys as
environment variables. Never commit `.env.local`.

## End-to-end workflow

1. **Jobs (`/jobs`, `POST /api/jobs`).** Create the role: title, description,
   `requiredSkills[]`, `minimumExperience` (years), education, location,
   employment type. A `.txt`/`.md` JD file can auto-fill the description.
2. **Applicants (`/applicants`).** Ingest via JSON paste, CSV (`papaparse`),
   Excel (`xlsx` sheet 1 → JSON), bulk PDF resumes
   (`POST /api/applicants/upload-resumes`), or profile URL fetch. All inputs
   normalize to `structuredProfile` (see `lib/normalize-applicant.ts`).
   Duplicates are similarity-scored and mergeable (`lib/duplicate-detection.ts`).
3. **Screenings (`/screenings`, `POST /api/screenings/run`
   `{ jobId, topN: 10 | 20, applicantIds? }`).** Runs the two-layer engine
   (`lib/gemini.ts`): Layer 1 deterministically scores skills 40 / experience 30
   / education 15 / completeness 15 with alias-aware skill matching
   (JS→JavaScript, k8s→Kubernetes…) and date-derived experience years; Layer 2
   (Gemini 2.0 Flash, temperature 0.15) writes explanation/strengths/gaps only.
   On quota failure the identical-weight template fallback runs instead.
4. **Dashboard (`/dashboard`, `GET /api/dashboard/summary`).** Review metrics,
   latest runs, shortlisted vs unshortlisted with match scores, and open any
   candidate deep-dive (score ring, sub-scores, matched/missing skills,
   Strongly Recommend → Do Not Recommend verdict).

## Scoring contract (must not be altered by narration)

- Skills 40 = matched required skills / total required (alias-aware).
- Experience 30 = min(calculatedYears / minimumExperience, 1) × 30;
  0 when no experience data at all.
- Education 15 = 15 on requirement/keyword match, 5 on any-education fallback,
  5 on certifications-only, else 0.
- Completeness 15 = 15/10/5/0 for 4/3/2/<2 filled sections
  (skills, experience, education, bio+headline).
- Recommendation: 85–100 Strongly Recommend · 70–84 Recommend ·
  50–69 Consider · 0–49 Do Not Recommend.
- Missing data scores zero. Never infer skills, years, or degrees.

## Key files

- `lib/gemini.ts` — screening engine (scorer + narrative writer + fallback).
- `lib/normalize-applicant.ts` — every-format → `structuredProfile` normalizer.
- `lib/duplicate-detection.ts` — similarity + merge logic.
- `lib/validation.ts` — profile validation and data-loss detection.
- `lib/models/{applicant,job,screening-result}.ts` — Mongoose schemas.
- `lib/talent-profile/transform.ts` — strict Talent Profile engine
  (`POST /api/applicants?strictProfile=1`).
- `app/api/*` — jobs, applicants (+bulk, +upload-resumes, +migrate),
  screenings/run, dashboard/summary, talent-profile/transform.
- `app/(platform)/*` — dashboard, jobs, applicants, screenings UI.
- `redux/services/api.ts` — RTK Query data layer.

## Safety & transparency rules

- Only use explicitly provided profile data; cite the source field.
- Missing data = zero, never a guess.
- Gemini may write narrative only — it must never change a score.
- Keep hiring decisions human-led; present AI output as recommendation.
- Candidate PII stays in the buyer's own MongoDB/Gemini accounts.

## Known limitations

Complex/scanned PDF layouts may parse incompletely; scoring follows input
quality; no live external verification (LinkedIn etc.); AI narratives need
Gemini quota (fallback otherwise); English profiles work best.
