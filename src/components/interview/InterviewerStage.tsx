"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useReducedMotion } from "framer-motion";
import {
  Captions,
  Keyboard,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Send,
  Video,
  VideoOff,
  Volume2,
  VolumeX,
} from "lucide-react";
import { ananyaVoiceEngine } from "@/lib/realisticVoiceEngine";

export type CallParticipantState =
  | "ananya-speaking"
  | "listening"
  | "silence-countdown"
  | "transcribing"
  | "thinking";

export interface InterviewerStageProps {
  trackShortTitle: string;
  turnIndex: number;
  totalTurns: number;
  callSeconds: number;
  callState: CallParticipantState;
  subtitleText: string;
  studentInitials: string;
  muted: boolean;
  onToggleMute: () => void;
  micActive: boolean;
  micLevel: number;
  onToggleMic: () => void;
  onDoneSpeaking: () => void;
  onCancelSilenceCountdown: () => void;
  silenceCountdownSec: number | null;
  typeModeOpen: boolean;
  onToggleTypeMode: () => void;
  typedValue: string;
  onChangeTypedValue: (val: string) => void;
  onSubmitTyped: () => void;
  onReplayLastLine: () => void;
  onEndCall: () => void;
  cameraOn: boolean;
  onToggleCamera: () => void;
  selfStream: MediaStream | null;
  micUnavailableReason?: string | null;
  audioEngineLabel?: string;
}

function formatClock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function InterviewerStage({
  trackShortTitle,
  turnIndex,
  totalTurns,
  callSeconds,
  callState,
  subtitleText,
  studentInitials,
  muted,
  onToggleMute,
  micActive,
  micLevel,
  onToggleMic,
  onDoneSpeaking,
  onCancelSilenceCountdown,
  silenceCountdownSec,
  typeModeOpen,
  onToggleTypeMode,
  typedValue,
  onChangeTypedValue,
  onSubmitTyped,
  onReplayLastLine,
  onEndCall,
  cameraOn,
  onToggleCamera,
  selfStream,
  micUnavailableReason,
  audioEngineLabel,
}: InterviewerStageProps) {
  const reduced = useReducedMotion();
  const [subtitlesOn, setSubtitlesOn] = useState(true);

  const portraitWrapRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const eqBarRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const selfVideoRef = useRef<HTMLVideoElement | null>(null);

  const optionalVideosEnabled = process.env.NEXT_PUBLIC_ANANYA_VIDEO_ENABLED === "true";

  // Attach local PiP webcam stream strictly in-browser (never uploaded)
  useEffect(() => {
    const vid = selfVideoRef.current;
    if (!vid) return;
    if (cameraOn && selfStream) {
      vid.srcObject = selfStream;
      void vid.play().catch(() => {});
    } else {
      vid.srcObject = null;
    }
  }, [cameraOn, selfStream]);

  // 60fps Living Presence & Studio Equalizer loop reading real Web Audio Analyser amplitude
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    let phase = 0;

    const tick = () => {
      phase += 0.032;
      const speaking = callState === "ananya-speaking";
      const energy = speaking ? ananyaVoiceEngine.getVocalEnergy() : 0;
      const bars = speaking ? ananyaVoiceEngine.getFrequencyBars(9) : null;

      if (portraitWrapRef.current) {
        const breathY = Math.sin(phase) * 1.8 - energy * 2.2;
        const scale = 1.006 + Math.sin(phase * 0.7) * 0.006 + energy * 0.014;
        portraitWrapRef.current.style.transform = `translate3d(0, ${breathY.toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      }

      if (haloRef.current) {
        haloRef.current.style.opacity = speaking ? (0.35 + energy * 0.65).toFixed(2) : "0";
      }

      for (let i = 0; i < 9; i++) {
        const barEl = eqBarRefs.current[i];
        if (!barEl) continue;
        const amp = bars ? bars[i] : 0.14;
        barEl.style.height = `${Math.round(amp * 100)}%`;
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [callState, reduced]);

  const statusText =
    callState === "ananya-speaking"
      ? "Speaking..."
      : callState === "transcribing"
        ? "Transcribing voice..."
        : callState === "thinking"
          ? "Thinking..."
          : callState === "silence-countdown"
            ? `Sending in ${silenceCountdownSec?.toFixed(1) || "1.5"}s...`
            : micActive
              ? "Listening to you..."
              : "Your turn — Mic or Type";

  return (
    <div className="space-y-3">
      {/* Main 16:9 Video-Call Frame */}
      <div className="relative aspect-[16/10] sm:aspect-video w-full overflow-hidden rounded-3xl border border-slate-800 bg-[#070B14] shadow-2xl">
        {/* Luminous Speaking Key-Light Halo around frame when Ananya talks */}
        <div
          ref={haloRef}
          aria-hidden="true"
          className="pointer-events-none absolute -inset-[2px] z-10 rounded-3xl transition-opacity duration-200"
          style={{
            opacity: 0,
            boxShadow:
              "inset 0 0 0 2.5px rgba(249,115,22,0.75), inset 0 0 42px rgba(20,70,200,0.45)",
          }}
        />

        {/* Living Portrait Layer (or Plug-and-Play Video Loop when configured) */}
        <div ref={portraitWrapRef} className="relative h-full w-full will-change-transform">
          <Image
            src="/images/interviewer-ananya.png"
            alt="Ananya Sharma — Senior Talent Partner conducting live video interview"
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 68vw"
            className="object-cover object-center select-none"
          />

          {optionalVideosEnabled && (
            <>
              <video
                src="/videos/ananya-idle.mp4"
                autoPlay
                muted
                loop
                playsInline
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                  callState === "ananya-speaking" ? "opacity-0" : "opacity-100"
                }`}
              />
              <video
                src="/videos/ananya-speaking.mp4"
                autoPlay
                muted
                loop
                playsInline
                className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
                  callState === "ananya-speaking" ? "opacity-100" : "opacity-0"
                }`}
              />
            </>
          )}
        </div>

        {/* Cinematic Dark Vignette for Crisp HUD Readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,11,20,0.72) 0%, rgba(7,11,20,0.08) 28%, rgba(7,11,20,0.12) 64%, rgba(7,11,20,0.88) 100%)",
          }}
        />

        {/* Top HUD Row */}
        <div className="absolute top-3 inset-x-3 sm:top-4 sm:inset-x-4 z-20 flex flex-wrap items-center justify-between gap-2">
          {/* Top-Left Live Status & 9-Bar Studio Equalizer */}
          <div className="flex items-center gap-2.5 rounded-full border border-white/15 bg-[#0B1120]/80 px-3 py-1.5 backdrop-blur-md text-white shadow-lg">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-extrabold uppercase tracking-wider text-emerald-300">
              <span
                className={`h-2 w-2 rounded-full ${
                  callState === "ananya-speaking" ? "bg-[#F97316] animate-pulse" : "bg-[#10B981] animate-pulse"
                }`}
              />
              LIVE · {formatClock(callSeconds)}
            </span>
            <span className="h-3 w-px bg-white/20 hidden sm:inline-block" />
            <span className="text-[11px] font-bold text-white hidden sm:inline">
              Ananya Sharma · Talent Lead
            </span>
            <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-semibold text-[#38BDF8]">
              {statusText}
            </span>

            {/* 9-Bar Equalizer */}
            <div className="hidden sm:flex items-center gap-0.5 h-3.5 px-1" aria-hidden="true">
              {Array.from({ length: 9 }).map((_, idx) => (
                <span
                  key={idx}
                  ref={(el) => {
                    eqBarRefs.current[idx] = el;
                  }}
                  className="w-0.5 rounded-full bg-gradient-to-t from-[#1446C8] via-[#38BDF8] to-[#F97316] transition-[height] duration-75"
                  style={{ height: "16%" }}
                />
              ))}
            </div>
          </div>

          {/* Top-Right Round Track Pill & Audio/Subtitle Toggles */}
          <div className="flex items-center gap-1.5">
            <span className="rounded-full border border-white/15 bg-[#0B1120]/80 px-3 py-1.5 font-mono text-[10px] font-bold uppercase text-white backdrop-blur-md shadow-lg">
              {trackShortTitle} · Turn {Math.min(turnIndex, totalTurns)}/{totalTurns}
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? "Unmute Ananya voice" : "Mute Ananya voice"}
              title={muted ? "Unmute Ananya voice" : "Mute Ananya voice"}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-[#0B1120]/80 text-white hover:bg-white/20 backdrop-blur-md"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-[#34D399]" />}
            </button>
            <button
              type="button"
              onClick={() => setSubtitlesOn((s) => !s)}
              aria-label={subtitlesOn ? "Hide subtitles" : "Show subtitles"}
              title="SUBTITLES ON/OFF"
              className={`hidden sm:inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 font-mono text-[10px] font-bold backdrop-blur-md ${
                subtitlesOn
                  ? "border-[#38BDF8]/50 bg-[#1446C8]/75 text-white"
                  : "border-white/15 bg-[#0B1120]/80 text-slate-300"
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              <span>{subtitlesOn ? "CC ON" : "CC OFF"}</span>
            </button>
          </div>
        </div>

        {/* Bottom-Center Synchronized Glass Subtitles */}
        {subtitlesOn && subtitleText && (
          <div className="pointer-events-none absolute bottom-16 sm:bottom-20 inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 z-20 sm:w-[76%] max-w-2xl text-center">
            <div className="inline-block rounded-2xl border border-white/15 bg-[#0B1120]/86 px-4 py-2.5 backdrop-blur-md shadow-2xl">
              <p className="text-xs sm:text-sm font-medium leading-relaxed text-white">
                {subtitleText}
              </p>
            </div>
          </div>
        )}

        {/* Bottom-Right Student Self-View Camera PiP */}
        <div
          title="100% local camera — never uploaded"
          className="hidden sm:flex absolute bottom-4 right-4 z-20 h-[100px] w-[160px] flex-col justify-between overflow-hidden rounded-2xl border border-white/25 bg-[#0F172A]/90 shadow-2xl"
        >
          {cameraOn && selfStream ? (
            <video
              ref={selfVideoRef}
              autoPlay
              muted
              playsInline
              className="h-full w-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#1446C8]/50 to-[#0B1120]">
              <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/30 bg-white/15 font-mono text-sm font-extrabold text-white">
                {studentInitials}
              </span>
              <span className="mt-1 font-mono text-[9px] text-slate-300">Cam Off (Local)</span>
            </div>
          )}

          {/* Live Mic Audio Ring Overlay inside Self-View PiP */}
          <div className="absolute bottom-1.5 inset-x-2 flex items-center justify-between text-[9px] font-mono text-white drop-shadow">
            <span className="rounded bg-black/65 px-1.5 py-0.5">You · Local</span>
            <span
              className={`h-2.5 w-2.5 rounded-full border border-white/50 ${
                micActive ? "bg-[#10B981]" : "bg-slate-500"
              }`}
              style={{
                transform: micActive ? `scale(${1 + Math.min(0.6, micLevel * 0.7)})` : undefined,
              }}
            />
          </div>
        </div>
      </div>

      {/* Floating Google-Meet Style Call Control Dock */}
      <div className="rounded-2xl border border-slate-800 bg-[#0F172A] px-4 py-3 text-white shadow-xl space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left Quick Info */}
          <div className="hidden md:block text-[11px] text-slate-300 max-w-[230px] truncate">
            {micUnavailableReason ||
              (callState === "transcribing"
                ? "Running Whisper transcription..."
                : micActive
                  ? "Hands-free auto-send after 2.4s silence"
                  : audioEngineLabel || "Tap Mic to speak or Type Instead")}
          </div>

          {/* Center Tactile Dock Controls */}
          <div className="mx-auto flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
            {callState === "silence-countdown" ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onDoneSpeaking}
                  className="tap-target rounded-full bg-[#10B981] hover:bg-[#059669] px-5 py-2.5 text-xs font-extrabold text-[#0B1120] shadow-lg"
                >
                  Sending to Ananya ({silenceCountdownSec?.toFixed(1)}s) · Send Now
                </button>
                <button
                  type="button"
                  onClick={onCancelSilenceCountdown}
                  className="tap-target rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-xs font-bold text-white"
                >
                  Keep Talking
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={callState === "thinking" || callState === "transcribing" || callState === "ananya-speaking"}
                onClick={micActive ? onDoneSpeaking : onToggleMic}
                className={`tap-target relative inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs sm:text-sm font-extrabold shadow-lg transition-all disabled:opacity-45 ${
                  micActive
                    ? "bg-[#10B981] hover:bg-[#059669] text-[#0B1120]"
                    : "btn-cobalt-sheen bg-[#1446C8] hover:bg-[#1D4ED8] text-white"
                }`}
              >
                {micActive ? <Mic className="h-4 w-4 animate-pulse" /> : <MicOff className="h-4 w-4" />}
                <span>
                  {callState === "transcribing"
                    ? "Transcribing Voice..."
                    : callState === "thinking"
                      ? "Ananya Reviewing..."
                      : callState === "ananya-speaking"
                        ? "Ananya Speaking..."
                        : micActive
                          ? "Listening — Tap When Done"
                          : "Start Speaking"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleCamera}
              aria-label={cameraOn ? "Turn camera off" : "Turn camera on"}
              title="Toggle optional local self-view camera (never uploaded)"
              className={`flex h-11 w-11 items-center justify-center rounded-full border transition-colors ${
                cameraOn
                  ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                  : "border-white/15 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              {cameraOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={onReplayLastLine}
              aria-label="Replay Ananya question"
              title="Replay Ananya's last line"
              className="flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTypeMode}
              aria-label="Type Instead"
              title="Switch to Type Response"
              className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold transition-colors ${
                typeModeOpen
                  ? "border-[#F97316] bg-[#F97316]/25 text-[#FDBA74]"
                  : "border-white/15 bg-white/10 text-white hover:bg-white/20"
              }`}
            >
              <Keyboard className="h-4 w-4" />
              <span className="hidden sm:inline">Type Response</span>
            </button>

            <button
              type="button"
              onClick={onEndCall}
              aria-label="End and score interview call"
              title="End & Score Call"
              className="inline-flex h-11 items-center gap-1.5 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] px-4 text-xs font-extrabold text-white shadow-lg"
            >
              <PhoneOff className="h-4 w-4" />
              <span className="hidden sm:inline">End &amp; Score</span>
            </button>
          </div>

          <div className="hidden lg:block font-mono text-[10px] text-slate-400">
            Privacy: Local Cam
          </div>
        </div>

        {/* Inline Type-Instead Input Drawer */}
        {typeModeOpen && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmitTyped();
            }}
            className="flex flex-col sm:flex-row gap-2 border-t border-white/10 pt-3"
          >
            <input
              id="ananya-type-input"
              type="text"
              value={typedValue}
              onChange={(e) => onChangeTypedValue(e.target.value)}
              disabled={callState === "thinking" || callState === "transcribing"}
              placeholder="Type or edit your spoken answer here and hit Send to Ananya..."
              aria-label="Type your interview answer"
              className="h-11 flex-1 rounded-xl border border-white/20 bg-white/10 px-4 text-xs sm:text-sm text-white placeholder:text-slate-400 focus:border-[#38BDF8] focus:outline-none"
            />
            <button
              type="submit"
              disabled={callState === "thinking" || callState === "transcribing" || !typedValue.trim()}
              className="tap-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] px-5 text-xs font-extrabold text-[#0B1120] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
              <span>Send to Ananya</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
