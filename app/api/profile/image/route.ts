import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { readResume, storeProfileImage } from "@/lib/storage";

export const runtime = "nodejs";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;

function imageField(kind: string) {
  return kind === "cover" ? "coverKey" : "avatarKey";
}

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return new Response("Sign in to continue.", { status: 401 });
  const kind = new URL(request.url).searchParams.get("kind") ?? "avatar";
  if (kind !== "avatar" && kind !== "cover") return new Response("Image type not found.", { status: 404 });
  try {
    const [user] = await getDb().select({ profileData: users.profileData }).from(users).where(eq(users.id, currentUser.id)).limit(1);
    const key = user?.profileData?.[imageField(kind)];
    if (typeof key !== "string" || !key) return new Response("Image not found.", { status: 404 });
    const image = await readResume(key);
    return new Response(image.body, { headers: { "Content-Type": image.contentType, "Cache-Control": "private, max-age=300", "X-Content-Type-Options": "nosniff" } });
  } catch (error) {
    return new Response(error instanceof Error ? error.message : "Unable to load profile image.", { status: 503 });
  }
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  try {
    const form = await request.formData();
    const kind = form.get("kind");
    const file = form.get("image");
    if ((kind !== "avatar" && kind !== "cover") || !(file instanceof File)) return NextResponse.json({ message: "Choose an avatar or cover image." }, { status: 400 });
    if (file.size < 1 || file.size > MAX_IMAGE_SIZE) return NextResponse.json({ message: "Profile images must be 5 MB or smaller." }, { status: 400 });
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return NextResponse.json({ message: "Use a JPG, PNG, or WebP image." }, { status: 400 });
    const bytes = Buffer.from(await file.arrayBuffer());
    const valid = file.type === "image/png" ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) : file.type === "image/jpeg" ? bytes[0] === 0xff && bytes[1] === 0xd8 && bytes.at(-2) === 0xff && bytes.at(-1) === 0xd9 : bytes.subarray(0, 4).toString() === "RIFF" && bytes.subarray(8, 12).toString() === "WEBP";
    if (!valid) return NextResponse.json({ message: "The selected file is not a valid image." }, { status: 400 });
    const key = await storeProfileImage(currentUser.id, kind, file, bytes);
    const [user] = await getDb().select({ profileData: users.profileData }).from(users).where(eq(users.id, currentUser.id)).limit(1);
    await getDb().update(users).set({ profileData: { ...(user?.profileData ?? {}), [imageField(kind)]: key } }).where(eq(users.id, currentUser.id));
    return NextResponse.json({ imageUrl: `/api/profile/image?kind=${kind}&v=${Date.now()}` }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to save profile image." }, { status: 503 });
  }
}
