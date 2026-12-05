import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";

export const runtime = "nodejs";

export async function GET() {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  try {
    const [user] = await getDb().select({ name: users.name, email: users.email, role: users.role, profileData: users.profileData }).from(users).where(eq(users.id, currentUser.id)).limit(1);
    if (!user) return NextResponse.json({ message: "Profile not found." }, { status: 404 });
    return NextResponse.json({ ...user, profileData: user.profileData ?? {} });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load your profile." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  try {
    const body = await request.json() as { name?: string; profileData?: Record<string, unknown> };
    const name = body.name?.trim() ?? "";
    if (name.length < 2 || name.length > 100) return NextResponse.json({ message: "Enter a name between 2 and 100 characters." }, { status: 400 });
    const [user] = await getDb().select({ profileData: users.profileData }).from(users).where(eq(users.id, currentUser.id)).limit(1);
    const incoming = body.profileData ?? {};
    const allowedFields = ["headline", "bio", "location", "phone", "website", "linkedin"] as const;
    const profileData = { ...(user?.profileData ?? {}) };
    for (const field of allowedFields) {
      const value = incoming[field];
      if (typeof value === "string") profileData[field] = value.trim().slice(0, field === "bio" ? 3000 : 300);
    }
    const [saved] = await getDb().update(users).set({ name, profileData }).where(eq(users.id, currentUser.id)).returning({ name: users.name, email: users.email, role: users.role, profileData: users.profileData });
    return NextResponse.json(saved);
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to save your profile." }, { status: 400 });
  }
}
