"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CURATED_TTS_MODELS } from "@/lib/ai/models";
import { updateAISettings } from "./actions";

const CUSTOM = "__custom__";

function TTSModelPicker({
  name,
  options,
  initialValue,
}: {
  name: string;
  options: { id: string; label: string }[];
  initialValue: string;
}) {
  const matchesCurated = options.some((o) => o.id === initialValue);
  const [selected, setSelected] = useState(matchesCurated || !initialValue ? initialValue || options[0].id : CUSTOM);
  const [custom, setCustom] = useState(matchesCurated ? "" : initialValue);

  const finalValue = selected === CUSTOM ? custom : selected;

  return (
    <div className="space-y-2">
      <input type="hidden" name={name} value={finalValue} />
      <Select value={selected} onValueChange={setSelected}>
        <SelectTrigger>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.id} value={o.id}>
              {o.label}
            </SelectItem>
          ))}
          <SelectItem value={CUSTOM}>Custom slug...</SelectItem>
        </SelectContent>
      </Select>
      {selected === CUSTOM && (
        <Input
          placeholder="e.g. speech-1.6"
          value={custom}
          onChange={(e) => setCustom(e.target.value)}
        />
      )}
    </div>
  );
}

function OpenRouterModelPicker({
  apiKey,
  initialValue,
}: {
  apiKey: string;
  initialValue: string;
}) {
  const [model, setModel] = useState(initialValue);
  const [models, setModels] = useState<{ id: string; name: string }[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadModels() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load models");
        return;
      }
      setModels(data.models ?? []);
    } catch {
      setError("Failed to reach OpenRouter.");
    } finally {
      setLoading(false);
    }
  }

  const filtered = filter
    ? models.filter(
        (m) =>
          m.id.toLowerCase().includes(filter.toLowerCase()) ||
          m.name.toLowerCase().includes(filter.toLowerCase())
      )
    : models;

  return (
    <div className="space-y-2">
      <input type="hidden" name="aiModel" value={model} />
      <div className="flex items-center gap-2">
        <Input
          value={model}
          onChange={(e) => setModel(e.target.value)}
          placeholder="e.g. anthropic/claude-opus-4.1"
          className="flex-1"
        />
        <Button type="button" variant="outline" size="sm" onClick={loadModels} disabled={loading || !apiKey}>
          {loading ? "Loading..." : "Load Models"}
        </Button>
      </div>
      {!apiKey && (
        <p className="text-xs text-muted-foreground">Enter your OpenRouter API key above first.</p>
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
      {models.length > 0 && (
        <div className="space-y-1">
          <Input
            placeholder="Filter models..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="h-8"
          />
          <Select value={model} onValueChange={setModel}>
            <SelectTrigger>
              <SelectValue placeholder={`Pick from ${filtered.length} models`} />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {filtered.map((m) => (
                <SelectItem key={m.id} value={m.id}>
                  {m.name} ({m.id})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
    </div>
  );
}

function formatBytes(bytes?: number) {
  if (!bytes) return "";
  const gb = bytes / 1024 ** 3;
  return gb >= 1 ? `${gb.toFixed(1)} GB` : `${(bytes / 1024 ** 2).toFixed(0)} MB`;
}

function OllamaModelPicker({
  baseUrl,
  initialValue,
}: {
  baseUrl: string;
  initialValue: string;
}) {
  const [model, setModel] = useState(initialValue);
  const [models, setModels] = useState<{ id: string; name: string; size?: number }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadModels() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/assistant/ollama-models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ baseUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Failed to load local models");
        return;
      }
      setModels(data.models ?? []);
      if (!model && data.models?.[0]) setModel(data.models[0].id);
    } catch {
      setError("Failed to reach Ollama.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <input type="hidden" name="ollamaModel" value={model} />
      <div className="flex items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={loadModels} disabled={loading || !baseUrl}>
          {loading ? "Loading..." : "Load Local Models"}
        </Button>
        {model && <span className="font-mono text-xs text-muted-foreground">{model}</span>}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      {models.length === 0 && !error && (
        <p className="text-xs text-muted-foreground">
          Click "Load Local Models" to list what's pulled in your local Ollama install.
        </p>
      )}
      {models.length > 0 && (
        <Select value={model} onValueChange={setModel}>
          <SelectTrigger>
            <SelectValue placeholder={`Pick from ${models.length} local models`} />
          </SelectTrigger>
          <SelectContent className="max-h-72">
            {models.map((m) => (
              <SelectItem key={m.id} value={m.id}>
                {m.name} {m.size ? `(${formatBytes(m.size)})` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );
}

export function AISettingsForm({
  initial,
}: {
  initial: {
    aiProvider: string;
    openRouterApiKey: string;
    aiModel: string;
    ollamaBaseUrl: string;
    ollamaModel: string;
    fishAudioApiKey: string;
    fishAudioModel: string;
    fishAudioVoiceId: string;
  };
}) {
  const [provider, setProvider] = useState(initial.aiProvider || "openrouter");
  const [openRouterApiKey, setOpenRouterApiKey] = useState(initial.openRouterApiKey);
  const [ollamaBaseUrl, setOllamaBaseUrl] = useState(initial.ollamaBaseUrl || "http://localhost:11434");
  const [fishAudioApiKey, setFishAudioApiKey] = useState(initial.fishAudioApiKey);
  const [voiceId, setVoiceId] = useState(initial.fishAudioVoiceId);
  const [voices, setVoices] = useState<{ id: string; title: string }[]>([]);
  const [loadingVoices, setLoadingVoices] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  async function loadVoices() {
    setLoadingVoices(true);
    setVoiceError(null);
    try {
      const res = await fetch("/api/assistant/voices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ apiKey: fishAudioApiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVoiceError(data.error ?? "Failed to load voices");
        return;
      }
      setVoices(data.voices ?? []);
    } catch {
      setVoiceError("Failed to reach Fish Audio.");
    } finally {
      setLoadingVoices(false);
    }
  }

  return (
    <form action={updateAISettings} className="space-y-6">
      <div className="space-y-3">
        <h3 className="text-sm font-semibold">Text model (LLM)</h3>

        <div className="space-y-1">
          <Label>Provider</Label>
          <input type="hidden" name="aiProvider" value={provider} />
          <Select value={provider} onValueChange={setProvider}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="openrouter">Cloud (OpenRouter)</SelectItem>
              <SelectItem value="ollama">Local (Ollama)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {provider === "openrouter" ? (
          <>
            <div className="space-y-1">
              <Label htmlFor="openRouterApiKey">OpenRouter API key</Label>
              <Input
                id="openRouterApiKey"
                name="openRouterApiKey"
                type="password"
                value={openRouterApiKey}
                onChange={(e) => setOpenRouterApiKey(e.target.value)}
                placeholder="sk-or-..."
              />
              <p className="text-xs text-muted-foreground">
                Get a key at{" "}
                <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="underline">
                  openrouter.ai/keys
                </a>{" "}
                — saved on the server when you hit Save, never stored in your browser.
              </p>
            </div>
            <div className="space-y-1">
              <Label>Model</Label>
              <OpenRouterModelPicker apiKey={openRouterApiKey} initialValue={initial.aiModel} />
            </div>
          </>
        ) : (
          <>
            <input type="hidden" name="openRouterApiKey" value={openRouterApiKey} />
            <input type="hidden" name="aiModel" value={initial.aiModel} />
            <div className="space-y-1">
              <Label htmlFor="ollamaBaseUrl">Ollama base URL</Label>
              <Input
                id="ollamaBaseUrl"
                name="ollamaBaseUrl"
                value={ollamaBaseUrl}
                onChange={(e) => setOllamaBaseUrl(e.target.value)}
                placeholder="http://localhost:11434"
              />
              <p className="text-xs text-muted-foreground">
                Ollama must be running on this machine (or reachable at this address) with at least one model
                pulled — e.g. <code>ollama pull qwen3:8b</code>.
              </p>
            </div>
            <div className="space-y-1">
              <Label>Model</Label>
              <OllamaModelPicker baseUrl={ollamaBaseUrl} initialValue={initial.ollamaModel} />
            </div>
          </>
        )}
      </div>

      <div className="space-y-3 border-t pt-6">
        <h3 className="text-sm font-semibold">Voice (Fish Audio TTS)</h3>
        <div className="space-y-1">
          <Label htmlFor="fishAudioApiKey">Fish Audio API key</Label>
          <Input
            id="fishAudioApiKey"
            name="fishAudioApiKey"
            type="password"
            value={fishAudioApiKey}
            onChange={(e) => setFishAudioApiKey(e.target.value)}
            placeholder="fa-..."
          />
          <p className="text-xs text-muted-foreground">
            Get a key at{" "}
            <a href="https://fish.audio" target="_blank" rel="noreferrer" className="underline">
              fish.audio
            </a>
          </p>
        </div>
        <div className="space-y-1">
          <Label>TTS Model</Label>
          <TTSModelPicker name="fishAudioModel" options={CURATED_TTS_MODELS} initialValue={initial.fishAudioModel} />
        </div>
        <div className="space-y-1">
          <Label htmlFor="fishAudioVoiceId">Voice</Label>
          <div className="flex items-center gap-2">
            <Input
              id="fishAudioVoiceId"
              name="fishAudioVoiceId"
              value={voiceId}
              onChange={(e) => setVoiceId(e.target.value)}
              placeholder="Voice / reference ID"
              className="flex-1"
            />
            <Button type="button" variant="outline" size="sm" onClick={loadVoices} disabled={loadingVoices}>
              {loadingVoices ? "Loading..." : "Load Voices"}
            </Button>
          </div>
          {voiceError && <p className="text-xs text-destructive">{voiceError}</p>}
          {voices.length > 0 && (
            <Select value={voiceId} onValueChange={setVoiceId}>
              <SelectTrigger>
                <SelectValue placeholder="Pick a loaded voice" />
              </SelectTrigger>
              <SelectContent>
                {voices.map((v) => (
                  <SelectItem key={v.id} value={v.id}>
                    {v.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>
      </div>

      <Button type="submit">Save AI Settings</Button>
    </form>
  );
}
