"use client";

import Image from "next/image";
import Link from "next/link";
import { Sidebar } from "@/components/layout/sidebar";

type ShellUser = { name: string; role: "admin" | "recruiter"; profileData?: { avatarKey?: string } };

// App shell controls the core recruiter dashboard layout: left navigation + right content.
// Keeping this shared wrapper avoids layout duplication and ensures UX consistency.
export function AppShell({ children, user }: { children: React.ReactNode; user: ShellUser }) {
  const initials = user.name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase() || "U";
  const hasAvatar = typeof user.profileData?.avatarKey === "string" && Boolean(user.profileData.avatarKey);
  return (
    <div className="workspace-shell flex min-h-screen bg-white">
      <Sidebar />
      <main className="workspace-main min-w-0 flex-1 bg-white">
        <div className="workspace-topbar bg-white px-6 py-4">
          <div><h1 className="text-lg font-semibold text-gray-900">TalentScreen AI</h1><p className="text-sm text-gray-900">Recruitment workspace</p></div>
          <Link href="/profile" className="workspace-profile-link flex items-center gap-2" aria-label={`Open ${user.name}'s profile`}>
            <span className="relative grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-full bg-neutral-200 text-xs font-bold text-neutral-900">
              {hasAvatar && <Image src={`/api/profile/image?kind=avatar&v=${encodeURIComponent(user.profileData?.avatarKey ?? "")}`} alt="" fill sizes="32px" unoptimized className="object-cover" />}
              {!hasAvatar && initials}
            </span>
            <span className="hidden text-left sm:block"><span className="block max-w-36 truncate text-xs font-semibold">{user.name}</span><span className="block text-[10px] opacity-75">{user.role === "admin" ? "Administrator" : "Recruiter"}</span></span>
          </Link>
        </div>
        <section className="workspace-content p-6">{children}</section>
      </main>
    </div>
  );
}
