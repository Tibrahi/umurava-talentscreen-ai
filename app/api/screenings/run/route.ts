import { NextResponse } from "next/server";
import { createScreening, finishScreening, getJob, listApplicants } from "@/lib/db/records";
import { runOpenRouterScreening } from "@/lib/screening";
import { readResumeBytes } from "@/lib/storage";
import { PDFParse } from "pdf-parse";

export const runtime = "nodejs";
export const maxDuration = 300;
export async function POST(req: Request) {
  let screeningId: string | undefined;
  try {
    const body = await req.json() as { jobId?: string; topN?: number; applicantIds?: string[] };
    if (!body.jobId || typeof body.jobId !== "string") {
      return NextResponse.json({ message: "Select one job before starting a screening." }, { status: 400 });
    }
    const job = await getJob(body.jobId);
    if (!job) return NextResponse.json({ message: "Job not found." }, { status: 404 });
    let candidates = await listApplicants();
    // Honor an applicant's recorded application target when one is present.
    candidates = candidates.filter((item) => {
      const data = item as Record<string, unknown>;
      const appliedJobId = data.appliedJobId ?? data.jobId ?? data.job_id;
      return typeof appliedJobId !== "string" || appliedJobId === body.jobId;
    });
    if (body.applicantIds?.length) candidates = candidates.filter((item) => body.applicantIds?.includes(item._id));
    if (!candidates.length) return NextResponse.json({ message: "No applicants available for screening." }, { status: 400 });
    const topN = body.topN === 20 ? 20 : 10;
    const screening = await createScreening(job.id, topN);
    screeningId = screening.id;
    const input = {
      job: { title: String(job.title ?? ""), description: String(job.description ?? ""), requiredSkills: (job.requiredSkills as string[]) ?? [], minimumExperience: Number(job.minimumExperience ?? 0), education: String(job.education ?? "") },
      applicants: await Promise.all(candidates.map(async (a) => {
        let resumeText = String(a.resumeText ?? "").slice(0, 20000);
        if (typeof a.resumeStorageKey === "string" && a.resumeStorageKey.startsWith("resumes/")) {
          const stored = await readResumeBytes(a.resumeStorageKey);
          if (stored.contentType === "application/pdf" || a.resumeStorageKey.toLowerCase().endsWith(".pdf")) {
            const parser = new PDFParse({ data: stored.body });
            try { resumeText = (await parser.getText()).text.slice(0, 20000); }
            finally { await parser.destroy(); }
          }
        }
        return { _id: a._id, fullName: String(a.fullName ?? ""), email: String(a.email ?? ""), yearsOfExperience: Number(a.yearsOfExperience ?? 0), education: String(a.education ?? ""), skills: (a.skills as string[]) ?? [], summary: String(a.summary ?? ""), structuredProfile: a.structuredProfile as Record<string, unknown>, profileData: a.profileData as Record<string, unknown>, resumeText };
      })),
      topN: topN as 10 | 20,
    };
    const result = await runOpenRouterScreening(input);
    const ranked = result.shortlist.map((candidate) => ({
      applicantId: candidate.candidateId,
      rank: candidate.rank,
      matchScore: candidate.matchScore,
      criteria: candidate.criteria,
      strengths: candidate.strengths,
      gapsAndRisks: candidate.gapsAndRisks,
      explanation: candidate.explanation,
      recommendation: candidate.recommendation,
      scoredBy: candidate.scoredBy,
    }));
    const updated = await finishScreening(screening.id, ranked);
    return NextResponse.json({ ...updated, criteria: result.criteria, jobTitle: String(job.title ?? "") });
  } catch (error) {
    if (screeningId) await finishScreening(screeningId, [], "failed").catch(() => undefined);
    const message = error instanceof Error ? error.message : "Unable to run screening.";
    const status = message.toLowerCase().includes("timed out") ? 504 : 500;
    return NextResponse.json({ message }, { status });
  }
}
