import { NextResponse } from "next/server";
import { getApplicant, removeApplicant, updateApplicant } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

export async function GET(_: Request, { params }: Context) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ success: false, message: "Invalid applicant ID." }, { status: 400 });
  try { const row = await getApplicant(id); return row ? NextResponse.json({ success: true, data: row }) : NextResponse.json({ success: false, message: "Applicant not found." }, { status: 404 }); }
  catch (error) { return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to load applicant." }, { status: 500 }); }
}

export async function PUT(req: Request, { params }: Context) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ success: false, message: "Invalid applicant ID." }, { status: 400 });
  try {
    const body = await req.json() as Record<string, unknown>;
    const normalized = normalizeApplicantPayload(body);
    const row = await updateApplicant(id, { ...normalized, source: body.source ?? normalized.source });
    return row ? NextResponse.json({ success: true, data: row }) : NextResponse.json({ success: false, message: "Applicant not found." }, { status: 404 });
  } catch (error) { return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to update applicant." }, { status: 400 }); }
}

export async function DELETE(_: Request, { params }: Context) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ success: false, message: "Invalid applicant ID." }, { status: 400 });
  try { const removed = await removeApplicant(id); return removed ? NextResponse.json({ success: true }) : NextResponse.json({ success: false, message: "Applicant not found." }, { status: 404 }); }
  catch (error) { return NextResponse.json({ success: false, message: error instanceof Error ? error.message : "Unable to delete applicant." }, { status: 500 }); }
}
