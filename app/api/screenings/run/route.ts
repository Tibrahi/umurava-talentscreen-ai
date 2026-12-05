import { NextResponse } from "next/server";
import { createScreening, finishScreening, getJob, listApplicants } from "@/lib/db/records";
import { runOpenRouterScreening } from "@/lib/screening";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const body = await req.json() as { jobId: string; topN: 10 | 20; applicantIds?: string[] };
    const job = await getJob(body.jobId);
    if (!job) return NextResponse.json({ message: "Job not found." }, { status: 404 });
    let candidates = await listApplicants();
    if (body.applicantIds?.length) candidates = candidates.filter((item) => body.applicantIds?.includes(item._id));
    if (!candidates.length) return NextResponse.json({ message: "No applicants available for screening." }, { status: 400 });
    const screening = await createScreening(job.id, body.topN === 20 ? 20 : 10);
    const input = {
      job: { title: String(job.title ?? ""), description: String(job.description ?? ""), requiredSkills: (job.requiredSkills as string[]) ?? [], minimumExperience: Number(job.minimumExperience ?? 0), education: String(job.education ?? "") },
      applicants: candidates.map((a) => ({ _id: a._id, fullName: String(a.fullName ?? ""), email: String(a.email ?? ""), yearsOfExperience: Number(a.yearsOfExperience ?? 0), education: String(a.education ?? ""), skills: (a.skills as string[]) ?? [], summary: String(a.summary ?? ""), structuredProfile: a.structuredProfile as Record<string, unknown>, profileData: a.profileData as Record<string, unknown> })),
      topN: body.topN === 20 ? 20 as const : 10 as const,
    };
    const result = await runOpenRouterScreening(input);
    const ranked = result.shortlist.map((candidate) => ({ applicantId: candidate.candidateId, rank: candidate.rank, matchScore: candidate.matchScore, strengths: candidate.strengths, gapsAndRisks: candidate.gapsAndRisks, explanation: candidate.explanation, recommendation: candidate.recommendation }));
    const updated = await finishScreening(screening.id, ranked);
    return NextResponse.json(updated);
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to run screening." }, { status: 500 }); }
}
