import { NextResponse } from "next/server";
import { getApplicant } from "@/lib/db/records";
import { readResume } from "@/lib/storage";

export const runtime = "nodejs";
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const applicant = await getApplicant(id);
    if (!applicant) return NextResponse.json({ message: "Applicant not found." }, { status: 404 });
    const key = applicant.resumeStorageKey;
    if (typeof key !== "string" || !key.startsWith("resumes/")) return NextResponse.json({ message: "No resume file is stored for this applicant." }, { status: 404 });
    const resume = await readResume(key);
    return new Response(resume.body, { headers: { "Content-Type": resume.contentType, "Content-Disposition": "inline; filename=resume.pdf", "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to read resume." }, { status: 502 }); }
}
