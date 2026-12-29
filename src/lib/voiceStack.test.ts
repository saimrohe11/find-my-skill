import assert from "node:assert/strict";
import {
  buildElevenLabsTtsConfig,
  buildOrpheusTtsPayload,
  getTtsCapabilities,
} from "./realisticVoiceEngine";
import { getSttCapabilities } from "./whisperSttEngine";

// 1. Verify Groq Orpheus TTS payload formatting (Hannah for friendly, Diana for panel/strict + emotional cue)
{
  const friendlyPayload = buildOrpheusTtsPayload("Tell me about a SQL query you optimized.", "friendly");
  assert.equal(friendlyPayload.model, "canopylabs/orpheus-v1-english");
  assert.equal(friendlyPayload.voice, "hannah");
  assert.equal(friendlyPayload.response_format, "wav");
  assert.ok(friendlyPayload.input.startsWith("[friendly] "), `Expected [friendly] prefix, got ${friendlyPayload.input}`);

  const panelPayload = buildOrpheusTtsPayload("Explain normalization in relational schemas.", "panel");
  assert.equal(panelPayload.voice, "diana");
  assert.ok(panelPayload.input.startsWith("[warm] "), `Expected [warm] prefix, got ${panelPayload.input}`);

  const alreadyTagged = buildOrpheusTtsPayload("[warm] Welcome to the interview.", "strict");
  assert.equal(alreadyTagged.voice, "diana");
  assert.equal(alreadyTagged.input, "[warm] Welcome to the interview.");
}

// 2. Verify ElevenLabs Flash v2.5 stream config
{
  const cfg = buildElevenLabsTtsConfig("Good morning, let's get started.", "testVoice123");
  assert.equal(cfg.url, "https://api.elevenlabs.io/v1/text-to-speech/testVoice123/stream");
  assert.equal(cfg.body.model_id, "eleven_flash_v2_5");
  assert.equal(cfg.body.voice_settings.stability, 0.48);
  assert.equal(cfg.body.voice_settings.similarity_boost, 0.78);
}

// 3. Verify Free-First TTS cascade capability resolution across env combos
{
  const savedEnv = {
    el: process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY,
    groq: process.env.NEXT_PUBLIC_GROQ_API_KEY,
    gemini: process.env.NEXT_PUBLIC_GEMINI_API_KEY,
    proxy: process.env.NEXT_PUBLIC_VOICE_PROXY_URL,
    gproxy: process.env.NEXT_PUBLIC_GROQ_PROXY_URL,
  };

  try {
    delete process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY;
    delete process.env.NEXT_PUBLIC_GROQ_API_KEY;
    delete process.env.NEXT_PUBLIC_GEMINI_API_KEY;
    delete process.env.NEXT_PUBLIC_VOICE_PROXY_URL;
    delete process.env.NEXT_PUBLIC_GROQ_PROXY_URL;

    // Zero-key unlimited fallback
    const zeroKey = getTtsCapabilities("auto", false);
    assert.equal(zeroKey.activeDefaultTier, "browser");
    assert.equal(zeroKey.badgeLabel, "Browser Neural Voice");

    // Lazy Kokoro enabled without keys
    const kokoroFallback = getTtsCapabilities("auto", true);
    assert.equal(kokoroFallback.activeDefaultTier, "kokoro");

    // Gemini only
    process.env.NEXT_PUBLIC_GEMINI_API_KEY = "demo-gem";
    assert.equal(getTtsCapabilities("auto", false).activeDefaultTier, "gemini");

    // Groq key beats Gemini in auto free-first cascade and activates Whisper STT when browser MediaRecorder exists
    process.env.NEXT_PUBLIC_GROQ_API_KEY = "demo-groq";
    const groqCaps = getTtsCapabilities("auto", false);
    assert.equal(groqCaps.activeDefaultTier, "groq-orpheus");
    assert.equal(groqCaps.badgeLabel, "Groq Orpheus Female");

    const prevWindow = (globalThis as unknown as { window?: unknown }).window;
    const prevMediaRecorder = (globalThis as unknown as { MediaRecorder?: unknown }).MediaRecorder;
    try {
      // Without browser MediaRecorder (Node SSR)
      const ssrStt = getSttCapabilities();
      assert.equal(ssrStt.groqConfigured, true);
      assert.equal(ssrStt.activeMode, "type-fallback");

      // With simulated browser MediaRecorder + SpeechRecognition
      (globalThis as unknown as { window?: unknown }).window = { SpeechRecognition: function MockSpeechRec() {} };
      (globalThis as unknown as { MediaRecorder?: unknown }).MediaRecorder = function MockMediaRecorder() {};
      const sttCaps = getSttCapabilities();
      assert.equal(sttCaps.groqConfigured, true);
      assert.equal(sttCaps.activeMode, "groq-whisper");
      assert.equal(sttCaps.badgeLabel, "Whisper STT Ready");

      // When Groq is absent in browser, Web Speech takes over seamlessly
      delete process.env.NEXT_PUBLIC_GROQ_API_KEY;
      const webSpeechCaps = getSttCapabilities();
      assert.equal(webSpeechCaps.activeMode, "web-speech");
      assert.equal(webSpeechCaps.badgeLabel, "Browser Speech Ready");
    } finally {
      (globalThis as unknown as { window?: unknown }).window = prevWindow;
      (globalThis as unknown as { MediaRecorder?: unknown }).MediaRecorder = prevMediaRecorder;
    }

    // ElevenLabs optional upgrade beats Groq when explicitly configured
    process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY = "demo-el";
    assert.equal(getTtsCapabilities("auto", false).activeDefaultTier, "elevenlabs");
  } finally {
    process.env.NEXT_PUBLIC_ELEVENLABS_API_KEY = savedEnv.el;
    process.env.NEXT_PUBLIC_GROQ_API_KEY = savedEnv.groq;
    process.env.NEXT_PUBLIC_GEMINI_API_KEY = savedEnv.gemini;
    process.env.NEXT_PUBLIC_VOICE_PROXY_URL = savedEnv.proxy;
    process.env.NEXT_PUBLIC_GROQ_PROXY_URL = savedEnv.gproxy;
  }
}

console.log("All Free-First Voice Stack (Whisper + Orpheus/ElevenLabs/Gemini/Kokoro) tests passed!");
