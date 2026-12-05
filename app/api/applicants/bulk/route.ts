import { NextResponse } from "next/server";
import { saveApplicant } from "@/lib/db/records";
import { normalizeApplicantPayload } from "@/lib/normalize-applicant";
import { logServerError } from "@/lib/server-log";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const body = await req.json() as { applicants?: Array<Record<string, unknown>> };
    const records = body.applicants ?? [];
    const unique = new Map<string, Record<string, unknown>>();
    for (const item of records) {
      const normalized = normalizeApplicantPayload(item);
      unique.set(normalized.email.toLowerCase(), { ...normalized, source: item.source ?? "csv" });
    }
    for (const data of unique.values()) await saveApplicant(data);
    return NextResponse.json({ insertedCount: unique.size, receivedCount: records.length, deduplicated: records.length - unique.size });
  } catch (error) { logServerError("applicants.bulk_import", error); return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to import applicants." }, { status: 400 }); }
}
