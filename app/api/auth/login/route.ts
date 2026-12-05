import { NextResponse } from "next/server";
import { compare } from "bcryptjs";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const body = await req.json() as { email?: string; password?: string };
    const email = body.email?.trim().toLowerCase() ?? "";
    const [user] = await getDb().select().from(users).where(eq(users.email, email)).limit(1);
    if (!user || !(await compare(body.password ?? "", user.passwordHash))) return NextResponse.json({ message: "The email or password is incorrect." }, { status: 401 });
    await createSession({ id: user.id, name: user.name, email: user.email, role: user.role === "admin" ? "admin" : "recruiter" });
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to sign in." }, { status: 400 }); }
}

