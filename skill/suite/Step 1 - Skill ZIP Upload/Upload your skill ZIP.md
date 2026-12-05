# FORM FIELD: Upload your skill ZIP *
Step: 1 — Skill ZIP Upload | Required | Max 50MB

Your ZIP must contain a SKILL.md file. Fields auto-populate from its frontmatter.

## HOW TO FILL
Upload this file (drag & drop or click to upload):
→ `skill/suite/talentscreen-ai-skill.zip`

## WHAT THE ZIP CONTAINS
- `SKILL.md` at the top level (frontmatter: name, description, version,
  author, license, tags, categories, requires, compatibility) — this is what
  Agensi reads to auto-populate Skill Name, Summary, Description, Tags and
  Requires. If a field mis-fills, correct it with the matching file in this suite.
- Full Umurava TalentScreen AI source: `app/`, `components/`, `lib/`,
  `redux/`, `public/`, `package.json`, `tsconfig.json`, configs, `README.md`.
- Excluded: `node_modules/`, `.git/`, `.next/`, this `skill/suite/` folder
  (seller paperwork, not part of the buyer package).

## AFTER UPLOAD — VERIFY
1. "No file chosen" changes to the ZIP filename.
2. Skill Name / Summary / Description pre-fill from frontmatter.
3. Permissions section pre-fills — review against `Permissions/*.md` and adjust.
4. If the ZIP is rejected, confirm `SKILL.md` is at the archive root
   (it is — verified at build time, see build log in this folder).
