# FORM FIELD: Demo video (optional)
Step: 2 — Skill Details | MP4 or WebM up to 50MB
"A short walkthrough of your skill in action." A 30-second demo doubles conversion.

## DONE — VIDEO ALREADY CREATED, JUST UPLOAD IT
File: `Demo video (optional).webm` in this folder.
Specs: 30 seconds · 1280×720 · 12 fps · WebM (VP8) · 8.4 MB (limit 50 MB) ·
no audio, burned-in captions. Verified: EBML walk-back (360/360 blocks,
6 clusters, keyframe-first), 3/3 sample frames decode, all 5 scenes visually
inspected.
HOW TO FILL: upload that file via drag & drop or click. Then ALSO paste the
link version (see "Or paste a YouTube or Loom link" file) — use
`Demo video-thumbnail.png` (results-table frame) as the YouTube/Loom cover.

NOTE ON PROVENANCE: this is a UI-faithful animated render (every screen,
label and score mirrors the real codebase strings/layouts), produced because
no live MongoDB/Gemini environment was available here. To replace it with a
live screen capture later, record the 30-second script below at 1080p and
re-upload — no other form field changes.

REGENERATE/EDIT: run `Demo video (optional)-source.py` (stdlib + PIL + numpy
only, no ffmpeg needed):
`python3 "Demo video (optional)-source.py"` → writes `out.webm` + poster +
QA frames to /tmp/demovid. Set `Q=60` (smaller) or `Q=75` (sharper) to retune.

## 30-SECOND SCRIPT (timestamps)
- 0:00–0:05 — Dashboard: "Hundreds of applicants. One command center."
  Show metrics + latest screening activity.
- 0:05–0:12 — Applicants: drag-drop a CSV + two PDF resumes; rows appear with
  Structured badges. "Ingest PDF, CSV, Excel, JSON or URL in seconds."
- 0:12–0:18 — Jobs → Screenings: select "Senior Backend Engineer", toggle Top 10,
  click Run Screening; shimmer "Gemini is analyzing…". "Score every candidate
  against the role."
- 0:18–0:26 — Results: ranked shortlist with score badges; open rank #1 insight —
  strengths, gaps, recommendation. "Ranked shortlist — every score explained."
- 0:26–0:30 — End card: skill name + "Free · Works with your AI agent".

## RECORDING CHECKLIST
- Seed demo data first; use a fresh screening run so the shimmer + results show.
- 1080p, 30fps, cursor highlighted; keep under 50MB (2–4 Mbps bitrate).
- No real candidate PII — demo names/emails only.
