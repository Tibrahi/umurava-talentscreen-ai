import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getAiSettings } from "@/lib/db/records";
import { decryptSecret } from "@/lib/security";

export const runtime = "nodejs";
export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ message: "Sign in to continue." }, { status: 401 });
  if (user.role !== "admin") return NextResponse.json({ message: "Administrator access is required." }, { status: 403 });
  try {
    const body = await req.json() as { apiKey?: string };
    const saved = await getAiSettings();
    const apiKey = body.apiKey?.trim() || (saved?.openrouterKeyEncrypted ? decryptSecret(saved.openrouterKeyEncrypted) : "");
    if (!apiKey) return NextResponse.json({ message: "Paste an OpenRouter API key first." }, { status: 400 });
    const modelRows: Array<{ id: string; name?: string; description?: string; context_length?: number; pricing?: { prompt?: string; completion?: string } }> = [];
    for (let offset = 0; offset < 10000; offset += 1000) {
      const url = new URL("https://openrouter.ai/api/v1/models");
      url.searchParams.set("limit", "1000"); url.searchParams.set("offset", String(offset)); url.searchParams.set("output_modalities", "text");
      const response = await fetch(url, { headers: { Authorization: `Bearer ${apiKey}` }, signal: AbortSignal.timeout(20000) });
      if (!response.ok) return NextResponse.json({ message: `OpenRouter rejected this key (${response.status}).` }, { status: 422 });
      const payload = await response.json() as { data?: typeof modelRows };
      const page = payload.data ?? [];
      modelRows.push(...page);
      if (page.length < 1000) break;
    }
    const models = modelRows.map((model) => {
      const free = model.id.endsWith(":free") || (Number(model.pricing?.prompt) === 0 && Number(model.pricing?.completion) === 0);
      return { id: model.id, name: model.name ?? model.id, description: model.description ?? "", contextLength: model.context_length ?? null, pricing: model.pricing ?? {}, usageMode: free ? "free" : "paid" };
    }).sort((a, b) => a.usageMode.localeCompare(b.usageMode) || a.name.localeCompare(b.name));
    return NextResponse.json({ models });
  } catch (error) { return NextResponse.json({ message: error instanceof Error ? error.message : "Unable to load models." }, { status: 502 }); }
}
