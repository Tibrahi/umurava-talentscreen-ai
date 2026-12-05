import { NextResponse } from "next/server";
import { listScreenings } from "@/lib/db/records";
export const runtime = "nodejs";
export async function GET() {
  try { return NextResponse.json(await listScreenings()); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load screenings." }, { status: 503 }); }
}
