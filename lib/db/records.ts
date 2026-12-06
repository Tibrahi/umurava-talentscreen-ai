import { and, count, desc, eq, lt, sql } from "drizzle-orm";
import { getDb } from "./index";
import { applicants, appSettings, jobs, screenings } from "./schema";

type RowData = Record<string, unknown>;
function expose<T extends { id: string; data?: unknown; createdAt: Date; updatedAt?: Date }>(row: T) {
  return { ...(row.data as RowData), _id: row.id, id: row.id, createdAt: row.createdAt, updatedAt: row.updatedAt ?? row.createdAt } as RowData & { _id: string; id: string; createdAt: Date; updatedAt: Date };
}

export async function listApplicants() {
  const rows = await getDb().select().from(applicants).orderBy(desc(applicants.createdAt));
  return rows.map((row) => expose({ ...row, data: row.data }));
}
export async function getApplicant(id: string) {
  const [row] = await getDb().select().from(applicants).where(eq(applicants.id, id)).limit(1);
  return row ? expose({ ...row, data: row.data }) : null;
}
export async function saveApplicant(input: RowData) {
  const email = String(input.email ?? "").trim().toLowerCase();
  if (!email) throw new Error("Email is required");
  const db = getDb();
  const now = new Date();
  const data = { ...input, email };
  const [row] = await db.insert(applicants).values({ email, data }).onConflictDoUpdate({ target: applicants.email, set: { data, updatedAt: now } }).returning();
  return expose({ ...row, data: row.data });
}
export async function saveApplicantsBulk(inputs: RowData[]) {
  if (!inputs.length) return [];
  const rows = inputs.map((input) => {
    const email = String(input.email ?? "").trim().toLowerCase();
    if (!email) throw new Error("Every applicant must have an email address.");
    return { email, data: { ...input, email } };
  });
  return getDb().insert(applicants).values(rows)
    .onConflictDoUpdate({ target: applicants.email, set: { data: sql`excluded.data`, updatedAt: new Date() } })
    .returning({ id: applicants.id });
}
export async function updateApplicant(id: string, input: RowData) {
  const email = String(input.email ?? "").trim().toLowerCase();
  const [row] = await getDb().update(applicants).set({ email, data: { ...input, email }, updatedAt: new Date() }).where(eq(applicants.id, id)).returning();
  return row ? expose({ ...row, data: row.data }) : null;
}
export async function removeApplicant(id: string) {
  const [row] = await getDb().delete(applicants).where(eq(applicants.id, id)).returning({ id: applicants.id });
  return Boolean(row);
}
export async function listJobs() {
  return (await getDb().select().from(jobs).orderBy(desc(jobs.createdAt))).map((row) => expose({ ...row, data: row.data }));
}
export async function getJob(id: string) {
  const [row] = await getDb().select().from(jobs).where(eq(jobs.id, id)).limit(1);
  return row ? expose({ ...row, data: row.data }) : null;
}
export async function saveJob(input: RowData) {
  const [row] = await getDb().insert(jobs).values({ data: input }).returning();
  return expose({ ...row, data: row.data });
}
export async function updateJob(id: string, input: RowData) {
  const [row] = await getDb().update(jobs).set({ data: input, updatedAt: new Date() }).where(eq(jobs.id, id)).returning();
  return row ? expose({ ...row, data: row.data }) : null;
}
export async function removeJob(id: string) {
  const [row] = await getDb().delete(jobs).where(eq(jobs.id, id)).returning({ id: jobs.id });
  return Boolean(row);
}
export async function listScreenings() {
  const staleBefore = new Date(Date.now() - 60 * 60 * 1000);
  await getDb().update(screenings)
    .set({ status: "failed", rankedCandidates: [], updatedAt: new Date() })
    .where(and(eq(screenings.status, "processing"), lt(screenings.updatedAt, staleBefore)));
  return (await getDb().select().from(screenings).orderBy(desc(screenings.createdAt))).map((row) => ({ ...row, _id: row.id }));
}
export async function getScreening(id: string) {
  const [row] = await getDb().select().from(screenings).where(eq(screenings.id, id)).limit(1);
  return row ?? null;
}
export async function createScreening(jobId: string, topN: number) {
  const [row] = await getDb().insert(screenings).values({ jobId, topN, status: "processing" }).returning();
  return row;
}
export async function updateScreeningWork(id: string, work: object) {
  const [row] = await getDb().update(screenings)
    .set({ rankedCandidates: [{ __screeningWork: work }], updatedAt: new Date() })
    .where(eq(screenings.id, id)).returning();
  return row ?? null;
}
export async function finishScreening(id: string, rankedCandidates: Array<Record<string, unknown>>, status: "completed" | "failed" = "completed") {
  const [row] = await getDb().update(screenings).set({ rankedCandidates, status, updatedAt: new Date() }).where(eq(screenings.id, id)).returning();
  return row ? { ...row, _id: row.id } : null;
}

export async function getAiSettings() {
  const [row] = await getDb().select().from(appSettings).where(eq(appSettings.id, 1)).limit(1);
  return row ?? null;
}

export async function saveAiSettings(values: { openrouterKeyEncrypted?: string; openrouterModel?: string }) {
  const db = getDb();
  const [row] = await db.insert(appSettings).values({ id: 1, ...values }).onConflictDoUpdate({ target: appSettings.id, set: { ...values, updatedAt: new Date() } }).returning();
  return row;
}

export async function dashboardCounts() {
  const [jobRows, applicantRows, screeningRows, latestRows] = await Promise.all([
    getDb().select({ total: count() }).from(jobs), getDb().select({ total: count() }).from(applicants), getDb().select({ total: count() }).from(screenings), getDb().select().from(screenings).orderBy(desc(screenings.createdAt)).limit(1),
  ]);
  return { jobs: Number(jobRows[0]?.total ?? 0), applicants: Number(applicantRows[0]?.total ?? 0), screenings: Number(screeningRows[0]?.total ?? 0), latestScreeningAt: latestRows[0]?.createdAt ?? null };
}
