"use client";

import {
  BrowserSpeechRecognition,
  createSpeechRecognition,
} from "./speechInterview";

export type SttProviderMode = "groq-whisper" | "web-speech" | "type-fallback";

export interface SttCapabilities {
  groqConfigured: boolean;
  proxyConfigured: boolean;
  speechApiSupported: boolean;
  mediaRecorderSupported: boolean;
  activeMode: SttProviderMode;
  badgeLabel: string;
}

export interface WhisperSessionCallbacks {
  onMicLevel?: (level: number) => void;
  onVoiceActivity?: () => void;
  onPreviewTranscript?: (finalText: string, interimText: string) => void;
  onSpeechApiUnavailable?: (reason: string) => void;
}

export interface WhisperStopResult {
  transcript: string;
  engine: SttProviderMode;
  hadAudio: boolean;
  rateLimited?: boolean;
}

const WHISPER_INTERVIEW_PROMPT =
  "Indian English technical job interview with filler words like um, uh, actually, basically, like, matlab, you know, sort of, kind of";

let groqSttCooldownUntil = 0;

function getGroqSttEndpoint(): { url: string; headers: Record<string, string> } | null {
  const groqProxy = process.env.NEXT_PUBLIC_GROQ_PROXY_URL;
  const voiceProxy = process.env.NEXT_PUBLIC_VOICE_PROXY_URL;
  const groqKey = process.env.NEXT_PUBLIC_GROQ_API_KEY;

  if (groqProxy) {
    return { url: groqProxy, headers: {} };
  }
  if (voiceProxy) {
    return { url: `${voiceProxy.replace(/\/$/, "")}/stt`, headers: {} };
  }
  if (groqKey && Date.now() >= groqSttCooldownUntil) {
    return {
      url: "https://api.groq.com/openai/v1/audio/transcriptions",
      headers: { Authorization: `Bearer ${groqKey}` },
    };
  }
  return null;
}

function negotiateAudioMimeType(): { mimeType: string; fileName: string } {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return { mimeType: "", fileName: "interview-answer.webm" };
  }
  const candidates = [
    { mime: "audio/webm;codecs=opus", name: "interview-answer.webm" },
    { mime: "audio/webm", name: "interview-answer.webm" },
    { mime: "audio/mp4", name: "interview-answer.mp4" },
    { mime: "audio/ogg;codecs=opus", name: "interview-answer.ogg" },
  ];
  for (const c of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(c.mime)) {
        return { mimeType: c.mime, fileName: c.name };
      }
    } catch {
      // continue
    }
  }
  return { mimeType: "", fileName: "interview-answer.webm" };
}

/**
 * Inspects current STT availability cleanly without triggering permission prompts.
 */
export function getSttCapabilities(): SttCapabilities {
  const groqConfigured = Boolean(process.env.NEXT_PUBLIC_GROQ_API_KEY);
  const proxyConfigured = Boolean(process.env.NEXT_PUBLIC_GROQ_PROXY_URL || process.env.NEXT_PUBLIC_VOICE_PROXY_URL);
  const hasWindow = typeof window !== "undefined";
  const w = hasWindow
    ? (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
    : {};
  const speechApiSupported = Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  const mediaRecorderSupported = hasWindow && typeof MediaRecorder !== "undefined";

  let activeMode: SttProviderMode = "type-fallback";
  let badgeLabel = "Smart Type Mode";

  if ((groqConfigured || proxyConfigured) && mediaRecorderSupported) {
    activeMode = "groq-whisper";
    badgeLabel = "Whisper STT Ready";
  } else if (speechApiSupported) {
    activeMode = "web-speech";
    badgeLabel = "Browser Speech Ready";
  }

  return {
    groqConfigured,
    proxyConfigured,
    speechApiSupported,
    mediaRecorderSupported,
    activeMode,
    badgeLabel,
  };
}

class DualModeWhisperSttController {
  private stream: MediaStream | null = null;
  private recorder: MediaRecorder | null = null;
  private chunks: BlobPart[] = [];
  private recordMime = { mimeType: "", fileName: "interview-answer.webm" };

  private audioCtx: AudioContext | null = null;
  private rafId: number | null = null;

  private speechRec: BrowserSpeechRecognition | null = null;
  private active = false;
  private previewFinal = "";
  private previewInterim = "";

  public isRecording(): boolean {
    return this.active;
  }

  public getCurrentPreviewText(): { finalText: string; interimText: string } {
    return { finalText: this.previewFinal, interimText: this.previewInterim };
  }

  public async startCapture(callbacks: WhisperSessionCallbacks = {}): Promise<{ started: boolean; mode: SttProviderMode }> {
    this.abort();
    this.active = true;
    this.chunks = [];
    this.previewFinal = "";
    this.previewInterim = "";

    const caps = getSttCapabilities();
    let startedMedia = false;
    let mediaDeniedOrMissing = false;

    // 1. Start Web Audio MediaRecorder + AnalyserNode when available (works across Chrome, Firefox, Edge, Safari)
    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!this.active) {
          stream.getTracks().forEach((t) => t.stop());
          return { started: false, mode: "type-fallback" };
        }
        this.stream = stream;
        startedMedia = true;

        // Live Audio Level & Cross-Browser Voice Activity Monitor
        const Ctor =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctor) {
          try {
            const ctx = new Ctor();
            this.audioCtx = ctx;
            const src = ctx.createMediaStreamSource(stream);
            const analyser = ctx.createAnalyser();
            analyser.fftSize = 128;
            src.connect(analyser);
            const bins = new Uint8Array(analyser.frequencyBinCount);

            const tick = () => {
              if (!this.active) return;
              analyser.getByteFrequencyData(bins);
              let sum = 0;
              for (let i = 0; i < bins.length; i++) sum += bins[i];
              const level = Math.min(1, sum / (bins.length * 88));
              callbacks.onMicLevel?.(level);
              if (level > 0.085) {
                callbacks.onVoiceActivity?.();
              }
              this.rafId = window.requestAnimationFrame(tick);
            };
            this.rafId = window.requestAnimationFrame(tick);
          } catch {
            // AudioContext optional for recording
          }
        }

        if (caps.mediaRecorderSupported) {
          this.recordMime = negotiateAudioMimeType();
          const recOpts = this.recordMime.mimeType ? { mimeType: this.recordMime.mimeType } : undefined;
          const recorder = new MediaRecorder(stream, recOpts);
          recorder.ondataavailable = (ev) => {
            if (ev.data && ev.data.size > 0) {
              this.chunks.push(ev.data);
            }
          };
          recorder.start(300);
          this.recorder = recorder;
        }
      } catch (err) {
        startedMedia = false;
        const errName = err instanceof Error ? err.name : "";
        if (
          errName === "NotAllowedError" ||
          errName === "NotFoundError" ||
          errName === "NotReadableError" ||
          errName === "PermissionDeniedError"
        ) {
          mediaDeniedOrMissing = true;
        }
      }
    }

    if (mediaDeniedOrMissing) {
      this.active = false;
      callbacks.onSpeechApiUnavailable?.("Mic permission or hardware unavailable — switched to Type Response Mode.");
      return { started: false, mode: "type-fallback" };
    }

    // 2. Also run Web Speech API alongside MediaRecorder for instant interim preview & zero-key fallback
    const rec = createSpeechRecognition();
    if (rec) {
      rec.onresult = (ev) => {
        if (!this.active) return;
        let finals = "";
        let interims = "";
        for (let i = 0; i < ev.results.length; i++) {
          const piece = ev.results[i][0]?.transcript || "";
          if (ev.results[i].isFinal) finals += `${piece} `;
          else interims += piece;
        }
        this.previewFinal = finals.trim();
        this.previewInterim = interims.trim();
        callbacks.onVoiceActivity?.();
        callbacks.onPreviewTranscript?.(this.previewFinal, this.previewInterim);
      };

      rec.onerror = (ev) => {
        if (ev.error === "not-allowed" || ev.error === "audio-capture" || ev.error === "service-not-allowed") {
          if (!startedMedia) {
            this.abort();
            callbacks.onSpeechApiUnavailable?.("Mic permission unavailable — switched to Type Response Mode.");
          }
        }
      };

      rec.onend = () => {
        if (this.active && this.speechRec === rec) {
          try {
            rec.start();
          } catch {
            // Stop restarting cleanly if blocked
          }
        }
      };

      try {
        this.speechRec = rec;
        rec.start();
      } catch {
        this.speechRec = null;
      }
    }

    if (!startedMedia && !this.speechRec) {
      this.active = false;
      callbacks.onSpeechApiUnavailable?.("Mic unavailable in this browser — using Type Response Mode.");
      return { started: false, mode: "type-fallback" };
    }

    const mode: SttProviderMode =
      (caps.groqConfigured || caps.proxyConfigured) && startedMedia
        ? "groq-whisper"
        : this.speechRec
          ? "web-speech"
          : "type-fallback";

    return { started: true, mode };
  }

  private stopRecorderAndCollectBlob(): Promise<Blob | null> {
    const rec = this.recorder;
    if (!rec || rec.state === "inactive") {
      if (!this.chunks.length) return Promise.resolve(null);
      return Promise.resolve(new Blob(this.chunks, { type: this.recordMime.mimeType || "audio/webm" }));
    }
    return new Promise((resolve) => {
      const safety = window.setTimeout(() => {
        resolve(
          this.chunks.length > 0
            ? new Blob(this.chunks, { type: this.recordMime.mimeType || "audio/webm" })
            : null
        );
      }, 900);

      rec.onstop = () => {
        window.clearTimeout(safety);
        resolve(
          this.chunks.length > 0
            ? new Blob(this.chunks, { type: rec.mimeType || this.recordMime.mimeType || "audio/webm" })
            : null
        );
      };

      try {
        rec.stop();
      } catch {
        window.clearTimeout(safety);
        resolve(null);
      }
    });
  }

  private releaseStreams(): void {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.speechRec) {
      try {
        this.speechRec.onend = null;
        this.speechRec.onerror = null;
        this.speechRec.onresult = null;
        this.speechRec.stop();
      } catch {
        // ignore
      }
      this.speechRec = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.audioCtx) {
      void this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.recorder = null;
  }

  public abort(): void {
    this.active = false;
    this.releaseStreams();
    this.chunks = [];
    this.previewFinal = "";
    this.previewInterim = "";
  }

  public async stopAndTranscribe(): Promise<WhisperStopResult> {
    this.active = false;
    const previewFallback = `${this.previewFinal} ${this.previewInterim}`.trim();
    const fileName = this.recordMime.fileName || "interview-answer.webm";
    const blob = await this.stopRecorderAndCollectBlob();
    this.releaseStreams();
    this.chunks = [];

    const endpoint = getGroqSttEndpoint();
    if (endpoint && blob && blob.size >= 900) {
      try {
        const fd = new FormData();
        fd.append("file", blob, fileName);
        fd.append("model", "whisper-large-v3-turbo");
        fd.append("language", "en");
        fd.append("prompt", WHISPER_INTERVIEW_PROMPT);
        fd.append("response_format", "json");

        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 9000);
        const res = await fetch(endpoint.url, {
          method: "POST",
          signal: controller.signal,
          headers: endpoint.headers,
          body: fd,
        });
        window.clearTimeout(timer);

        if (res.status === 429) {
          groqSttCooldownUntil = Date.now() + 60_000;
          return {
            transcript: previewFallback,
            engine: previewFallback ? "web-speech" : "type-fallback",
            hadAudio: true,
            rateLimited: true,
          };
        }

        if (res.ok) {
          const data = (await res.json()) as { text?: string };
          const text = data.text?.trim();
          if (text) {
            return {
              transcript: text,
              engine: "groq-whisper",
              hadAudio: true,
            };
          }
        }
      } catch {
        // Fallback transparently to Web Speech preview
      }
    }

    return {
      transcript: previewFallback,
      engine: previewFallback ? "web-speech" : "type-fallback",
      hadAudio: Boolean(blob && blob.size > 0),
    };
  }
}

export const whisperSttEngine = new DualModeWhisperSttController();
