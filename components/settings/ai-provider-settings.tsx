"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, KeyRound, LoaderCircle, RefreshCw, Save, Sparkles } from "lucide-react";

type ProviderModel = { id: string; name: string; description: string; contextLength: number | null; usageMode: "free" | "paid" };
type Settings = { configured: boolean; keyHint: string; selectedModel: string };

export function AiProviderSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/admin/settings").then(async (r) => { const d = await r.json(); if (!r.ok) throw new Error(d.message); setSettings(d); setSelected(d.selectedModel); }).catch((e) => setError(e.message)); }, []);
  const grouped = useMemo(() => ({ free: models.filter((model) => model.usageMode === "free"), paid: models.filter((model) => model.usageMode === "paid") }), [models]);

  async function loadModels() {
    setBusy(true); setError(""); setStatus("");
    try {
      const response = await fetch("/api/admin/models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not load models.");
      setModels(data.models); setStatus(`${data.models.length} OpenRouter models loaded. Select the model for screening.`);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load models."); }
    finally { setBusy(false); }
  }
  async function save() {
    setBusy(true); setError(""); setStatus("");
    try {
      const response = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey, selectedModel: selected }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not save settings.");
      setSettings((current) => current ? { ...current, configured: data.configured, keyHint: data.configured ? "Saved securely" : "No key saved", selectedModel: data.selectedModel } : current);
      setApiKey(""); setStatus(data.message);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not save settings."); }
    finally { setBusy(false); }
  }

  return <div className="settings-stack">
    <section className="settings-card">
      <div className="settings-card-heading"><span className="settings-icon"><KeyRound size={19}/></span><div><h2>OpenRouter API key</h2><p>Connect a key to discover available models and choose the one used for screening.</p></div></div>
      <label className="settings-label" htmlFor="openrouter-key">API key</label>
      <div className="settings-key-row"><input id="openrouter-key" type="password" value={apiKey} onChange={(event) => setApiKey(event.target.value)} placeholder={settings?.configured ? "Paste a new key to replace the saved key" : "sk-or-v1-…"} autoComplete="new-password"/><button type="button" onClick={loadModels} disabled={busy || (!apiKey.trim() && !settings?.configured)} className="settings-secondary">{busy ? <LoaderCircle size={17} className="auth-spin"/> : <RefreshCw size={16}/>}Discover models</button></div>
      <p className="settings-hint">{settings?.configured ? `Key status: ${settings.keyHint}. The secret is encrypted in PostgreSQL and never returned to the browser.` : "The key is sent over HTTPS, encrypted before database storage, and never shown again."}</p>
    </section>

    {models.length > 0 && <section className="settings-card">
      <div className="settings-card-heading"><span className="settings-icon"><Sparkles size={19}/></span><div><h2>Choose the screening model</h2><p>Models are grouped by OpenRouter’s listed pricing. Verify provider charges before use.</p></div></div>
      {(["free", "paid"] as const).map((mode) => <div className="model-group" key={mode}><div className="model-group-title"><span>{mode === "free" ? "Free models" : "Paid models"}</span><span>{grouped[mode].length}</span></div>{grouped[mode].length ? grouped[mode].map((model) => <label className={`model-option ${selected === model.id ? "model-option-selected" : ""}`} key={model.id}><input type="radio" name="model" value={model.id} checked={selected === model.id} onChange={() => setSelected(model.id)}/><span className="model-option-body"><b>{model.name}</b><small>{model.id} · {model.contextLength ? `${model.contextLength.toLocaleString()} token context` : "Context varies"}</small></span>{selected === model.id && <Check size={18} className="model-check"/>}</label>) : <p className="settings-empty">No models in this category were returned for this key.</p>}</div>)}
      <button type="button" onClick={save} disabled={busy || !selected} className="settings-save">{busy ? <LoaderCircle size={17} className="auth-spin"/> : <Save size={16}/>}Save AI configuration</button>
    </section>}
    {error && <p className="settings-message settings-error" role="alert">{error}</p>}{status && <p className="settings-message settings-success" role="status">{status}</p>}
    <section className="settings-note"><b>How model selection works</b><p>The selected model is used for evidence-based screening explanations. Candidate scoring remains deterministic, and screening falls back to a local explanation if OpenRouter is unavailable.</p></section>
  </div>;
}
