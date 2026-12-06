import { AppShell } from "@/components/layout/app-shell";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

// Route-group layout wraps all main product pages in the recruiter dashboard shell.
export default async function PlatformLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return <AppShell user={{ name: user.name, role: user.role, profileData: { avatarKey: typeof user.profileData?.avatarKey === "string" ? user.profileData.avatarKey : undefined } }}>{children}</AppShell>;
}
