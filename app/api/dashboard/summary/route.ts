import { NextResponse } from "next/server";
import { dashboardCounts } from "@/lib/db/records";
export const runtime = "nodejs";
export async function GET() {
  try { return NextResponse.json(await dashboardCounts()); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load dashboard." }, { status: 503 }); }
}
