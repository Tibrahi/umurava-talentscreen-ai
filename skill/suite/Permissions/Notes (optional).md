# FORM FIELD: Notes (optional)
Permissions | "Explain why these permissions are needed"

## COPY-PASTE
Terminal + file access install and run the Next.js app locally. Network access
calls only two buyer-keyed services: Gemini (AI narratives) and MongoDB Atlas
(data storage). Environment variables hold those two keys. File scopes stay
inside the project folder — the skill never reads or writes outside it, never
touches personal files, and sends no data anywhere except the buyer's own
Gemini/Atlas accounts.

## TRUST & SAFETY EFFECT
Pairs with "Needs access to" logos so reviewers see a least-privilege,
no-surprise permission set: local-first, two keyed APIs, project-scoped files.
