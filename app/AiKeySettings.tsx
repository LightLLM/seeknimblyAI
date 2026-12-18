"use client";

import { useCallback, useEffect, useState } from "react";

export type AiKeyMode = "platform" | "byok";
export type ByokProvider = "openai" | "openrouter" | "openai_compatible";

type SettingsPublic = {
  mode: AiKeyMode;
  byok_provider: ByokProvider | null;
  has_api_key: boolean;
  key_hint: string | null;
  base_url: string | null;
  custom_model: string | null;
  preferred_model_id: string | null;
};

type Props = {
  onChanged?: () => void;
};

const empty: SettingsPublic = {
  mode: "platform",
  byok_provider: null,
  has_api_key: false,
  key_hint: null,
  base_url: null,
  custom_model: null,
  preferred_model_id: null,
};

export function AiKeySettings({ onChanged }: Props) {
  const [open, setOpen] = useState(false);
  const [settings, setSettings] = useState<SettingsPublic>(empty);
  const [mode, setMode] = useState<AiKeyMode>("platform");
  const [provider, setProvider] = useState<ByokProvider>("openai_compatible");
  const [apiKey, setApiKey] = useState("");
  const [baseUrl, setBaseUrl] = useState("");
  const [customModel, setCustomModel] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/ai/settings");
      if (!res.ok) return;
      const data = (await res.json()) as { settings?: SettingsPublic };
      if (!data.settings) return;
      setSettings(data.settings);
      setMode(data.settings.mode);
      setProvider(data.settings.byok_provider || "openai_compatible");
      setBaseUrl(data.settings.base_url || "");
      setCustomModel(data.settings.custom_model || "");
      setApiKey("");
    } catch {
      /* ignore — guest / offline */
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const save = async () => {
    setSaving(true);
    setError(null);
    setSaved(false);
    try {
      const body: Record<string, unknown> = {
        mode,
        byok_provider: mode === "byok" ? provider : null,
        base_url: mode === "byok" ? baseUrl || null : null,
        custom_model: mode === "byok" ? customModel || null : null,
        preferred_model_id:
          mode === "byok" && provider === "openai_compatible" ? "custom-self-hosted" : null,
      };
      if (mode === "byok" && apiKey.trim()) body.api_key = apiKey.trim();
      if (mode === "platform") body.clear_api_key = true;

      const res = await fetch("/api/ai/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; settings?: SettingsPublic };
      if (!res.ok) {
        setError(data.error || "Could not save settings");
        return;
      }
      if (data.settings) {
        setSettings(data.settings);
        setMode(data.settings.mode);
      }
      setApiKey("");
      setSaved(true);
      onChanged?.();
    } catch {
      setError("Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const label =
    settings.mode === "byok"
      ? settings.byok_provider === "openai_compatible"
        ? "My endpoint"
        : "My API key"
      : "Seeknimbly";

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="AI key source"
        title="Use Seeknimbly models or bring your own key / self-hosted endpoint"
        className="h-8 max-w-[140px] px-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-[13px] font-medium hover:bg-[var(--surface-hover)] truncate"
      >
        {label}
      </button>
      {open && (
        <>
          <button
            type="button"
            aria-label="Close AI key settings"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-full mt-2 z-50 w-[min(100vw-2rem,360px)] rounded-xl border border-[var(--border)] bg-[var(--bg)] shadow-lg p-4 space-y-3">
            <p className="text-[13px] font-semibold text-[var(--text)]">AI models</p>
            <p className="text-[12px] text-[var(--text-secondary)] leading-relaxed">
              Use Seeknimbly-hosted models (credits), or bring your own OpenAI / OpenRouter key or
              self-hosted endpoint (Nebius, Nscale, RunPod, Lambda).
            </p>

            <label className="flex items-start gap-2 text-[13px] text-[var(--text)] cursor-pointer">
              <input
                type="radio"
                name="ai-key-mode"
                checked={mode === "platform"}
                onChange={() => setMode("platform")}
                className="mt-1"
              />
              <span>
                <span className="font-medium">Use Seeknimbly models</span>
                <span className="block text-[12px] text-[var(--text-secondary)]">Platform keys · uses credits</span>
              </span>
            </label>

            <label className="flex items-start gap-2 text-[13px] text-[var(--text)] cursor-pointer">
              <input
                type="radio"
                name="ai-key-mode"
                checked={mode === "byok"}
                onChange={() => setMode("byok")}
                className="mt-1"
              />
              <span>
                <span className="font-medium">Bring your own key</span>
                <span className="block text-[12px] text-[var(--text-secondary)]">Your provider · no credit burn</span>
              </span>
            </label>

            {mode === "byok" && (
              <div className="space-y-2 pt-1 border-t border-[var(--border)]">
                <label className="block text-[12px] text-[var(--text-secondary)]">
                  Provider
                  <select
                    value={provider}
                    onChange={(e) => setProvider(e.target.value as ByokProvider)}
                    className="mt-1 w-full h-9 px-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-[13px]"
                  >
                    <option value="openai_compatible">Self-hosted (OpenAI-compatible)</option>
                    <option value="openai">OpenAI</option>
                    <option value="openrouter">OpenRouter</option>
                  </select>
                </label>

                {provider === "openai_compatible" && (
                  <>
                    <label className="block text-[12px] text-[var(--text-secondary)]">
                      Base URL
                      <input
                        type="url"
                        value={baseUrl}
                        onChange={(e) => setBaseUrl(e.target.value)}
                        placeholder="https://api.runpod.ai/v1"
                        className="mt-1 w-full h-9 px-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-[13px]"
                      />
                    </label>
                    <label className="block text-[12px] text-[var(--text-secondary)]">
                      Model name on your endpoint
                      <input
                        type="text"
                        value={customModel}
                        onChange={(e) => setCustomModel(e.target.value)}
                        placeholder="e.g. mistral-small, qwen2.5-72b"
                        className="mt-1 w-full h-9 px-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-[13px]"
                      />
                    </label>
                  </>
                )}

                <label className="block text-[12px] text-[var(--text-secondary)]">
                  API key{settings.has_api_key ? ` (saved ${settings.key_hint})` : ""}
                  <input
                    type="password"
                    value={apiKey}
                    onChange={(e) => setApiKey(e.target.value)}
                    placeholder={settings.has_api_key ? "Leave blank to keep current key" : "Paste key here — not in chat"}
                    autoComplete="off"
                    className="mt-1 w-full h-9 px-2 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] text-[13px]"
                  />
                </label>
              </div>
            )}

            {error && <p className="text-[12px] text-red-600">{error}</p>}
            {saved && !error && <p className="text-[12px] text-[var(--accent)]">Saved.</p>}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-8 px-3 rounded-lg text-[13px] text-[var(--text-secondary)] hover:bg-[var(--surface)]"
              >
                Close
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void save()}
                className="h-8 px-3 rounded-lg bg-[var(--accent)] text-white text-[13px] font-medium hover:bg-[var(--accent-hover)] disabled:opacity-60"
              >
                {saving ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
