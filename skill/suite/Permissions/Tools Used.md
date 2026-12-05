# FORM FIELD: Tools Used
Permissions | Tick what the skill needs access to.

## HOW TO FILL (tick 5, leave 1 unticked)
- [x] Terminal / Shell — `npm install`, `npm run dev/build`, seeding scripts
- [x] Read Files — read resumes, CSV/Excel uploads, job files, configs
- [x] Write Files — normalize profiles, persist screening artifacts, `.env.local`
- [ ] Browser — NOT needed; dashboard is served locally, no web automation used
- [x] Network Access — Gemini API + MongoDB Atlas connections, URL profile fetch
- [x] Environment Variables — `MONGODB_URI`, `GEMINI_API_KEY` configuration

## REVIEWER NOTE
If auto-detection differs (e.g. Browser flagged because of URL fetch), correct
it to the above: URL fetching uses server-side network calls, not a browser.
