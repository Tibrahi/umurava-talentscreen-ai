"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Cpu, KeyRound, LoaderCircle, RefreshCw, Save, Search } from "@/components/ui/icons";

type ProviderModel = { id: string; name: string; description: string; contextLength: number | null; usageMode: "free" | "paid" };
type Settings = { configured: boolean; keyHint: string; selectedModel: string };
const MODELS_PER_PAGE = 10;

export function AiProviderSettings() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [apiKey, setApiKey] = useState("");
  const [models, setModels] = useState<ProviderModel[]>([]);
  const [selected, setSelected] = useState("");
  const [modelPage, setModelPage] = useState(0);
  const [modelSearch, setModelSearch] = useState("");
  const [usageFilter, setUsageFilter] = useState<"all" | "free" | "paid">("all");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const response = await fetch("/api/admin/settings");
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Could not load settings.");
        if (!active) return;
        setSettings(data);
        setSelected(data.selectedModel);
        if (data.configured) {
          setBusy(true);
          const modelResponse = await fetch("/api/admin/models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({}) });
          const modelData = await modelResponse.json();
          if (!modelResponse.ok) throw new Error(modelData.message ?? "Could not reload saved models.");
          if (active) {
            setModels(modelData.models);
            const selectedIndex = modelData.models.findIndex((model: ProviderModel) => model.id === data.selectedModel);
            setModelPage(selectedIndex >= 0 ? Math.floor(selectedIndex / MODELS_PER_PAGE) : 0);
          }
        }
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Could not load AI settings.");
      } finally {
        if (active) setBusy(false);
      }
    })();
    return () => { active = false; };
  }, []);
  const filteredModels = useMemo(() => {
    const query = modelSearch.trim().toLowerCase();
    return models.filter((model) => (usageFilter === "all" || model.usageMode === usageFilter) && (!query || `${model.name} ${model.id}`.toLowerCase().includes(query)));
  }, [models, modelSearch, usageFilter]);
  const pageCount = Math.ceil(filteredModels.length / MODELS_PER_PAGE);
  const visibleModels = filteredModels.slice(modelPage * MODELS_PER_PAGE, (modelPage + 1) * MODELS_PER_PAGE);

  async function loadModels() {
    setBusy(true); setError(""); setStatus("");
    try {
      const response = await fetch("/api/admin/models", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ apiKey }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.message ?? "Could not load models.");
      setModels(data.models);
      setStatus(`${data.models.length} OpenRouter models loaded. Select the model for screening.`);
      const selectedIndex = data.models.findIndex((model: ProviderModel) => model.id === selected);
      setSelected(selectedIndex >= 0 ? selected : "");
      setModelPage(selectedIndex >= 0 ? Math.floor(selectedIndex / MODELS_PER_PAGE) : 0);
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
      <p className="settings-hint">{settings?.configured ? `Key status: ${settings.keyHint}. The saved key is reused to reload models; paste a new key above to replace it. The secret is encrypted in PostgreSQL and never returned to the browser.` : "The key is sent over HTTPS, encrypted before database storage, and never shown again."}</p>
    </section>

    {models.length > 0 && <section className="settings-card">
      <div className="settings-card-heading"><span className="settings-icon"><Cpu size={19}/></span><div><h2>Choose the screening model</h2><p>Showing {filteredModels.length} matching models. Search by model name or ID.</p></div></div>
      <div className="model-filter-row">
        <label className="model-search"><Search size={16}/><input value={modelSearch} onChange={(event) => { setModelSearch(event.target.value); setModelPage(0); }} placeholder="Search model names or IDs" aria-label="Search OpenRouter models"/></label>
        <label className="model-usage-filter"><span className="sr-only">Filter by usage cost</span><select value={usageFilter} onChange={(event) => { setUsageFilter(event.target.value as typeof usageFilter); setModelPage(0); }}><option value="all">All usage modes</option><option value="free">Free</option><option value="paid">Paid</option></select></label>
      </div>
      {filteredModels.length ? <>
        <div className="model-list" role="radiogroup" aria-label="Available OpenRouter models">{visibleModels.map((model) => <label className={`model-option ${selected === model.id ? "model-option-selected" : ""}`} key={model.id}><input type="radio" name="model" value={model.id} checked={selected === model.id} onChange={() => setSelected(model.id)}/><span className="model-option-body"><b>{model.name}</b><small>{model.id} · {model.contextLength ? `${model.contextLength.toLocaleString()} token context` : "Context varies"}</small></span><span className="model-usage-pill">{model.usageMode}</span>{selected === model.id && <Check size={18} className="model-check"/>}</label>)}</div>
        <div className="model-pagination" aria-label="Model pages">
          <button type="button" className="model-page-button" onClick={() => setModelPage((page) => page - 1)} disabled={modelPage === 0}><ChevronLeft size={15}/>Previous</button>
          <span aria-live="polite">{modelPage * MODELS_PER_PAGE + 1}–{Math.min((modelPage + 1) * MODELS_PER_PAGE, filteredModels.length)} of {filteredModels.length}</span>
          <button type="button" className="model-page-button" onClick={() => setModelPage((page) => page + 1)} disabled={modelPage + 1 >= pageCount}>Next<ChevronRight size={15}/></button>
        </div>
      </> : <p className="settings-empty">No matching models. Try another search or usage filter.</p>}
      <button type="button" onClick={save} disabled={busy || !selected} className="settings-save">{busy ? <LoaderCircle size={17} className="auth-spin"/> : <Save size={16}/>}Save AI configuration</button>
    </section>}
    {error && <p className="settings-message settings-error" role="alert">{error}</p>}{status && <p className="settings-message settings-success" role="status">{status}</p>}
    <section className="settings-note"><b>How model selection works</b><p>The selected model creates a weighted rubric from each job, scores applicants against those job-specific criteria, and explains its ratings with profile evidence and specific gaps. A screening run requires the configured OpenRouter model; provider failures are reported and the run is marked failed.</p></section>
  </div>;
}
