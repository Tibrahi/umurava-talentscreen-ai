import { NextResponse } from "next/server";
import { createScreening, finishScreening, getApplicant, getJob, getScreening, listApplicants, updateScreeningWork } from "@/lib/db/records";
import { evaluateOpenRouterApplicant, prepareOpenRouterScreening, type ApplicantInput, type ScreeningInput, type ScreeningRubric, type ShortlistItem } from "@/lib/screening";
import { readResumeBytes } from "@/lib/storage";
import { PDFParse } from "pdf-parse";

export const runtime = "nodejs";
export const maxDuration = 120;

type JobContext = ScreeningInput["job"];
interface ScreeningWork {
  job: JobContext;
  jobTitle: string;
  applicantIds: string[];
  topN: 10 | 20;
  rubric: ScreeningRubric;
  evaluations: Record<string, ShortlistItem>;
}

function jobContext(job: Record<string, unknown>): JobContext {
  return {
    title: String(job.title ?? ""), description: String(job.description ?? ""),
    requiredSkills: Array.isArray(job.requiredSkills) ? job.requiredSkills as string[] : [],
    minimumExperience: Number(job.minimumExperience ?? 0), education: String(job.education ?? ""),
    location: String(job.location ?? ""), employmentType: String(job.employmentType ?? ""),
  };
}

function readWork(screening: NonNullable<Awaited<ReturnType<typeof getScreening>>>): ScreeningWork {
  const item = screening.rankedCandidates[0] as Record<string, unknown> | undefined;
  const work = item?.__screeningWork;
  if (!work || typeof work !== "object") throw new Error("This screening run has expired. Start a new run.");
  return work as ScreeningWork;
}

async function applicantInput(applicant: Record<string, unknown>): Promise<ApplicantInput> {
  let resumeText = String(applicant.resumeText ?? "").slice(0, 20000);
  if (typeof applicant.resumeStorageKey === "string" && applicant.resumeStorageKey.startsWith("resumes/")) {
    const stored = await readResumeBytes(applicant.resumeStorageKey);
    if (stored.contentType === "application/pdf" || applicant.resumeStorageKey.toLowerCase().endsWith(".pdf")) {
      const parser = new PDFParse({ data: stored.body });
      try { resumeText = (await parser.getText()).text.slice(0, 20000); }
      finally { await parser.destroy(); }
    }
  }
  return {
    _id: String(applicant._id), fullName: String(applicant.fullName ?? ""), email: String(applicant.email ?? ""),
    yearsOfExperience: Number(applicant.yearsOfExperience ?? 0), education: String(applicant.education ?? ""),
    skills: Array.isArray(applicant.skills) ? applicant.skills as string[] : [], summary: String(applicant.summary ?? ""),
    structuredProfile: applicant.structuredProfile as Record<string, unknown>,
    profileData: applicant.profileData as Record<string, unknown>, resumeText,
  };
}

export async function POST(req: Request) {
  let screeningId: string | undefined;
  let action: string | undefined;
  try {
    const body = await req.json() as { action?: string; jobId?: string; topN?: number; applicantIds?: string[]; screeningId?: string; applicantId?: string };
    action = body.action;

    if (action === "start") {
      if (!body.jobId) return NextResponse.json({ message: "Select one job before starting screening." }, { status: 400 });
      const jobRecord = await getJob(body.jobId);
      if (!jobRecord) return NextResponse.json({ message: "Job not found." }, { status: 404 });
      let candidates = await listApplicants();
      candidates = candidates.filter((candidate) => {
        const data = candidate as Record<string, unknown>;
        const appliedJobId = data.appliedJobId ?? data.jobId ?? data.job_id;
        if (typeof appliedJobId === "string") return appliedJobId === body.jobId;
        const appliedJobTitle = data.appliedJobTitle ?? data.jobTitle ?? data.positionApplied ?? data.jobAppliedTo;
        return typeof appliedJobTitle !== "string" || appliedJobTitle.trim().toLowerCase() === String(jobRecord.title ?? "").trim().toLowerCase();
      });
      if (body.applicantIds?.length) candidates = candidates.filter((candidate) => body.applicantIds!.includes(candidate._id));
      if (!candidates.length) return NextResponse.json({ message: "No applicants are available for this job." }, { status: 400 });
      const topN: 10 | 20 = body.topN === 20 ? 20 : 10;
      const job = jobContext(jobRecord);
      const rubric = await prepareOpenRouterScreening(job);
      const screening = await createScreening(body.jobId, topN);
      screeningId = screening.id;
      const work: ScreeningWork = {
        job, jobTitle: job.title, applicantIds: candidates.map((candidate) => candidate._id),
        topN, rubric, evaluations: {},
      };
      await updateScreeningWork(screening.id, work);
      return NextResponse.json({ action: "started", screeningId: screening.id, applicantIds: work.applicantIds, total: work.applicantIds.length, criteria: rubric });
    }

    if (!body.screeningId) return NextResponse.json({ message: "Screening run ID is required." }, { status: 400 });
    screeningId = body.screeningId;
    const screening = await getScreening(screeningId);
    if (!screening) return NextResponse.json({ message: "Screening run not found." }, { status: 404 });
    if (screening.status !== "processing") return NextResponse.json({ message: "This screening run is no longer active. Start a new run." }, { status: 409 });
    const work = readWork(screening);

    if (action === "evaluate") {
      if (!body.applicantId || !work.applicantIds.includes(body.applicantId)) return NextResponse.json({ message: "Applicant is not part of this job screening." }, { status: 400 });
      if (work.evaluations[body.applicantId]) return NextResponse.json({ completed: Object.keys(work.evaluations).length, total: work.applicantIds.length });
      const applicant = await getApplicant(body.applicantId);
      if (!applicant) throw new Error("An applicant in this screening could not be found. No ranking was saved.");
      const evaluation = await evaluateOpenRouterApplicant(work.job, work.rubric, await applicantInput(applicant));
      work.evaluations[body.applicantId] = evaluation;
      await updateScreeningWork(screeningId, work);
      return NextResponse.json({ completed: Object.keys(work.evaluations).length, total: work.applicantIds.length });
    }

    if (action === "finish") {
      if (work.applicantIds.some((id) => !work.evaluations[id])) throw new Error("Screening evaluations are incomplete. No partial ranking was saved; retry the run.");
      const ranked = work.applicantIds.map((id) => work.evaluations[id]!)
        .sort((a, b) => b.matchScore - a.matchScore)
        .slice(0, work.topN)
        .map((candidate, index) => ({ applicantId: candidate.candidateId, rank: index + 1, matchScore: candidate.matchScore, criteria: candidate.criteria, strengths: candidate.strengths, gapsAndRisks: candidate.gapsAndRisks, explanation: candidate.explanation, recommendation: candidate.recommendation, scoredBy: candidate.scoredBy }));
      const updated = await finishScreening(screeningId, ranked);
      return NextResponse.json({ ...updated, criteria: work.rubric, jobTitle: work.jobTitle });
    }

    if (action === "cancel") {
      await finishScreening(screeningId, [], "failed");
      return NextResponse.json({ cancelled: true });
    }
    return NextResponse.json({ message: "Unknown screening action." }, { status: 400 });
  } catch (error) {
    if (screeningId) await finishScreening(screeningId, [], "failed").catch(() => undefined);
    const message = error instanceof Error ? error.message : "Unable to run screening.";
    const status = /timed out|within 45 seconds/i.test(message) ? 504 : 500;
    return NextResponse.json({ message }, { status });
  }
}
