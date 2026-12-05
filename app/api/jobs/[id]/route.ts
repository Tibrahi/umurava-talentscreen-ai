import { NextResponse } from "next/server";
import { removeJob, updateJob } from "@/lib/db/records";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
const validId = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
export async function PUT(req: Request, { params }: Context) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ message: "Invalid job ID." }, { status: 400 });
  try { const updated = await updateJob(id, await req.json() as Record<string, unknown>); return updated ? NextResponse.json(updated) : NextResponse.json({ message: "Job not found." }, { status: 404 }); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to update job." }, { status: 400 }); }
}
export async function DELETE(_: Request, { params }: Context) {
  const { id } = await params;
  if (!validId(id)) return NextResponse.json({ message: "Invalid job ID." }, { status: 400 });
  try { return NextResponse.json({ success: await removeJob(id) }); }
  catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to delete job." }, { status: 500 }); }
}
