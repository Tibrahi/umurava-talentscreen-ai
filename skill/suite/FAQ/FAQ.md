# FORM FIELD: FAQ (Recommended)
Add each Q&A. The first three answer the listing's auto-questions
("What does … do?" / "Which AI agents support …?" / "How do I use …?").

## COPY-PASTE (8 Q&A)

### 1. What does TalentScreen AI Resume Ranker & Shortlister do?
It turns messy applicant sources — PDF resumes, CSV/Excel exports, JSON, profile
URLs — into normalized talent profiles, scores each one 0–100 against your job
(skills 40, experience 30, education 15, completeness 15), and returns a ranked
Top 10/20 shortlist where every candidate carries strengths, gaps/risks, an
explanation and a Strongly Recommend → Do Not Recommend verdict.

### 2. Which AI agents support this skill?
Any agent following the open SKILL.md standard: Claude Code, Codex CLI, Cursor,
VS Code Copilot, Gemini CLI and 27+ more. It was built and tested with Claude
Code, Cursor and Copilot. The skill itself runs Gemini 2.0 Flash for screening
narratives under your own API key.

### 3. How do I use this skill?
Install and run it locally, then ask your agent to drive it: 1) `npm install`;
2) add `MONGODB_URI` + `GEMINI_API_KEY` to `.env.local`; 3) `npm run dev` →
http://localhost:3000; 4) create a job → import applicants → run screening →
review the ranked shortlist. Or tell your agent: "Set up TalentScreen AI and
screen my applicants for <role>."

### 4. What happens if my Gemini quota runs out mid-screening?
Screening still completes. The deterministic scorer always computes the real
numbers first, so on quota/rate-limit errors the skill switches to an
identical-weight template fallback (labeled `deterministic+fallback`) instead of
AI-written narratives. Scores stay accurate; only the prose style changes.

### 5. Can the AI invent skills or experience to boost a candidate?
No — by architecture. Layer 1 (TypeScript) computes all scores from structured
profile data; Layer 2 (Gemini) is prompt-forbidden from changing numbers or
adding unlisted facts, and missing data scores zero. Every strength must cite
its source field, every gap names the missing requirement.

### 6. How are duplicates handled in bulk imports?
Each import is similarity-scored (exact email = definite duplicate; plus
Levenshtein name match, phone, skill overlap and full-profile comparison at a
0.7 threshold). Duplicates are badged, grouped, and mergeable in one click with
experience/education/skill union — the primary email is always kept.

### 7. Do I need MongoDB, or can I use a file instead?
MongoDB is required (local 7+ or a free Atlas cluster). Jobs, applicants and
every screening run persist there so shortlists are re-runnable and auditable.
There is no file-mode fallback — but Atlas setup takes ~5 minutes and the
dashboard shows actionable errors if the connection string is missing.

### 8. Is my candidate data private?
Yes. The app runs on your machine; data goes only to your own MongoDB and your
own Gemini API calls. The skill phones home to nothing, includes no trackers,
and requests no Agensi metered tools — per-use tool charges are $0.
