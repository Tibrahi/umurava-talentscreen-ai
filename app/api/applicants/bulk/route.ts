import { NextResponse } from "next/server";
import { saveApplicantsBulk } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";
import { logServerError } from "@/lib/server-log";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const body = await req.json() as { applicants?: Array<Record<string, unknown>> };
    const records = body.applicants ?? [];
    if (!Array.isArray(records) || records.length === 0) return NextResponse.json({ message: "Add at least one applicant to import." }, { status: 400 });
    if (records.length > 500) return NextResponse.json({ message: "Import at most 500 applicants per request. The dashboard splits larger files automatically." }, { status: 413 });
    const unique = new Map<string, Record<string, unknown>>();
    for (const item of records) {
      const normalized = normalizeApplicantPayload(item);
      unique.set(normalized.email.toLowerCase(), { ...normalized, source: item.source ?? "csv" });
    }
    await saveApplicantsBulk(Array.from(unique.values()));
    return NextResponse.json({ insertedCount: unique.size, receivedCount: records.length, deduplicated: records.length - unique.size });
  } catch (error) { logServerError("applicants.bulk_import", error); return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to import applicants." }, { status: 400 }); }
}
