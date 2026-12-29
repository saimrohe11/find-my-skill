"use client";

export type InterviewVibe = "friendly" | "panel" | "strict";
export type InterviewLanguageFeel = "en-in" | "hinglish";
export type TtsEngineChoice = "auto" | "elevenlabs" | "groq-orpheus" | "gemini" | "kokoro" | "browser";
export type ActiveTtsTier = Exclude<TtsEngineChoice, "auto">;

export interface RealisticSpeakOptions {
  vibe?: InterviewVibe;
  engine?: TtsEngineChoice;
  muted?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface TtsCapabilities {
  elevenLabsConfigured: boolean;
  groqConfigured: boolean;
  geminiConfigured: boolean;
  proxyConfigured: boolean;
  kokoroReady: boolean;
  activeDefaultTier: ActiveTtsTier;
  badgeLabel: string;
}

interface KokoroModelHandle {
  generate: (
    text: string,
    opts?: { voice?: string; speed?: number }
  ) => Promise<{ audio: Float32Array; sampling_rate?: number }>;
}

const DEFAULT_ELEVENLABS_VOICE_ID = "21m00Tcm4TlvDq8ikWAM";

export function buildOrpheusTtsPayload(
  text: string,
  vibe: InterviewVibe = "friendly"
): {
  model: "canopylabs/orpheus-v1-english";
  input: string;
  voice: "hannah" | "diana";
  response_format: "wav";
} {
  const voice: "hannah" | "diana" = vibe === "friendly" ? "hannah" : "diana";
  const cue = vibe === "friendly" ? "[friendly]" : "[warm]";
  const clean = text.trim();
  const input = /^\[(warm|friendly|cheerful|calm)\]/i.test(clean) ? clean : `${cue} ${clean}`;
  return {
    model: "canopylabs/orpheus-v1-english",
    input: input.slice(0, 1400),
    voice,
    response_format: "wav",
  };
}

export function buildElevenLabsTtsConfig(
  text: string,
  voiceId?: string
): {
  url: string;
  body: {
    text: string;
    model_id: "eleven_flash_v2_5";
    voice_settings: { stability: number; similarity_boost: number };
  };
} {
  const resolvedVoice = (voiceId || process.env.NEXT_PUBLIC_ELEVENLABS_VOICE_ID || DEFAULT_ELEVENLABS_VOICE_ID).trim();
  return {
    url: `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(resolvedVoice)}/stream`,
    body: {
      text: text.trim().slice(0, 1500),
      model_id: "eleven_flash_v2_5",
      voice_settings: { stability: 0.48, similarity_boost: 0.78 },
    },
  };
}

export function getTtsCapabilities(
  override: TtsEngineChoice = "auto",
  kokoroReady = false
): TtsCapabilities {
  const proxyConfigured = Boolean(process.env.NEXT_PUBLIC_VOICE_PROXY_URL?.trim());
  const elevenLabsConfigured = Boolean(process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY?.trim());
  const groqConfigured = Boolean(process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim() || process.env.NEXT_PUBLIC_GROQ_PROXY_URL?.trim());
  const geminiConfigured = Boolean(process.env.NEXT_PUBLIC_GEMINI_API_KEY?.trim() || process.env.NEXT_PUBLIC_GEMINI_PROXY_URL?.trim());

  let activeDefaultTier: ActiveTtsTier = "browser";
  if (override !== "auto") {
    if (override === "kokoro" && !kokoroReady) {
      activeDefaultTier = "browser";
    } else {
      activeDefaultTier = override;
    }
  } else if (elevenLabsConfigured || proxyConfigured) {
    activeDefaultTier = elevenLabsConfigured ? "elevenlabs" : "groq-orpheus";
  } else if (groqConfigured) {
    activeDefaultTier = "groq-orpheus";
  } else if (geminiConfigured) {
    activeDefaultTier = "gemini";
  } else if (kokoroReady) {
    activeDefaultTier = "kokoro";
  } else {
    activeDefaultTier = "browser";
  }

  const labelMap: Record<ActiveTtsTier, string> = {
    elevenlabs: "ElevenLabs Flash Voice",
    "groq-orpheus": "Groq Orpheus Female",
    gemini: "Gemini Neural Aoede",
    kokoro: "HD Offline Kokoro-82M",
    browser: "Browser Neural Voice",
  };

  return {
    elevenLabsConfigured,
    groqConfigured,
    geminiConfigured,
    proxyConfigured,
    kokoroReady,
    activeDefaultTier,
    badgeLabel: labelMap[activeDefaultTier],
  };
}

interface DecodedClip {
  audioBuffer?: AudioBuffer;
  pcmSamples?: Float32Array;
  sampleRate?: number;
}

const FEMALE_VOICE_RANKERS: RegExp[] = [
  /microsoft\s+neerja\s+online.*natural/i,
  /microsoft\s+neerja/i,
  /google\s+uk\s+english\s+female/i,
  /google\s+us\s+english/i,
  /\bsamantha\b/i,
  /\bveena\b/i,
  /\bheera\b/i,
  /\bkaren\b/i,
  /\bzira\b/i,
  /natural.*(female|aria|jenny|sonia|libby|natasha|clara)/i,
  /female/i,
];

const MALE_BLOCKLIST = /\b(male|david|mark|ravi|prabhat|george|daniel|ryan|guy|alex|fred|hemant|kalpana-male|james|richard|william|thomas)\b/i;

class RealisticFemaleVoiceController {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private freqBins: Uint8Array<ArrayBuffer> | null = null;
  private activeSource: AudioBufferSourceNode | null = null;

  private muted = false;
  private speaking = false;
  private activeRunToken = 0;
  private fallbackCancelTimer: number | null = null;
  private synthSpeaking = false;
  private smoothedEnergy = 0;
  private syntheticPhase = 0;
  private ttsCooldownUntil = 0;
  private elevenLabsCooldownUntil = 0;
  private groqCooldownUntil = 0;
  private preferredEngine: TtsEngineChoice = "auto";
  private lastUsedTier: ActiveTtsTier | null = null;
  private kokoroModel: KokoroModelHandle | null = null;
  private kokoroPromise: Promise<KokoroModelHandle | null> | null = null;

  private clipCache = new Map<string, Promise<DecodedClip | null>>();

  public setPreferredEngine(engine: TtsEngineChoice): void {
    this.preferredEngine = engine;
  }

  public getPreferredEngine(): TtsEngineChoice {
    return this.preferredEngine;
  }

  public isKokoroReady(): boolean {
    return Boolean(this.kokoroModel);
  }

  public getLastUsedTier(): ActiveTtsTier | null {
    return this.lastUsedTier;
  }

  public async initKokoro(onProgress?: (status: string) => void): Promise<boolean> {
    if (typeof window === "undefined") return false;
    if (this.kokoroModel) return true;
    if (this.kokoroPromise) {
      const existing = await this.kokoroPromise;
      return Boolean(existing);
    }

    onProgress?.("Loading Kokoro-82M neural voice runtime...");
    this.kokoroPromise = (async () => {
      try {
        // Dynamic ESM URL import avoids Next.js static export bundling WASM binaries into ./out/
        const importEsm = new Function("u", "return import(u)") as (
          u: string
        ) => Promise<{
          KokoroTTS?: {
            from_pretrained: (
              id: string,
              opts?: { dtype?: string; device?: string }
            ) => Promise<KokoroModelHandle>;
          };
        }>;
        const mod = await importEsm("https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/dist/kokoro.web.js");
        if (!mod?.KokoroTTS?.from_pretrained) return null;
        onProgress?.("Downloading Kokoro-82M (af_heart) weights...");
        const tts = await mod.KokoroTTS.from_pretrained("onnx-community/Kokoro-82M-v1.0-ONNX", {
          dtype: "q8",
        });
        this.kokoroModel = tts;
        onProgress?.("Kokoro-82M HD Offline Voice ready");
        return tts;
      } catch {
        onProgress?.("Offline Kokoro unavailable — keeping instant neural voice");
        return null;
      } finally {
        if (!this.kokoroModel) {
          this.kokoroPromise = null;
        }
      }
    })();

    const loaded = await this.kokoroPromise;
    return Boolean(loaded);
  }

  private ensureAudioGraph(): { ctx: AudioContext; analyser: AnalyserNode; gain: GainNode } | null {
    if (typeof window === "undefined") return null;
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;

    if (!this.audioCtx) {
      try {
        const ctx = new Ctor();
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        analyser.smoothingTimeConstant = 0.72;
        const gain = ctx.createGain();
        gain.gain.value = this.muted ? 0 : 1;

        analyser.connect(gain);
        gain.connect(ctx.destination);

        this.audioCtx = ctx;
        this.analyser = analyser;
        this.gainNode = gain;
        this.freqBins = new Uint8Array(new ArrayBuffer(analyser.frequencyBinCount));
      } catch {
        return null;
      }
    }

    if (this.audioCtx.state === "suspended") {
      void this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx && this.analyser && this.gainNode
      ? { ctx: this.audioCtx, analyser: this.analyser, gain: this.gainNode }
      : null;
  }

  public unlock(): void {
    this.ensureAudioGraph();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setTargetAtTime(muted ? 0 : 1, this.audioCtx.currentTime, 0.03);
    }
    if (muted && typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public isSpeaking(): boolean {
    return this.speaking;
  }

  public getVocalEnergy(): number {
    if (!this.speaking || this.muted) {
      this.smoothedEnergy *= 0.78;
      return this.smoothedEnergy < 0.01 ? 0 : this.smoothedEnergy;
    }

    // Tier 1 / Tier 2 real Web Audio Analyser amplitude
    if (this.analyser && this.freqBins && !this.synthSpeaking && this.activeSource) {
      this.analyser.getByteFrequencyData(this.freqBins);
      let sum = 0;
      const limit = Math.min(28, this.freqBins.length);
      for (let i = 1; i < limit; i++) sum += this.freqBins[i];
      const normalized = Math.min(1, sum / (Math.max(1, limit - 1) * 145));
      this.smoothedEnergy = this.smoothedEnergy * 0.55 + normalized * 0.45;
      return this.smoothedEnergy;
    }

    // Tier 3 natural speechSynthesis syllable envelope
    if (this.synthSpeaking) {
      this.syntheticPhase += 0.24;
      const cadence =
        0.42 +
        Math.sin(this.syntheticPhase) * 0.22 +
        Math.sin(this.syntheticPhase * 2.3) * 0.16 +
        Math.cos(this.syntheticPhase * 0.65) * 0.09;
      const target = Math.max(0.14, Math.min(0.92, cadence));
      this.smoothedEnergy = this.smoothedEnergy * 0.5 + target * 0.5;
      return this.smoothedEnergy;
    }

    return 0;
  }

  public getFrequencyBars(count = 9): number[] {
    const base = this.getVocalEnergy();
    if (!this.speaking || this.muted) {
      return Array.from({ length: count }, () => 0.12);
    }

    if (this.analyser && this.freqBins && !this.synthSpeaking && this.activeSource) {
      this.analyser.getByteFrequencyData(this.freqBins);
      const mid = Math.floor(count / 2);
      return Array.from({ length: count }, (_, idx) => {
        const dist = Math.abs(idx - mid);
        const bin = Math.min(this.freqBins!.length - 1, 2 + dist * 3);
        const raw = this.freqBins![bin] / 215;
        return Math.max(0.16, Math.min(1, raw * 0.8 + base * 0.35));
      });
    }

    const mid = Math.floor(count / 2);
    return Array.from({ length: count }, (_, idx) => {
      const dist = Math.abs(idx - mid);
      const shape = 1 - dist * 0.14;
      const jitter = Math.abs(Math.sin(this.syntheticPhase * 1.4 + idx * 0.9)) * 0.26;
      return Math.max(0.16, Math.min(1, base * shape + jitter * shape));
    });
  }

  public stop(): void {
    this.activeRunToken++;
    this.speaking = false;
    this.synthSpeaking = false;
    this.smoothedEnergy = 0;

    if (this.fallbackCancelTimer !== null && typeof window !== "undefined") {
      window.clearTimeout(this.fallbackCancelTimer);
      this.fallbackCancelTimer = null;
    }

    if (this.activeSource) {
      try {
        this.activeSource.onended = null;
        this.activeSource.stop();
        this.activeSource.disconnect();
      } catch {
        // ignore stopped source
      }
      this.activeSource = null;
    }

    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  }

  private base64ToUint8Array(b64: string): Uint8Array<ArrayBuffer> {
    const clean = b64.replace(/\s/g, "");
    const bin = atob(clean);
    const ab = new ArrayBuffer(bin.length);
    const bytes = new Uint8Array(ab);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  private parsePcmSampleRate(mimeType: string): number {
    const match = mimeType.match(/rate=(\d+)/i);
    return match ? Number(match[1]) || 24000 : 24000;
  }

  private pcmInt16ToFloat32(bytes: Uint8Array): Float32Array {
    const count = Math.floor(bytes.byteLength / 2);
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      out[i] = view.getInt16(i * 2, true) / 32768;
    }
    return out;
  }

  private async fetchTier1GeminiTts(text: string, vibe: InterviewVibe): Promise<DecodedClip | null> {
    if (Date.now() < this.ttsCooldownUntil) return null;
    const proxyUrl = process.env.NEXT_PUBLIC_GEMINI_PROXY_URL;
    const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    if (!proxyUrl && !apiKey) return null;

    const endpoint = proxyUrl
      ? `${proxyUrl.replace(/\/$/, "")}/tts`
      : `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-tts:generateContent?key=${encodeURIComponent(
          apiKey || ""
        )}`;

    const voiceName = vibe === "strict" ? "Kore" : "Aoede";
    const promptText = `Speak naturally, warmly, and clearly like a real 29-year-old Indian corporate hiring manager on a video interview call, with natural conversational cadence and brief thoughtful pauses. Read only the exact dialogue below:\n\n${text}`;

    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7500);
      const res = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: promptText }] }],
          generationConfig: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      });
      window.clearTimeout(timeout);
      if (res.status === 429) {
        this.ttsCooldownUntil = Date.now() + 90_000;
        return null;
      }
      if (!res.ok) return null;

      const json = (await res.json()) as {
        candidates?: Array<{
          content?: {
            parts?: Array<{
              inlineData?: { mimeType?: string; data?: string };
            }>;
          };
        }>;
      };
      const inline = json.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!inline?.data) return null;

      const mimeType = inline.mimeType || "audio/L16;rate=24000";
      const bytes = this.base64ToUint8Array(inline.data);

      if (/L16|pcm/i.test(mimeType)) {
        const sampleRate = this.parsePcmSampleRate(mimeType);
        return { pcmSamples: this.pcmInt16ToFloat32(bytes), sampleRate };
      }

      const graph = this.ensureAudioGraph();
      if (!graph) return null;
      const decoded = await graph.ctx.decodeAudioData(bytes.buffer.slice(0));
      return { audioBuffer: decoded };
    } catch {
      return null;
    }
  }

  // Tier 1: ElevenLabs Flash v2.5 (optional Starter/Demo upgrade)
  private async fetchTier1ElevenLabs(text: string): Promise<DecodedClip | null> {
    if (Date.now() < this.elevenLabsCooldownUntil) return null;
    const elKey = process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY?.trim();
    const voiceProxy = process.env.NEXT_PUBLIC_VOICE_PROXY_URL?.trim();
    if (!elKey && !voiceProxy) return null;

    const cfg = buildElevenLabsTtsConfig(text);
    const endpoint = voiceProxy ? `${voiceProxy.replace(/\/$/, "")}/tts/elevenlabs` : cfg.url;

    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 7500);
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (elKey) headers["xi-api-key"] = elKey;

      const res = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers,
        body: JSON.stringify(voiceProxy ? { ...cfg.body, voiceId: process.env.NEXT_PUBLIC_ELEVENLABS_VOICE_ID } : cfg.body),
      });
      window.clearTimeout(timeout);

      if (res.status === 429 || res.status === 401 || res.status === 402) {
        this.elevenLabsCooldownUntil = Date.now() + 90_000;
        return null;
      }
      if (!res.ok) return null;

      const buf = await res.arrayBuffer();
      const graph = this.ensureAudioGraph();
      if (!graph) return null;
      const decoded = await graph.ctx.decodeAudioData(buf.slice(0));
      return { audioBuffer: decoded };
    } catch {
      return null;
    }
  }

  // Tier 2: Groq Orpheus Expressive Female TTS (100% Free with Groq key)
  private async fetchTier2GroqOrpheus(text: string, vibe: InterviewVibe): Promise<DecodedClip | null> {
    if (Date.now() < this.groqCooldownUntil) return null;
    const groqKey = process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim();
    const voiceProxy = process.env.NEXT_PUBLIC_VOICE_PROXY_URL?.trim();
    if (!groqKey && !voiceProxy) return null;

    const endpoint = voiceProxy
      ? `${voiceProxy.replace(/\/$/, "")}/tts/orpheus`
      : "https://api.groq.com/openai/v1/audio/speech";
    const payload = buildOrpheusTtsPayload(text, vibe);

    try {
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 8000);
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (groqKey) headers.Authorization = `Bearer ${groqKey}`;

      const res = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        headers,
        body: JSON.stringify(payload),
      });
      window.clearTimeout(timeout);

      if (res.status === 429 || res.status === 400 || res.status === 401 || res.status === 403) {
        this.groqCooldownUntil = Date.now() + (res.status === 429 ? 90_000 : 300_000);
        return null;
      }
      if (!res.ok) return null;

      const wavBuf = await res.arrayBuffer();
      const graph = this.ensureAudioGraph();
      if (!graph) return null;
      const decoded = await graph.ctx.decodeAudioData(wavBuf.slice(0));
      return { audioBuffer: decoded };
    } catch {
      return null;
    }
  }

  // Tier 4b: Lazy HD Offline Kokoro-82M WebGPU/WASM synthesis (zero server cost)
  private async synthesizeKokoroOffline(text: string): Promise<DecodedClip | null> {
    const model = this.kokoroModel;
    if (!model) return null;
    try {
      const out = await model.generate(text.trim().slice(0, 750), {
        voice: "af_heart",
        speed: 1.02,
      });
      if (!out?.audio?.length) return null;
      return {
        pcmSamples: out.audio,
        sampleRate: out.sampling_rate || 24000,
      };
    } catch {
      return null;
    }
  }

  private async loadOrSynthesizeClip(
    text: string,
    vibe: InterviewVibe,
    engineChoice: TtsEngineChoice = this.preferredEngine
  ): Promise<{ clip: DecodedClip; tier: ActiveTtsTier } | null> {
    if (engineChoice === "browser") return null;

    const cacheKey = `${engineChoice}::${vibe}::${text.trim()}`;
    const existing = this.clipCache.get(cacheKey);
    if (existing) {
      const cached = await existing;
      return cached ? { clip: cached, tier: engineChoice === "auto" ? getTtsCapabilities("auto", this.isKokoroReady()).activeDefaultTier : engineChoice } : null;
    }

    let resolvedTier: ActiveTtsTier = "browser";
    const promise = (async () => {
      if (engineChoice === "kokoro") {
        if (!this.kokoroModel) await this.initKokoro();
        const kClip = await this.synthesizeKokoroOffline(text);
        if (kClip) {
          resolvedTier = "kokoro";
          return kClip;
        }
        return null;
      }

      if (engineChoice === "elevenlabs") {
        const elClip = await this.fetchTier1ElevenLabs(text);
        if (elClip) {
          resolvedTier = "elevenlabs";
          return elClip;
        }
      }

      if (engineChoice === "groq-orpheus") {
        const gqClip = await this.fetchTier2GroqOrpheus(text, vibe);
        if (gqClip) {
          resolvedTier = "groq-orpheus";
          return gqClip;
        }
      }

      if (engineChoice === "gemini") {
        const gemClip = await this.fetchTier1GeminiTts(text, vibe);
        if (gemClip) {
          resolvedTier = "gemini";
          return gemClip;
        }
      }

      // Free-First Cascade (auto or graceful degradation if an explicit engine fails/rate-limits):
      // 1. ElevenLabs -> 2. Groq Orpheus -> 3. Gemini 2.5 Native TTS -> 4. Loaded Kokoro-82M
      if (engineChoice === "auto") {
        if (process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY?.trim()) {
          const elClip = await this.fetchTier1ElevenLabs(text);
          if (elClip) {
            resolvedTier = "elevenlabs";
            return elClip;
          }
        }
        if (
          process.env.NEXT_PUBLIC_GROQ_API_KEY?.trim() ||
          process.env.NEXT_PUBLIC_VOICE_PROXY_URL?.trim()
        ) {
          const orpheusClip = await this.fetchTier2GroqOrpheus(text, vibe);
          if (orpheusClip) {
            resolvedTier = "groq-orpheus";
            return orpheusClip;
          }
        }
        const gemClip = await this.fetchTier1GeminiTts(text, vibe);
        if (gemClip) {
          resolvedTier = "gemini";
          return gemClip;
        }
        if (this.kokoroModel) {
          const kClip = await this.synthesizeKokoroOffline(text);
          if (kClip) {
            resolvedTier = "kokoro";
            return kClip;
          }
        }
      }

      return null;
    })();

    if (this.clipCache.size > 16) {
      const firstKey = this.clipCache.keys().next().value;
      if (firstKey) this.clipCache.delete(firstKey);
    }
    this.clipCache.set(cacheKey, promise);
    const clip = await promise;
    if (!clip) {
      this.clipCache.delete(cacheKey);
      return null;
    }
    return { clip, tier: resolvedTier };
  }

  public prewarm(
    text: string,
    vibe: InterviewVibe = "friendly",
    engine: TtsEngineChoice = this.preferredEngine
  ): void {
    if (typeof window === "undefined" || !text.trim() || engine === "browser") return;
    void this.loadOrSynthesizeClip(text, vibe, engine);
  }

  private pickBestFemaleVoice(): SpeechSynthesisVoice | null {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;

    const nonMaleVoices = voices.filter((v) => !MALE_BLOCKLIST.test(v.name));
    for (const rx of FEMALE_VOICE_RANKERS) {
      const hit = nonMaleVoices.find((v) => rx.test(v.name));
      if (hit) return hit;
    }

    const indianEng = nonMaleVoices.find((v) => v.lang.toLowerCase() === "en-in");
    if (indianEng) return indianEng;
    const anyEngNonMale = nonMaleVoices.find((v) => v.lang.toLowerCase().startsWith("en"));
    return anyEngNonMale || nonMaleVoices[0] || null;
  }

  private playBufferClip(clip: DecodedClip, runToken: number, onEnd?: () => void): boolean {
    const graph = this.ensureAudioGraph();
    if (!graph) return false;

    let buffer = clip.audioBuffer;
    if (!buffer && clip.pcmSamples && clip.sampleRate) {
      buffer = graph.ctx.createBuffer(1, clip.pcmSamples.length, clip.sampleRate);
      buffer.getChannelData(0).set(clip.pcmSamples);
    }
    if (!buffer) return false;

    const src = graph.ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(graph.analyser);
    this.activeSource = src;
    this.synthSpeaking = false;

    src.onended = () => {
      if (this.activeSource === src) {
        this.activeSource = null;
      }
      if (this.activeRunToken !== runToken) return;
      this.speaking = false;
      this.smoothedEnergy = 0;
      onEnd?.();
    };

    try {
      src.start(0);
      return true;
    } catch {
      this.activeSource = null;
      return false;
    }
  }

  private speakTier3BrowserFemale(text: string, runToken: number, vibe: InterviewVibe, onEnd?: () => void): void {
    if (typeof window === "undefined") return;
    if (typeof window.speechSynthesis === "undefined") {
      const words = text.split(/\s+/).filter(Boolean).length;
      const ms = Math.min(4500, Math.max(1200, words * 190));
      this.synthSpeaking = true;
      this.fallbackCancelTimer = window.setTimeout(() => {
        if (this.activeRunToken !== runToken) return;
        this.speaking = false;
        this.synthSpeaking = false;
        onEnd?.();
      }, ms);
      return;
    }

    const chunks = text
      .split(/(?<=[.?!])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const list = chunks.length > 0 ? chunks : [text];
    const femaleVoice = this.pickBestFemaleVoice();
    this.synthSpeaking = true;

    let idx = 0;
    const totalWords = text.split(/\s+/).filter(Boolean).length;
    // Failsafe so headless/autoplay-restricted environments never freeze waiting on speechSynthesis.onend
    this.fallbackCancelTimer = window.setTimeout(() => {
      if (this.activeRunToken !== runToken) return;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
      this.speaking = false;
      this.synthSpeaking = false;
      onEnd?.();
    }, Math.min(18000, Math.max(2200, totalWords * 420)));

    const speakNext = () => {
      if (this.activeRunToken !== runToken) return;
      if (idx >= list.length) {
        if (this.fallbackCancelTimer !== null) {
          window.clearTimeout(this.fallbackCancelTimer);
          this.fallbackCancelTimer = null;
        }
        this.speaking = false;
        this.synthSpeaking = false;
        onEnd?.();
        return;
      }

      const chunk = list[idx++];
      try {
        const utter = new SpeechSynthesisUtterance(chunk);
        if (femaleVoice) utter.voice = femaleVoice;
        utter.lang = femaleVoice?.lang || "en-IN";
        utter.pitch = vibe === "strict" ? 1.02 : 1.08;
        utter.rate = vibe === "strict" ? 1.0 : 0.96;
        utter.volume = this.muted ? 0 : 1;

        utter.onend = () => {
          if (this.activeRunToken !== runToken) return;
          window.setTimeout(speakNext, 180);
        };
        utter.onerror = () => {
          if (this.activeRunToken !== runToken) return;
          window.setTimeout(speakNext, 120);
        };
        window.speechSynthesis.speak(utter);
      } catch {
        this.speaking = false;
        this.synthSpeaking = false;
        onEnd?.();
      }
    };

    try {
      window.speechSynthesis.cancel();
      speakNext();
    } catch {
      this.speaking = false;
      this.synthSpeaking = false;
      onEnd?.();
    }
  }

  public async speak(text: string, opts: RealisticSpeakOptions = {}): Promise<void> {
    const clean = text.trim();
    if (!clean) {
      opts.onEnd?.();
      return;
    }

    this.stop();
    const runToken = this.activeRunToken;
    if (opts.muted !== undefined) {
      this.setMuted(opts.muted);
    }

    this.speaking = true;
    opts.onStart?.();

    const vibe = opts.vibe || "friendly";
    if (this.muted) {
      // Timed visual subtitle pacing while muted
      const words = clean.split(/\s+/).filter(Boolean).length;
      const ms = Math.min(5500, Math.max(1200, words * 175));
      this.fallbackCancelTimer = window.setTimeout(() => {
        if (this.activeRunToken !== runToken) return;
        this.speaking = false;
        opts.onEnd?.();
      }, ms);
      return;
    }

    const engine = opts.engine || this.preferredEngine;
    const neuralResult = await this.loadOrSynthesizeClip(clean, vibe, engine);
    if (this.activeRunToken !== runToken) return;

    if (neuralResult) {
      this.lastUsedTier = neuralResult.tier;
      const ok = this.playBufferClip(neuralResult.clip, runToken, opts.onEnd);
      if (ok) return;
    }

    this.lastUsedTier = "browser";
    this.speakTier3BrowserFemale(clean, runToken, vibe, opts.onEnd);
  }
}

export const ananyaVoiceEngine = new RealisticFemaleVoiceController();
