import { NextResponse } from "next/server";
import { hash } from "bcryptjs";
import { count, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { createSession } from "@/lib/auth";

export const runtime = "nodejs";
export async function POST(req: Request) {
  try {
    const body = await req.json() as { name?: string; email?: string; password?: string };
    const name = body.name?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || password.length < 10) return NextResponse.json({ message: "Enter your name, a valid email, and a password with at least 10 characters." }, { status: 400 });
    const db = getDb();
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) return NextResponse.json({ message: "An account with that email already exists." }, { status: 409 });
    const [{ value: userCount }] = await db.select({ value: count() }).from(users);
    const role = (process.env.ADMIN_EMAIL?.toLowerCase() === email || Number(userCount) === 0) ? "admin" : "recruiter";
    const [user] = await db.insert(users).values({ name, email, passwordHash: await hash(password, 12), role }).returning({ id: users.id, name: users.name, email: users.email, role: users.role });
    await createSession({ ...user, role: user.role === "admin" ? "admin" : "recruiter" });
    return NextResponse.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } }, { status: 201 });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to create account." }, { status: 400 }); }
}

