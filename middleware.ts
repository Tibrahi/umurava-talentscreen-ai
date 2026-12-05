import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(request: NextRequest) {
  if (["/api/auth/login", "/api/auth/register", "/api/auth/logout"].includes(request.nextUrl.pathname)) return NextResponse.next();
  const token = request.cookies.get("umurava_session")?.value;
  const secret = process.env.SESSION_SECRET;
  if (!token || !secret || secret.length < 32) return NextResponse.json({ message: "Sign in to continue." }, { status: token ? 503 : 401 });
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return NextResponse.next();
  } catch {
    return NextResponse.json({ message: "Your session has expired. Sign in again." }, { status: 401 });
  }
}

export const config = { matcher: ["/api/:path*"] };
