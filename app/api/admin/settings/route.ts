import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAiSettings, saveAiSettings } from "@/lib/db/records";
import { encryptSecret } from "@/lib/security";

export const runtime = "nodejs";
async function adminOnly() {
  const user = await getCurrentUser();
  if (!user) return { response: NextResponse.json({ message: "Sign in to continue." }, { status: 401 }) };
  if (user.role !== "admin") return { response: NextResponse.json({ message: "Administrator access is required." }, { status: 403 }) };
  return { response: null };
}
export async function GET() {
  const check = await adminOnly(); if (check.response) return check.response;
  try {
    const settings = await getAiSettings();
    return NextResponse.json({ configured: Boolean(settings?.openrouterKeyEncrypted), keyHint: settings?.openrouterKeyEncrypted ? "Saved securely" : "No key saved", selectedModel: settings?.openrouterModel ?? "" });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load settings." }, { status: 503 }); }
}
export async function PUT(req: Request) {
  const check = await adminOnly(); if (check.response) return check.response;
  try {
    const body = await req.json() as { apiKey?: string; selectedModel?: string };
    if (!body.selectedModel?.trim()) return NextResponse.json({ message: "Choose a model before saving." }, { status: 400 });
    const current = await getAiSettings();
    const apiKey = body.apiKey?.trim();
    if (!apiKey && !current?.openrouterKeyEncrypted) return NextResponse.json({ message: "Paste an OpenRouter API key first." }, { status: 400 });
    const saved = await saveAiSettings({ ...(apiKey ? { openrouterKeyEncrypted: encryptSecret(apiKey) } : {}), openrouterModel: body.selectedModel.trim() });
    return NextResponse.json({ configured: Boolean(saved.openrouterKeyEncrypted), selectedModel: saved.openrouterModel, message: "AI settings saved." });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to save settings." }, { status: 400 }); }
}
