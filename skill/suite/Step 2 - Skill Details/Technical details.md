# FORM FIELD: Technical details
Step: 2 — Skill Details | For developers: frameworks, files and setup | Max 1500 chars
Shown closed on your listing.

## COPY-PASTE (verified under 1500 chars — exact count checked at build)
Next.js 15 + React 18 + TypeScript + Tailwind + Redux Toolkit/RTK Query + Mongoose (MongoDB 7/Atlas) + Gemini 2.0 Flash. AI: lib/gemini.ts (deterministic 40/30/15/15 scorer + Gemini narrative writer + quota fallback). Ingest: lib/normalize-applicant.ts (JSON/CSV/Excel/PDF/URL to structuredProfile), lib/duplicate-detection.ts, lib/validation.ts. Models: lib/models/{applicant,job,screening-result}.ts. APIs: app/api/{jobs,applicants,applicants/bulk,applicants/upload-resumes,screenings/run,dashboard/summary}. UI: app/(platform)/{dashboard,jobs,applicants,screenings}. Setup: npm install; set MONGODB_URI + GEMINI_API_KEY in .env.local; npm run dev -> localhost:3000. Deploy: Vercel + Atlas.

## WHAT THIS COVERS
Frameworks, key files, API map, setup, deploy — everything a developer needs to
evaluate the package before installing.
