"use client";

import { useEffect, useState } from "react";

const AUDIO_PREF_KEY = "fms_micro_audio_enabled_v1";
const AUDIO_CHANGE_EVENT = "fms-audio-pref-change";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return null;
  if (!sharedCtx) {
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    try {
      sharedCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

/**
 * Checks whether tactile Web Audio feedback is enabled (muted by default until user opt-in).
 */
export function isMicroAudioEnabled(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(AUDIO_PREF_KEY) === "true";
  } catch {
    return false;
  }
}

/**
 * Enables or mutes Web Audio micro-SFX across components and broadcasts the state change.
 */
export function setMicroAudioEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(AUDIO_PREF_KEY, enabled ? "true" : "false");
    window.dispatchEvent(new CustomEvent(AUDIO_CHANGE_EVENT, { detail: enabled }));
  } catch {
    // Ignore storage error
  }
}

/**
 * React hook keeping any mute/unmute toggle synchronized with localStorage state.
 */
export function useMicroAudio(): { enabled: boolean; toggle: () => void } {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => setEnabled(isMicroAudioEnabled()));
    const onSync = () => setEnabled(isMicroAudioEnabled());
    window.addEventListener(AUDIO_CHANGE_EVENT, onSync);
    window.addEventListener("storage", onSync);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener(AUDIO_CHANGE_EVENT, onSync);
      window.removeEventListener("storage", onSync);
    };
  }, []);

  const toggle = () => {
    const next = !isMicroAudioEnabled();
    setMicroAudioEnabled(next);
    setEnabled(next);
    if (next) playTickClick(true);
  };

  return { enabled, toggle };
}

/**
 * Ultra-short (<35ms, volume <= 0.05) tactile mechanical click when picking a scan option or pill.
 */
export function playTickClick(force = false): void {
  if (!force && !isMicroAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.028);

    gain.gain.setValueAtTime(0.045, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.032);
  } catch {
    // Safe fallback
  }
}

/**
 * Crisp damped rubber-stamp thud for the 6-Second Brutal Recruiter ATS Stamp landing.
 */
export function playStampThud(): void {
  if (!isMicroAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(46, now + 0.075);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  } catch {
    // Safe fallback
  }
}

/**
 * Soft two-note warm chime when completing Voice Mock Interview or claiming a Badge.
 */
export function playWarmChime(): void {
  if (!isMicroAudioEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const notes = [523.25, 783.99];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const start = now + i * 0.085;
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, start);

      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.045, start + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.24);
    });
  } catch {
    // Safe fallback
  }
}
