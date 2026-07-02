"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Mic, MicOff, Send, Volume2, VolumeX } from "lucide-react";

type ChatMessage = { role: "user" | "assistant"; content: string };

export function MobileChat() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  function scrollToBottom() {
    requestAnimationFrame(() => {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
    });
  }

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
    scrollToBottom();

    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: nextMessages }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((m) => [...m, { role: "assistant", content: `Error: ${data.error ?? "request failed"}` }]);
        return;
      }

      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
      speak(data.reply);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Something went wrong reaching the assistant." }]);
    } finally {
      setPending(false);
      scrollToBottom();
    }
  }

  function toggleListening() {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Voice input isn't supported in this browser.");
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
    <div className="flex min-h-0 flex-1 flex-col bg-background">
      <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 pt-4 pb-2">
        {messages.length === 0 && (
          <p className="pt-8 text-center text-sm text-muted-foreground">
            Ask me anything about orders, inventory, printers, or tell me to get something done.
          </p>
        )}
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-[15px] leading-snug ${
              m.role === "user" ? "ml-auto bg-primary text-primary-foreground" : "mr-auto bg-muted"
            }`}
          >
            {m.content}
          </div>
        ))}
        {pending && <p className="text-sm text-muted-foreground">Thinking...</p>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="flex items-end gap-2 border-t bg-background p-3"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              sendMessage(input);
            }
          }}
          placeholder="Message..."
          rows={1}
          className="max-h-32 min-h-11 flex-1 resize-none rounded-full border bg-muted px-4 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-ring"
        />
        <Button
          type="button"
          variant={voiceOn ? "default" : "outline"}
          size="icon"
          className="size-11 shrink-0 rounded-full"
          onClick={toggleVoice}
        >
          {voiceOn ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          className="size-11 shrink-0 rounded-full"
          onClick={toggleListening}
        >
          {listening ? <MicOff className="size-5" /> : <Mic className="size-5" />}
        </Button>
        <Button type="submit" size="icon" className="size-11 shrink-0 rounded-full" disabled={pending}>
          <Send className="size-5" />
        </Button>
      </form>
    </div>
  );
}
