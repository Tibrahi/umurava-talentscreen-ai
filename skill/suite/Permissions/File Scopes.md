# FORM FIELD: File Scopes
Permissions | "Glob patterns for files/directories the skill touches"

## HOW TO FILL
Add each pattern (type → Add), one per line.

## COPY-PASTE (9 patterns)
app/**
components/**
lib/**
redux/**
public/*
package.json
tsconfig.json
.env.local
SKILL.md

## SCOPE RATIONALE
- `app/**`, `components/**`, `lib/**`, `redux/**` — the skill's own code the
  agent installs, runs and may patch during setup.
- `public/*` — static assets served by the dashboard.
- `package.json`, `tsconfig.json` — install/build configuration.
- `.env.local` — buyer keys (`MONGODB_URI`, `GEMINI_API_KEY`); written once at
  setup, never exfiltrated.
- `SKILL.md` — the skill manifest itself.
- Nothing outside the project tree is touched; no home-directory or system paths.
