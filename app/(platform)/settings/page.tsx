import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AiProviderSettings } from "@/components/settings/ai-provider-settings";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.role !== "admin") redirect("/dashboard");
  return <div className="page-container settings-page"><header className="page-heading"><div><span className="page-kicker">ADMINISTRATION</span><h1>AI provider settings</h1><p>Manage your OpenRouter key and choose which model powers screening.</p></div><span className="admin-chip">Administrator</span></header><AiProviderSettings/></div>;
}
