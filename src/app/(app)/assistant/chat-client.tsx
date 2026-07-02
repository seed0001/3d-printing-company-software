"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Mic, MicOff, Send, Volume2, VolumeX } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string; plan?: string };
type ActionLog = { tool: string; args: unknown; result?: unknown; error?: string };

export function AssistantChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [listening, setListening] = useState(false);
  const [lastActions, setLastActions] = useState<ActionLog[]>([]);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function speak(text: string) {
    if (!voiceOn) return;
    try {
      const cleaned = text.replace(/\*/g, "");
      const res = await fetch("/api/assistant/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: cleaned }),
      });
      if (!res.ok) {
        console.error("TTS request failed", await res.text().catch(() => res.statusText));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      if (!audioRef.current) audioRef.current = new Audio();
      audioRef.current.src = url;
      await audioRef.current.play();
    } catch (err) {
      // Playback here happens well after the original click (it's driven by an async
      // fetch response), so mobile browsers can silently block it as not being tied to
      // a user gesture — surface it instead of swallowing it so this is debuggable.
      console.error("Voice playback failed", err);
    }
  }

  function toggleVoice() {
    const next = !voiceOn;
    setVoiceOn(next);
    if (!next) return;

    // Mobile browsers (especially iOS Safari) only allow audio playback that's tied
    // directly to a user gesture. speak() runs later, inside an async callback after
    // a fetch resolves, which most mobile browsers do NOT count as a user gesture —
    // so its .play() call gets silently blocked. Priming/"unlocking" the audio element
    // here, synchronously inside this actual click handler, authorizes it to play
    // programmatically later in the same session.
    if (!audioRef.current) audioRef.current = new Audio();
    const audio = audioRef.current;
    // A tiny silent WAV — an element with no src at all has nothing to play, which
    // some browsers won't count as a genuine playback attempt for unlock purposes.
    audio.src =
      "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
    audio.muted = true;
    audio
      .play()
      .then(() => {
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      })
      .catch(() => {
        audio.muted = false;
      });
  }

  async function sendMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed || pending) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: trimmed }];
    setMessages(nextMessages);
    setInput("");
    setPending(true);
    setLastActions([]);

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map(({ role, content }) => ({ role, content })),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((m) => [...m, { role: "assistant", content: `Error: ${data.error ?? "request failed"}` }]);
        return;
      }

      setMessages((m) => [...m, { role: "assistant", content: data.reply, plan: data.plan }]);
      setLastActions(data.actions ?? []);
      speak(data.reply);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong reaching the assistant." }]);
    } finally {
      setPending(false);
    }
  }

  function toggleListening() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input isn't supported in this browser. Try Chrome or Edge.");
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      return;
    }

    const recognition: SpeechRecognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      sendMessage(transcript);
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <Card className="min-h-0 flex-1 overflow-hidden py-0">
        <CardContent className="flex h-full flex-col gap-3 overflow-y-auto p-3">
          {messages.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Ask about orders, inventory, printers, or tell me to create/update something — e.g. &quot;What&apos;s
              low on filament?&quot; or &quot;Create an order for Jane for 2 phone stands at $15 each.&quot;
              Configure the model and voice in Settings &gt; AI Assistant.
            </p>
          )}
          {messages.map((m, i) => (
            <div key={i} className={m.role === "user" ? "ml-auto max-w-[80%]" : "max-w-[80%]"}>
              {m.plan && (
                <details className="mb-1 rounded-md border border-dashed px-2 py-1 text-xs text-muted-foreground">
                  <summary className="cursor-pointer select-none">Plan</summary>
                  <pre className="mt-1 whitespace-pre-wrap font-sans">{m.plan}</pre>
                </details>
              )}
              <div
                className={`rounded-lg px-3 py-2 text-sm ${
                  m.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted"
                }`}
              >
                {m.content}
              </div>
            </div>
          ))}
          {pending && <p className="text-sm text-muted-foreground">Thinking...</p>}
        </CardContent>
      </Card>

      {lastActions.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {lastActions.map((a, i) => (
            <Badge key={i} variant={a.error ? "destructive" : "secondary"}>
              {a.tool}
            </Badge>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-center gap-2"
      >
        <Textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder="Ask the assistant..."
          className="h-9 min-h-9 flex-1 resize-none py-2"
          rows={1}
        />
        <Button
          type="button"
          variant={voiceOn ? "default" : "outline"}
          size="icon"
          onClick={toggleVoice}
          title="Toggle spoken replies"
        >
          {voiceOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
        </Button>
        <Button type="button" variant="outline" size="icon" onClick={toggleListening} title="Voice input">
          {listening ? <MicOff className="size-4" /> : <Mic className="size-4" />}
        </Button>
        <Button type="submit" size="icon" disabled={pending}>
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
