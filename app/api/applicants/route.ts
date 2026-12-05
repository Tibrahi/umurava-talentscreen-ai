import { NextResponse } from "next/server";
import { listApplicants, saveApplicant } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";
import { transformRawToTalentProfile } from "@/lib/talent-profile/transform";

export const runtime = "nodejs";

export async function GET() {
  try { return NextResponse.json(await listApplicants()); }
  catch (error) { return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to load applicants." }, { status: 500 }); }
}

export async function POST(req: Request) {
  try {
    const body = await req.json() as Record<string, unknown>;
    if (new URL(req.url).searchParams.get("strictProfile") === "1") return NextResponse.json(transformRawToTalentProfile(body));
    const normalized = normalizeApplicantPayload(body);
    if (!normalized.email || !normalized.fullName) return NextResponse.json({ success: false, message: "Full name and email are required." }, { status: 400 });
    const data = await saveApplicant({ ...normalized, source: body.source ?? normalized.source ?? "json" });
    return NextResponse.json({ success: true, data }, { status: 201 });
  } catch (error) { return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to save applicant." }, { status: 400 }); }
}
