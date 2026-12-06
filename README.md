# Umurava TalentScreen AI

Recruiting workspace for applicant intake, job management, evidence-based screening, and shortlist review. The application uses Next.js App Router, Neon-hosted PostgreSQL, S3-compatible object storage, and an administrator-selected OpenRouter model.

## Stack

- Next.js 15 App Router and TypeScript
- PostgreSQL through Neon and Drizzle ORM
- S3-compatible storage for original resume files
- OpenRouter chat completions for job-specific AI screening and explanations
- Local PDF text extraction with the open-source `pdf-parse` package
- Signed HTTP-only sessions with server-side role checks

Each screening run targets one selected job. The configured OpenRouter model creates that job's evaluation criteria and weights, then scores each applicant against the same rubric. The report shows criterion ratings, weights, reasoning, profile evidence, and specific gaps; the overall score is the weighted average. Screening requires a configured OpenRouter model. If a provider request fails or returns incomplete results, the run is marked failed and no partial ranking is saved.

## Setup

1. Install dependencies with `npm ci`.
2. Copy `.env.example` to `.env.local` and set `DATABASE_URL`, `SESSION_SECRET`, `SETTINGS_ENCRYPTION_KEY`, and the S3 credentials.
3. Create a Neon PostgreSQL database and set its pooled connection string as `DATABASE_URL`.
4. Apply the checked-in PostgreSQL migration and verify the connection:

```bash
npm run db:setup
```

5. Start the app with `npm run dev`, then open `/register`. The first account is an administrator; `ADMIN_EMAIL` also grants administrator access when it matches the registering email.
6. In **AI settings**, paste an OpenRouter key, discover available models, search by model name or ID, choose a free or paid model, and save. The list shows five models at a time. The key is encrypted before it is stored in PostgreSQL.
7. Open **Profile** to edit account details and upload a cover image or profile photo to S3.

## PostgreSQL commands

| Command | Use |
| --- | --- |
| `npm run db:setup` | Apply the checked-in migration, then verify the connection and required tables |
| `npm run db:push` | Apply the Drizzle schema directly to the configured PostgreSQL database |
| `npm run db:check` | Verify the PostgreSQL connection and required application tables |
| `npm run db:generate` | Generate a SQL migration from schema changes |
| `npm run db:migrate` | Apply generated SQL migrations |
| `npm run db:studio` | Open Drizzle Studio for the configured database |

Use the checked-in initial migration with `db:setup`. For later schema changes, generate and review migrations, then use `db:migrate`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | Neon PostgreSQL connection string; use the pooled Neon URL for serverless deployment |
| `SESSION_SECRET` | Yes | At least 32 characters; signs authentication cookies |
| `SETTINGS_ENCRYPTION_KEY` | Yes | Separate secret used to encrypt the OpenRouter key at rest |
| `S3_BUCKET` | Yes for resume and profile images | Destination bucket |
| `S3_REGION` | Yes for resume and profile images | AWS or compatible region |
| `S3_ACCESS_KEY_ID` | Yes for resume and profile images | S3 credentials |
| `S3_SECRET_ACCESS_KEY` | Yes for resume and profile images | S3 credentials |
| `S3_ENDPOINT` | No | Custom endpoint for an S3-compatible provider such as R2 or MinIO |
| `ADMIN_EMAIL` | No | Email address granted administrator role on registration |
| `APP_URL` | No | Application URL sent as OpenRouter request metadata |

## Authentication and administration

Registration and sign-in are available at `/register` and `/sign-in`. Passwords are hashed with bcrypt. Sessions are signed, HTTP-only, SameSite cookies. Application APIs require a valid session, and OpenRouter credential/model administration is administrator-only.

## Resume extraction and storage

PDFs are validated, uploaded to the configured S3 bucket, then parsed locally using `pdf-parse`. Extraction does not call a paid document processing API. Uploads require an S3 configuration and are limited to 15 MB per PDF.

## Verification

```bash
npm run typecheck
npm run lint
npm run build
npm run db:check
```

`db:check` verifies a live Neon connection only when a valid `DATABASE_URL` is present. OpenRouter model discovery and S3 uploads likewise require administrator credentials and S3 settings.

## Sample hiring data

Five form-compatible sample job descriptions and 1,000 synthetic applicants (200 per role) are available under [`testing/`](testing/README.md). Upload the CSV or workbook through the Applicants page and create the corresponding jobs using the markdown descriptions. These fictional records are not inserted automatically.
