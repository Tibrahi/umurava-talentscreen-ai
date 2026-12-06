import { and, count, desc, eq, inArray, lt } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { applicants, jobs, screenings } from "@/lib/db/schema";

type RankedCandidate = Record<string, unknown> & { applicantId?: string; rank?: number };

export async function getDashboardOverview() {
  const db = getDb();
  await db.update(screenings)
    .set({ status: "failed", updatedAt: new Date() })
    .where(and(eq(screenings.status, "processing"), lt(screenings.updatedAt, new Date(Date.now() - 7 * 60 * 1000))));

  const [jobCounts, applicantCounts, screeningCounts, recentRuns, completedRuns] = await Promise.all([
    db.select({ total: count() }).from(jobs),
    db.select({ total: count() }).from(applicants),
    db.select({ total: count() }).from(screenings),
    db.select({ id: screenings.id, jobId: screenings.jobId, topN: screenings.topN, status: screenings.status, createdAt: screenings.createdAt })
      .from(screenings).orderBy(desc(screenings.createdAt)).limit(5),
    db.select({ id: screenings.id, jobId: screenings.jobId, rankedCandidates: screenings.rankedCandidates })
      .from(screenings).where(eq(screenings.status, "completed")).orderBy(desc(screenings.createdAt)).limit(1),
  ]);

  const latest = completedRuns[0];
  const ranked = ((latest?.rankedCandidates ?? []) as RankedCandidate[])
    .filter((candidate) => typeof candidate.applicantId === "string")
    .sort((a, b) => Number(a.rank ?? 0) - Number(b.rank ?? 0))
    .slice(0, 5);
  const applicantIds = ranked.map((candidate) => candidate.applicantId as string);
  const jobIds = [...new Set([...recentRuns.map((run) => run.jobId), ...(latest ? [latest.jobId] : [])])];
  const [applicantRows, jobRows] = await Promise.all([
    applicantIds.length ? db.select({ id: applicants.id, data: applicants.data }).from(applicants).where(inArray(applicants.id, applicantIds)) : Promise.resolve([]),
    jobIds.length ? db.select({ id: jobs.id, data: jobs.data }).from(jobs).where(inArray(jobs.id, jobIds)) : Promise.resolve([]),
  ]);
  const applicantById = new Map(applicantRows.map((row) => [row.id, row.data]));
  const jobTitleById = new Map(jobRows.map((row) => [row.id, String((row.data as Record<string, unknown>).title ?? "Job") ]));

  return {
    counts: {
      jobs: Number(jobCounts[0]?.total ?? 0),
      applicants: Number(applicantCounts[0]?.total ?? 0),
      screenings: Number(screeningCounts[0]?.total ?? 0),
    },
    recentRuns: recentRuns.map((run) => ({ ...run, jobTitle: jobTitleById.get(run.jobId) ?? "Job" })),
    shortlisted: ranked.flatMap((insight) => {
      const candidate = applicantById.get(insight.applicantId as string);
      return candidate ? [{ ...candidate, _id: insight.applicantId, insight }] : [];
    }),
    latestScreeningJobTitle: latest ? jobTitleById.get(latest.jobId) ?? "Job" : null,
  };
}
