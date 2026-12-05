import { NextResponse } from "next/server";
import { listJobs, saveJob } from "@/lib/db/records";
import { logServerError } from "@/lib/server-log";

export const runtime = "nodejs";
export async function GET() {
  try { return NextResponse.json(await listJobs()); }
  catch (error) { logServerError("jobs.list", error); return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load jobs." }, { status: 503 }); }
}
export async function POST(req: Request) {
  try {
    const body = await req.json() as Record<string, unknown>;
    if (!body.title || !body.description) return NextResponse.json({ message: "Job title and description are required." }, { status: 400 });
    return NextResponse.json(await saveJob(body), { status: 201 });
  } catch (error) { logServerError("jobs.create", error); return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to save job." }, { status: 400 }); }
}
