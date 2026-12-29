"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import {
  Award,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  RotateCcw,
  Share2,
  Sparkles,
  Volume2,
} from "lucide-react";
import { SKILL_TRACKS } from "@/data/skills";
import { loadAssessmentResult } from "@/lib/sessionStore";
import { loadParsedResumeSession } from "@/lib/resumeParser";
import {
  ananyaVoiceEngine,
  getTtsCapabilities,
  InterviewLanguageFeel,
  InterviewVibe,
  TtsEngineChoice,
} from "@/lib/realisticVoiceEngine";
import {
  buildAnanyaClosingLine,
  buildAnanyaOpeningGreeting,
  ConversationTurnMessage,
  countFillerWords,
  downloadVoiceFeedbackPdf,
  FILLER_WORDS,
  VoiceInterviewQuestion,
} from "@/lib/speechInterview";
import { getSttCapabilities, whisperSttEngine } from "@/lib/whisperSttEngine";
import {
  evaluateVoiceInterviewWithGemini,
  generateAnanyaConversationalTurn,
  VoiceInterviewEvaluation,
} from "@/lib/geminiService";
import { trackEvent } from "@/lib/analyticsTracker";
import { useAccessGate } from "@/context/AccessGateContext";
import { playWarmChime } from "@/lib/microAudio";
import { useToast } from "@/components/ToastProvider";
import { DiagnosticLoader } from "@/components/DiagnosticLoader";
import { PageCinematicHero } from "@/components/PageCinematicHero";
import { RecommendedToolsRail } from "@/components/RecommendedToolsRail";
import { RollingNumber } from "@/components/motion/RollingNumber";
import {
  CallParticipantState,
  InterviewerStage,
} from "@/components/interview/InterviewerStage";

const TOTAL_TURNS = 4;

const VIBE_OPTIONS: Array<{ id: InterviewVibe; label: string; desc: string }> = [
  { id: "friendly", label: "Friendly & Encouraging", desc: "Supportive warm talent partner" },
  { id: "panel", label: "Real MNC / Startup Panel", desc: "Structured product & hiring team" },
  { id: "strict", label: "Strict Technical Grill", desc: "Sharp follow-ups & metrics check" },
];

const LANG_OPTIONS: Array<{ id: InterviewLanguageFeel; label: string }> = [
  { id: "en-in", label: "Clear Indian English" },
  { id: "hinglish", label: "Natural Hinglish" },
];

function renderHighlightedFillers(text: string): React.ReactNode {
  if (!text.trim()) return text;
  const pattern = new RegExp(`(\\b(?:${FILLER_WORDS.join("|")})\\b)`, "gi");
  const parts = text.split(pattern);
  return parts.map((part, idx) => {
    const isFiller = FILLER_WORDS.some((fw) => fw.toLowerCase() === part.toLowerCase());
    if (!isFiller) return <React.Fragment key={idx}>{part}</React.Fragment>;
    return (
      <span
        key={idx}
        className="mx-0.5 inline-block rounded border-b-2 border-[#F59E0B] bg-amber-100/90 px-1 font-mono text-[11px] font-bold text-[#92400E]"
      >
        {part}
      </span>
    );
  });
}

export default function VoiceInterviewClient() {
  const reduced = useReducedMotion();
  const { unlocked, pass, openGateModal, recordToolActivity } = useAccessGate();
  const { showToast } = useToast();

  // Green Room & Personalization State
  const [selectedSlug, setSelectedSlug] = useState(SKILL_TRACKS[0].slug);
  const [level, setLevel] = useState<"fresher" | "early-career">("fresher");
  const [vibe, setVibe] = useState<InterviewVibe>("friendly");
  const [langFeel, setLangFeel] = useState<InterviewLanguageFeel>("en-in");
  const [resumeSkills, setResumeSkills] = useState<string[]>([]);
  const [resumeProjects, setResumeProjects] = useState<string[]>([]);
  const [candidateDegree, setCandidateDegree] = useState<string>("");

  // Green Room Mic Meter Check & Free-First Engine Selector State
  const [testingMic, setTestingMic] = useState(false);
  const [greenMicLevel, setGreenMicLevel] = useState(0);
  const [greenMicMsg, setGreenMicMsg] = useState<string | null>(null);
  const [ttsEngineChoice, setTtsEngineChoice] = useState<TtsEngineChoice>("auto");
  const [kokoroLoading, setKokoroLoading] = useState(false);
  const [kokoroReady, setKokoroReady] = useState(false);
  const [kokoroStatusMsg, setKokoroStatusMsg] = useState<string | null>(null);
  const [clientMounted, setClientMounted] = useState(false);
  const greenMicStreamRef = useRef<MediaStream | null>(null);
  const greenMicRafRef = useRef<number | null>(null);
  const greenMicCtxRef = useRef<AudioContext | null>(null);

  // Live Call Room State
  const [stage, setStage] = useState<"setup" | "call" | "evaluating" | "done">("setup");
  const [callState, setCallState] = useState<CallParticipantState>("ananya-speaking");
  const [callSeconds, setCallSeconds] = useState(0);
  const [turnIndex, setTurnIndex] = useState(1);
  const [messages, setMessages] = useState<ConversationTurnMessage[]>([]);
  const [questionsAsked, setQuestionsAsked] = useState<VoiceInterviewQuestion[]>([]);
  const [studentAnswersMap, setStudentAnswersMap] = useState<Record<string, string>>({});
  const [activeSubtitle, setActiveSubtitle] = useState("");
  const [muted, setMuted] = useState(false);

  // Speech + Type Capture State
  const [micActive, setMicActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);
  const [micUnavailableReason, setMicUnavailableReason] = useState<string | null>(null);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [finalDraft, setFinalDraft] = useState("");
  const [typeModeOpen, setTypeModeOpen] = useState(false);
  const [typedInput, setTypedInput] = useState("");
  const [silenceCountdownSec, setSilenceCountdownSec] = useState<number | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);

  // Self-View Webcam PiP
  const [cameraOn, setCameraOn] = useState(false);
  const [selfStream, setSelfStream] = useState<MediaStream | null>(null);

  // Evaluation Scorecard State
  const [evaluation, setEvaluation] = useState<VoiceInterviewEvaluation | null>(null);
  const [revealedScore, setRevealedScore] = useState(false);
  const [playingModelId, setPlayingModelId] = useState<string | null>(null);
  const [computedStats, setComputedStats] = useState<{ wpm: number; fillerCount: number; durationSeconds: number }>({
    wpm: 115,
    fillerCount: 0,
    durationSeconds: 90,
  });

  // Refs for clean timers & Whisper/Speech recognition lifecycle
  const micActiveRef = useRef(false);
  const hadVoiceActivityRef = useRef(false);
  const submittingTurnRef = useRef(false);
  const finalDraftRef = useRef("");
  const interimRef = useRef("");
  const lastSpeechAtRef = useRef<number>(0);
  const turnStartAtRef = useRef<number>(0);
  const callStartAtRef = useRef<number>(0);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      setClientMounted(true);
      setKokoroReady(ananyaVoiceEngine.isKokoroReady());
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const ttsCaps = useMemo(
    () => getTtsCapabilities(ttsEngineChoice, kokoroReady),
    [ttsEngineChoice, kokoroReady]
  );

  const sttCaps = useMemo(
    () => (clientMounted ? getSttCapabilities() : { groqConfigured: false, proxyConfigured: false, speechApiSupported: false, mediaRecorderSupported: false, activeMode: "web-speech" as const, badgeLabel: "Neural STT Ready" }),
    [clientMounted]
  );

  const engineMicroBadge = useMemo(() => {
    if (ttsCaps.elevenLabsConfigured || ttsCaps.groqConfigured || ttsCaps.geminiConfigured || kokoroReady) {
      return `HD Neural Voice (${ttsCaps.badgeLabel}) · ${sttCaps.groqConfigured ? "Whisper STT Ready" : sttCaps.badgeLabel}`;
    }
    return `Neural Female Voice · ${sttCaps.badgeLabel}`;
  }, [kokoroReady, sttCaps.badgeLabel, sttCaps.groqConfigured, ttsCaps.badgeLabel, ttsCaps.elevenLabsConfigured, ttsCaps.geminiConfigured, ttsCaps.groqConfigured]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const scan = loadAssessmentResult();
      const resume = loadParsedResumeSession();
      if (resume?.rankedTracks?.[0]?.track.slug) {
        setSelectedSlug(resume.rankedTracks[0].track.slug);
        setResumeSkills(resume.detectedSkills.slice(0, 8));
        setResumeProjects(resume.projects?.slice(0, 3) || []);
        setCandidateDegree(resume.educationStatus || "");
      } else if (scan?.topMatches?.[0]?.track.slug) {
        setSelectedSlug(scan.topMatches[0].track.slug);
        setCandidateDegree(scan.intake.educationStatus || "");
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, []);

  const track = useMemo(
    () => SKILL_TRACKS.find((t) => t.slug === selectedSlug) ?? SKILL_TRACKS[0],
    [selectedSlug]
  );

  const studentFullName = useMemo(() => {
    const resume = typeof window !== "undefined" ? loadParsedResumeSession() : null;
    return pass?.fullName || resume?.candidateName || "";
  }, [pass?.fullName]);

  const studentInitials = useMemo(() => {
    const parts = (studentFullName || "Student").trim().split(/\s+/);
    return (parts[0]?.[0] || "S").toUpperCase() + (parts[1]?.[0]?.toUpperCase() || "");
  }, [studentFullName]);

  const openingPack = useMemo(
    () =>
      buildAnanyaOpeningGreeting({
        studentName: studentFullName,
        track,
        vibe,
        langFeel,
        candidateDegree,
        resumeSkills,
        resumeProjects,
      }),
    [studentFullName, track, vibe, langFeel, candidateDegree, resumeSkills, resumeProjects]
  );

  // Pre-warm Turn 1 female audio smoothly while student configures the Green Room
  useEffect(() => {
    ananyaVoiceEngine.setPreferredEngine(ttsEngineChoice);
    if (stage !== "setup") return;
    const timer = window.setTimeout(() => {
      ananyaVoiceEngine.prewarm(openingPack.greeting, vibe, ttsEngineChoice);
    }, 750);
    return () => window.clearTimeout(timer);
  }, [stage, openingPack.greeting, vibe, ttsEngineChoice]);

  const handleToggleKokoro = async () => {
    if (ttsEngineChoice === "kokoro") {
      setTtsEngineChoice("auto");
      setKokoroStatusMsg(null);
      return;
    }
    setTtsEngineChoice("kokoro");
    if (ananyaVoiceEngine.isKokoroReady()) {
      setKokoroReady(true);
      setKokoroStatusMsg("Kokoro-82M offline voice active");
      return;
    }
    setKokoroLoading(true);
    const ok = await ananyaVoiceEngine.initKokoro((status) => setKokoroStatusMsg(status));
    setKokoroLoading(false);
    setKokoroReady(ok);
    if (!ok) {
      setTtsEngineChoice("auto");
      showToast({
        title: "Kept Instant Neural Voice",
        description: "Offline Kokoro download skipped — Ananya uses your configured voice cascade smoothly.",
        tone: "info",
      });
    } else {
      showToast({
        title: "HD Offline Voice Loaded",
        description: "Kokoro-82M (af_heart) is active locally in your browser.",
        tone: "success",
      });
    }
  };

  const stopGreenMicCheck = useCallback(() => {
    if (greenMicRafRef.current !== null) {
      window.cancelAnimationFrame(greenMicRafRef.current);
      greenMicRafRef.current = null;
    }
    if (greenMicStreamRef.current) {
      greenMicStreamRef.current.getTracks().forEach((t) => t.stop());
      greenMicStreamRef.current = null;
    }
    if (greenMicCtxRef.current) {
      void greenMicCtxRef.current.close().catch(() => {});
      greenMicCtxRef.current = null;
    }
    setTestingMic(false);
    setGreenMicLevel(0);
  }, []);

  const startGreenMicCheck = async () => {
    if (testingMic) {
      stopGreenMicCheck();
      return;
    }
    setGreenMicMsg(null);
    if (!navigator?.mediaDevices?.getUserMedia) {
      setGreenMicMsg("Browser mic check unavailable — Type Response works smoothly inside the room.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      greenMicStreamRef.current = stream;
      setTestingMic(true);

      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) {
        const ctx = new Ctor();
        greenMicCtxRef.current = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 128;
        src.connect(analyser);
        const bins = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          analyser.getByteFrequencyData(bins);
          let sum = 0;
          for (let i = 0; i < bins.length; i++) sum += bins[i];
          const norm = Math.min(1, sum / (bins.length * 95));
          setGreenMicLevel(norm);
          greenMicRafRef.current = window.requestAnimationFrame(loop);
        };
        greenMicRafRef.current = window.requestAnimationFrame(loop);
        setGreenMicMsg("Microphone active! Speak naturally — green bars respond cleanly.");
      }
    } catch {
      setGreenMicMsg("Mic permission skipped — no worries, 1-click Type Response works cleanly.");
      stopGreenMicCheck();
    }
  };

  const stopCamera = useCallback(() => {
    setCameraOn(false);
    setSelfStream((prev) => {
      prev?.getTracks().forEach((t) => t.stop());
      return null;
    });
  }, []);

  const toggleCamera = async () => {
    if (cameraOn) {
      stopCamera();
      return;
    }
    if (!navigator?.mediaDevices?.getUserMedia) {
      showToast({
        title: "Camera Unavailable",
        description: "Continuing with clean avatar tile.",
        tone: "info",
      });
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 200 } });
      setSelfStream(stream);
      setCameraOn(true);
    } catch {
      showToast({
        title: "Camera Permission Declined",
        description: "100% okay — your voice/text interview runs seamlessly with initials PiP.",
        tone: "info",
      });
    }
  };

  const stopSpeechRec = useCallback(() => {
    micActiveRef.current = false;
    hadVoiceActivityRef.current = false;
    setMicActive(false);
    setMicLevel(0);
    setSilenceCountdownSec(null);
    whisperSttEngine.abort();
  }, []);

  // Full resource cleanup on unmount
  useEffect(() => {
    return () => {
      stopGreenMicCheck();
      stopSpeechRec();
      ananyaVoiceEngine.stop();
    };
  }, [stopGreenMicCheck, stopSpeechRec]);

  // Call clock ticker
  useEffect(() => {
    if (stage !== "call") return;
    const id = window.setInterval(() => {
      setCallSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [stage]);

  // Auto-scroll conversation panel to latest turn
  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages, finalDraft, interimTranscript]);

  const startMicRecognition = useCallback(async () => {
    stopSpeechRec();
    lastSpeechAtRef.current = Date.now();

    const capture = await whisperSttEngine.startCapture({
      onMicLevel: (lvl) => setMicLevel(lvl),
      onVoiceActivity: () => {
        hadVoiceActivityRef.current = true;
        lastSpeechAtRef.current = Date.now();
        setSilenceCountdownSec(null);
      },
      onPreviewTranscript: (nextFinal, nextInterim) => {
        finalDraftRef.current = nextFinal;
        interimRef.current = nextInterim;
        setFinalDraft(nextFinal);
        setInterimTranscript(nextInterim);
        hadVoiceActivityRef.current = true;
        lastSpeechAtRef.current = Date.now();
        setSilenceCountdownSec(null);
      },
      onSpeechApiUnavailable: (reason) => {
        micActiveRef.current = false;
        setMicActive(false);
        setMicLevel(0);
        setSilenceCountdownSec(null);
        setMicUnavailableReason(reason);
        setTypeModeOpen(true);
        setCallState("listening");
      },
    });

    if (!capture.started) {
      setMicUnavailableReason("Microphone unavailable — switched to Type Response Mode.");
      setTypeModeOpen(true);
      setCallState("listening");
      return;
    }

    micActiveRef.current = true;
    setMicActive(true);
    setCallState("listening");
    setMicLevel(0.24);
  }, [stopSpeechRec]);

  const speakAnanyaLine = useCallback(
    (dialogue: string, afterSpeak: "listen" | "done" = "listen") => {
      setActiveSubtitle(dialogue);
      setCallState("ananya-speaking");
      stopSpeechRec();

      void ananyaVoiceEngine.speak(dialogue, {
        vibe,
        engine: ttsEngineChoice,
        muted,
        onEnd: () => {
          if (afterSpeak === "listen") {
            turnStartAtRef.current = Date.now();
            setCallState("listening");
          }
        },
      });
    },
    [muted, stopSpeechRec, ttsEngineChoice, vibe]
  );

  // Join Interview Room from Green Room
  const handleJoinRoom = () => {
    stopGreenMicCheck();
    ananyaVoiceEngine.unlock();
    setEvaluation(null);
    setRevealedScore(false);
    setMessages([]);
    setStudentAnswersMap({});
    setFinalDraft("");
    finalDraftRef.current = "";
    setInterimTranscript("");
    interimRef.current = "";
    setTypedInput("");
    setCallSeconds(0);
    setTurnIndex(1);
    setMicUnavailableReason(null);
    setTypeModeOpen(false);
    callStartAtRef.current = Date.now();
    turnStartAtRef.current = Date.now();

    const q1: VoiceInterviewQuestion = {
      id: "turn-1",
      category: openingPack.category,
      question: openingPack.question,
      modelHint: openingPack.modelHint,
    };
    setQuestionsAsked([q1]);

    const firstMsg: ConversationTurnMessage = {
      id: "msg-ananya-1",
      turnIndex: 1,
      speaker: "ananya",
      category: openingPack.category,
      text: openingPack.greeting,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    setMessages([firstMsg]);
    setStage("call");
    speakAnanyaLine(openingPack.greeting, "listen");
  };

  // Run final post-interview evaluation & push CRM telemetry
  const finishAndEvaluate = useCallback(
    async (finalQs: VoiceInterviewQuestion[], finalMap: Record<string, string>, allMsgs: ConversationTurnMessage[]) => {
      stopSpeechRec();
      stopCamera();
      setCallState("thinking");
      setStage("evaluating");

      const totalSec = Math.max(20, Math.round((Date.now() - callStartAtRef.current) / 1000));
      const allStudentText = Object.values(finalMap).join(" ").trim();
      const totalWords = allStudentText ? allStudentText.split(/\s+/).filter(Boolean).length : 0;
      const wpm = Math.max(45, Math.round((totalWords / totalSec) * 60));
      const fillers = countFillerWords(allStudentText);

      setComputedStats({ wpm, fillerCount: fillers.count, durationSeconds: totalSec });

      const result = await evaluateVoiceInterviewWithGemini({
        track,
        level,
        questions: finalQs,
        transcripts: finalMap,
        stats: {
          totalWords,
          wpm,
          fillerCount: fillers.count,
          durationSeconds: totalSec,
          fillerBreakdown: fillers.breakdown,
        },
        resumeSkills,
        vibe,
        langFeel,
      });

      const weakestQObj = [...result.questionFeedback].sort((a, b) => a.score - b.score)[0];
      const formattedConversation = allMsgs
        .map((m) => `[Turn ${m.turnIndex} · ${m.speaker === "ananya" ? "Ananya" : "Candidate"}]: ${m.text}`)
        .join("\n")
        .slice(0, 2200);

      setEvaluation(result);
      setStage("done");
      playWarmChime();

      void trackEvent(
        "voice_interview_completed",
        `Ananya Video Mock (${track.shortTitle} · ${vibe}): ${result.overallScore}/100`,
        {
          toolId: "voice-interview",
          score: result.overallScore,
          fillerCount: fillers.count,
          interviewStyle: `${vibe} · ${langFeel}`,
          trackSlug: track.slug,
        }
      );

      if (unlocked) {
        setRevealedScore(true);
        recordToolActivity({
          toolId: "voice-interview",
          voiceInterviewScore: result.overallScore,
          voiceSubScores: result.subScores,
          fillerCount: fillers.count,
          interviewTrack: track.title,
          interviewStyle: `${VIBE_OPTIONS.find((v) => v.id === vibe)?.label || vibe} (${langFeel === "hinglish" ? "Hinglish" : "English"})`,
          weakestQuestion: result.weakestQuestion,
          weakestAnswer: weakestQObj?.transcript || "",
          conversationTranscript: formattedConversation,
        });
      }
    },
    [langFeel, level, recordToolActivity, resumeSkills, stopCamera, stopSpeechRec, track, unlocked, vibe]
  );

  // Submit current student answer -> get Ananya conversational reaction + next turn (or wrap up after Turn 4)
  const submitStudentTurn = useCallback(
    async (explicitText?: string) => {
      if (submittingTurnRef.current) return;
      submittingTurnRef.current = true;

      try {
        let spokenFromStt = "";
        if (explicitText === undefined && micActiveRef.current) {
          micActiveRef.current = false;
          setMicActive(false);
          setMicLevel(0);
          setSilenceCountdownSec(null);
          setCallState("transcribing");
          const sttResult = await whisperSttEngine.stopAndTranscribe();
          spokenFromStt = sttResult.transcript.trim();
          if (sttResult.rateLimited) {
            setMicUnavailableReason("Whisper busy — seamlessly used instant caption.");
          }
        } else {
          stopSpeechRec();
        }

        const combined = (
          explicitText ??
          (spokenFromStt || `${finalDraftRef.current} ${interimRef.current} ${typedInput}`.trim())
        ).trim();

        const cleanText = combined || "(Skipped turn — no response given)";
        hadVoiceActivityRef.current = false;
        ananyaVoiceEngine.stop();

      const turnElapsedSec = Math.max(4, Math.round((Date.now() - turnStartAtRef.current) / 1000));
      const wordCount = cleanText.split(/\s+/).filter(Boolean).length;
      const turnWpm = Math.round((wordCount / turnElapsedSec) * 60);
      const turnFillers = countFillerWords(cleanText);
      const currentQ = questionsAsked[questionsAsked.length - 1];

      const nextMap = {
        ...studentAnswersMap,
        [currentQ?.id || `turn-${turnIndex}`]: cleanText,
      };
      setStudentAnswersMap(nextMap);
      setFinalDraft("");
      finalDraftRef.current = "";
      setInterimTranscript("");
      interimRef.current = "";
      setTypedInput("");

      const studentMsg: ConversationTurnMessage = {
        id: `msg-student-${turnIndex}-${Date.now()}`,
        turnIndex,
        speaker: "student",
        text: cleanText,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        fillerWordsDetected: turnFillers.breakdown,
        wpm: turnWpm,
      };
      const msgsAfterStudent = [...messages, studentMsg];
      setMessages(msgsAfterStudent);

      if (turnIndex >= TOTAL_TURNS) {
        const closingLine = buildAnanyaClosingLine({
          studentName: studentFullName,
          track,
          langFeel,
        });
        const closingMsg: ConversationTurnMessage = {
          id: `msg-ananya-close-${Date.now()}`,
          turnIndex: TOTAL_TURNS,
          speaker: "ananya",
          category: "Wrap-Up",
          text: closingLine,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
          quickFeedbackTag: "Round complete",
        };
        const finalMsgs = [...msgsAfterStudent, closingMsg];
        setMessages(finalMsgs);
        setActiveSubtitle(closingLine);
        setCallState("ananya-speaking");

        await new Promise<void>((resolve) => {
          let done = false;
          const finish = () => {
            if (done) return;
            done = true;
            resolve();
          };
          void ananyaVoiceEngine.speak(closingLine, {
            vibe,
            muted,
            onEnd: finish,
          });
          // Cap wrap-up transition so UI stays snappy even if tab audio is muted/blocked
          window.setTimeout(finish, muted ? 1600 : 5200);
        });

        await finishAndEvaluate(questionsAsked, nextMap, finalMsgs);
        return;
      }

      setCallState("thinking");
      const nextNum = (turnIndex + 1) as 2 | 3 | 4;
      const aiTurn = await generateAnanyaConversationalTurn({
        track,
        nextTurnNumber: nextNum,
        vibe,
        langFeel,
        latestStudentAnswer: cleanText,
        history: msgsAfterStudent,
        candidateDegree,
        resumeSkills,
        resumeProjects,
      });

      const spokenDialogue = `${aiTurn.reaction} ${aiTurn.nextQuestion}`;
      const nextQ: VoiceInterviewQuestion = {
        id: `turn-${nextNum}`,
        category: aiTurn.category,
        question: aiTurn.nextQuestion,
        modelHint: aiTurn.modelHint,
      };
      const updatedQs = [...questionsAsked, nextQ];
      setQuestionsAsked(updatedQs);
      setTurnIndex(nextNum);

      const ananyaMsg: ConversationTurnMessage = {
        id: `msg-ananya-${nextNum}-${Date.now()}`,
        turnIndex: nextNum,
        speaker: "ananya",
        category: aiTurn.category,
        text: spokenDialogue,
        quickFeedbackTag: aiTurn.quickFeedbackTag,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setMessages([...msgsAfterStudent, ananyaMsg]);
      speakAnanyaLine(spokenDialogue, "listen");
      } finally {
        submittingTurnRef.current = false;
      }
    },
    [
      candidateDegree,
      finishAndEvaluate,
      langFeel,
      messages,
      muted,
      questionsAsked,
      resumeProjects,
      resumeSkills,
      speakAnanyaLine,
      stopSpeechRec,
      studentAnswersMap,
      studentFullName,
      track,
      turnIndex,
      typedInput,
      vibe,
    ]
  );

  // Hands-free smart 2.4s silence detection -> 1.5s auto-send countdown
  useEffect(() => {
    if (stage !== "call" || !micActive || callState !== "listening") return;
    const id = window.setInterval(() => {
      const currentSpoken = `${finalDraftRef.current} ${interimRef.current}`.trim();
      const wc = currentSpoken ? currentSpoken.split(/\s+/).filter(Boolean).length : 0;
      const elapsedTurn = Date.now() - turnStartAtRef.current;
      const readyByTranscript = wc >= 2;
      const readyByMicActivity = hadVoiceActivityRef.current && elapsedTurn > 2800;
      if ((readyByTranscript || readyByMicActivity) && Date.now() - lastSpeechAtRef.current >= 2400) {
        setCallState("silence-countdown");
        setSilenceCountdownSec(1.5);
      }
    }, 300);
    return () => window.clearInterval(id);
  }, [stage, micActive, callState]);

  useEffect(() => {
    if (stage !== "call" || callState !== "silence-countdown") return;
    const id = window.setInterval(() => {
      setSilenceCountdownSec((prev) => {
        if (prev === null) return null;
        if (prev <= 0.15) return 0;
        return Number((prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(id);
  }, [stage, callState]);

  useEffect(() => {
    if (stage === "call" && callState === "silence-countdown" && silenceCountdownSec === 0) {
      const t = window.setTimeout(() => {
        void submitStudentTurn();
      }, 0);
      return () => window.clearTimeout(t);
    }
  }, [stage, callState, silenceCountdownSec, submitStudentTurn]);

  const handleEndCallEarly = async () => {
    let spoken = "";
    if (micActiveRef.current) {
      micActiveRef.current = false;
      setMicActive(false);
      const res = await whisperSttEngine.stopAndTranscribe();
      spoken = res.transcript.trim();
    }
    const draft = (spoken || `${finalDraftRef.current} ${interimRef.current} ${typedInput}`).trim();
    const currentQ = questionsAsked[questionsAsked.length - 1];
    const nextMap = { ...studentAnswersMap };
    if (draft && currentQ) {
      nextMap[currentQ.id] = draft;
    }
    void finishAndEvaluate(questionsAsked, nextMap, messages);
  };

  const handleReplayLastLine = () => {
    const lastAnanya = [...messages].reverse().find((m) => m.speaker === "ananya");
    if (!lastAnanya) return;
    speakAnanyaLine(lastAnanya.text, "listen");
  };

  const liveDraftText = `${finalDraft} ${interimTranscript} ${typedInput}`.trim();
  const liveDraftFillers = useMemo(() => countFillerWords(liveDraftText), [liveDraftText]);

  const totalFillerStats = useMemo(() => {
    return countFillerWords(Object.values(studentAnswersMap).join(" "));
  }, [studentAnswersMap]);

  const handleUnlockScore = () => {
    if (!evaluation) return;
    const weakestQObj = [...evaluation.questionFeedback].sort((a, b) => a.score - b.score)[0];
    const formattedConv = messages
      .map((m) => `[Turn ${m.turnIndex} · ${m.speaker === "ananya" ? "Ananya" : "Candidate"}]: ${m.text}`)
      .join("\n")
      .slice(0, 2200);
    const styleLabel = `${VIBE_OPTIONS.find((v) => v.id === vibe)?.label || vibe} (${
      langFeel === "hinglish" ? "Hinglish" : "English"
    })`;

    if (unlocked) {
      setRevealedScore(true);
      recordToolActivity({
        toolId: "voice-interview",
        voiceInterviewScore: evaluation.overallScore,
        voiceSubScores: evaluation.subScores,
        fillerCount: computedStats.fillerCount,
        interviewTrack: track.title,
        interviewStyle: styleLabel,
        weakestQuestion: evaluation.weakestQuestion,
        weakestAnswer: weakestQObj?.transcript || "",
        conversationTranscript: formattedConv,
      });
      return;
    }

    openGateModal({
      sourceTool: "voice-interview",
      heading: "Unlock Ananya's Full Interview Scorecard & Stronger Answers",
      subheading: `Submit once free to reveal your ${track.shortTitle} Interview Readiness (0–100), hear Ananya speak Top-5% model answers, and download your report.`,
      ctaLabel: "Unlock Interview Scorecard Free",
      contextPayload: {
        top3Skills: [track.title],
        voiceInterviewScore: evaluation.overallScore,
        voiceSubScores: evaluation.subScores,
        fillerCount: computedStats.fillerCount,
        interviewTrack: track.title,
        interviewStyle: styleLabel,
        weakestQuestion: evaluation.weakestQuestion,
        weakestAnswer: weakestQObj?.transcript || "",
        conversationTranscript: formattedConv,
      },
      onSuccess: () => {
        setRevealedScore(true);
        recordToolActivity({
          toolId: "voice-interview",
          voiceInterviewScore: evaluation.overallScore,
          voiceSubScores: evaluation.subScores,
          fillerCount: computedStats.fillerCount,
          interviewTrack: track.title,
          interviewStyle: styleLabel,
          weakestQuestion: evaluation.weakestQuestion,
          weakestAnswer: weakestQObj?.transcript || "",
          conversationTranscript: formattedConv,
        });
      },
    });
  };

  const handleHearBetterAnswer = (qId: string, modelAnswer: string) => {
    ananyaVoiceEngine.unlock();
    setPlayingModelId(qId);
    void ananyaVoiceEngine.speak(modelAnswer, {
      vibe,
      muted: false,
      onEnd: () => setPlayingModelId((curr) => (curr === qId ? null : curr)),
    });
  };

  const handleShareScoreCard = async () => {
    if (!evaluation) return;
    const msg = `Just finished my live AI video interview with Ananya Sharma on Find My Skills (${track.shortTitle})! Readiness Score: ${evaluation.overallScore}/100 | Clarity: ${evaluation.subScores.clarity}/100 | Filler Control: ${evaluation.subScores.fillerControl}/100. Practice free: https://findmyskill-in.web.app/tools/voice-interview`;
    try {
      await navigator.clipboard.writeText(msg);
      showToast({
        title: "Interview Score Summary Copied",
        description: "Paste directly on WhatsApp or LinkedIn.",
        tone: "cobalt",
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen fms-paper-texture">
      <PageCinematicHero
        compact
        theme="cobalt"
        bgImage="/images/tools/tool-voice-interview.webp"
        bgAlt="Dark acoustic AI voice and video mock interview studio"
        eyebrow="Tool 13 · Live Female Video-Call AI Interviewer"
        titlePre="Meet Ananya:"
        titleAccent="Live AI Video Mock Interview"
        description="Speak or type across a real 4-turn conversational interview tailored to your resume & skill track—with realistic female voice, live subtitles, filler tracking & stronger spoken model answers."
        breadcrumbs={[
          { label: "Home", href: "/" },
          { label: "15 Free Tools", href: "/tools" },
          { label: "Ananya Live Interview" },
        ]}
        stats={[
          { label: "Interview Rounds", value: TOTAL_TURNS },
          { label: "Voice Persona", raw: "Ananya (AI)" },
          { label: "Cost", raw: "100% Free" },
        ]}
      />

      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* PRE-CALL GREEN ROOM */}
        {stage === "setup" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            {/* Left Ananya Preview Card & Mic Check */}
            <div className="lg:col-span-5 rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 text-white shadow-2xl space-y-5">
              <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15">
                <Image
                  src="/images/interviewer-ananya.png"
                  alt="Ananya Sharma — Senior Talent Partner preview"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 40vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#070B14]/85 via-transparent to-transparent" />
                <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/20 px-3 py-1 font-mono text-[10px] font-bold text-emerald-300 backdrop-blur-md">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981] animate-pulse" />
                  {engineMicroBadge}
                </span>
                <div className="absolute bottom-3 left-3 right-3">
                  <p className="text-base font-extrabold text-white">Ananya Sharma</p>
                  <p className="text-xs text-slate-300">Senior Talent Partner · Find My Skills AI Panel</p>
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-2">
                <p className="text-sm font-semibold text-white leading-relaxed">
                  &ldquo;Hi{studentFullName ? ` ${studentFullName.split(" ")[0]}` : ""}, I&rsquo;m Ananya. Ready for a quick 3-minute mock interview?&rdquo;
                </p>
                <p className="text-xs text-slate-300">
                  We adapt questions directly to <strong className="text-[#FB923C]">{track.shortTitle}</strong>{" "}
                  {resumeSkills.length > 0 ? `and your resume (${resumeSkills.slice(0, 3).join(", ")})` : "and real Indian placement standards"}.
                </p>
              </div>

              {/* Live Pre-Call Mic Level Meter */}
              <div className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-bold uppercase text-[#38BDF8]">
                    Live Microphone Check
                  </span>
                  <button
                    type="button"
                    onClick={() => void startGreenMicCheck()}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      testingMic
                        ? "bg-[#10B981] text-[#0B1120]"
                        : "bg-white/10 text-white hover:bg-white/20 border border-white/20"
                    }`}
                  >
                    {testingMic ? <Mic className="h-3.5 w-3.5" /> : <MicOff className="h-3.5 w-3.5" />}
                    <span>{testingMic ? "Listening — Stop" : "Test Mic Level"}</span>
                  </button>
                </div>

                <div className="grid grid-cols-12 gap-1 h-3 items-end" aria-hidden="true">
                  {Array.from({ length: 12 }).map((_, i) => {
                    const threshold = (i + 1) / 12;
                    const lit = testingMic && greenMicLevel >= threshold * 0.65;
                    return (
                      <span
                        key={i}
                        className={`h-full rounded-full transition-colors duration-75 ${
                          lit ? "bg-[#10B981]" : "bg-white/15"
                        }`}
                      />
                    );
                  })}
                </div>
                <p className="text-[11px] text-slate-300">
                  {greenMicMsg || "You can also switch to 1-click Type Response inside the call if your room is noisy."}
                </p>
              </div>
            </div>

            {/* Right Configuration Selectors */}
            <div className="lg:col-span-7 fruitful-card rounded-3xl p-6 sm:p-8 space-y-6">
              <div className="border-b border-slate-200 pb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#EA580C]">
                    Studio Pre-Call Calibration
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#0F172A] mt-0.5">
                    Personalize Your Conversation With Ananya
                  </h2>
                </div>
                {resumeSkills.length > 0 && (
                  <span className="rounded-full border border-emerald-200 bg-[#ECFDF5] px-3 py-1 font-mono text-[11px] font-bold text-[#059669]">
                    Resume Context Active ({resumeSkills.length} Skills)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="vi-track" className="block text-xs font-bold text-[#0F172A] mb-1.5">
                    1. Role / Skill Track
                  </label>
                  <select
                    id="vi-track"
                    value={selectedSlug}
                    onChange={(e) => setSelectedSlug(e.target.value)}
                    className="tap-target w-full rounded-xl border border-slate-200 bg-[#FAF8F4] px-3.5 text-sm font-semibold text-[#0F172A]"
                  >
                    {SKILL_TRACKS.map((t) => (
                      <option key={t.slug} value={t.slug}>
                        {t.title} (₹{t.salaryLpa.fresher[0]}–{t.salaryLpa.fresher[1]}L)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-xs font-bold text-[#0F172A] mb-1.5">2. Experience Tier</span>
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-slate-200 bg-[#FAF8F4] p-1">
                    {(
                      [
                        { id: "fresher", label: "Fresher / Final Yr" },
                        { id: "early-career", label: "0–2 Yrs Switcher" },
                      ] as const
                    ).map((lv) => {
                      const active = level === lv.id;
                      return (
                        <button
                          key={lv.id}
                          type="button"
                          onClick={() => setLevel(lv.id)}
                          className={`relative z-10 h-10 rounded-lg text-xs font-bold transition-colors ${
                            active ? "text-white" : "text-slate-600 hover:text-[#0F172A]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="voice-level-pill"
                              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-lg bg-[#1446C8] -z-10"
                            />
                          )}
                          {lv.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Gliding Interview Vibe Selector */}
              <div>
                <span className="block text-xs font-bold text-[#0F172A] mb-2">3. Interviewer Vibe</span>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {VIBE_OPTIONS.map((opt) => {
                    const active = vibe === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setVibe(opt.id)}
                        className={`relative z-10 rounded-2xl border p-3.5 text-left transition-colors ${
                          active
                            ? "border-[#1446C8] text-[#0F172A]"
                            : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="voice-vibe-pill"
                            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-2xl border-2 border-[#1446C8] bg-[#EFF6FF] -z-10"
                          />
                        )}
                        <p className={`text-xs font-extrabold ${active ? "text-[#1446C8]" : "text-[#0F172A]"}`}>
                          {opt.label}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">{opt.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Gliding Language Feel Selector */}
              <div>
                <span className="block text-xs font-bold text-[#0F172A] mb-2">4. Language Feel</span>
                <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-200 bg-[#FAF8F4] p-1.5">
                  {LANG_OPTIONS.map((l) => {
                    const active = langFeel === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setLangFeel(l.id)}
                        className={`relative z-10 h-11 rounded-lg text-xs sm:text-sm font-bold transition-colors ${
                          active ? "text-white" : "text-slate-600 hover:text-[#0F172A]"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="voice-lang-pill"
                            transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[#EA580C] -z-10"
                          />
                        )}
                        {l.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tasteful Active Audio Stack & Optional 1-Click HD Offline Kokoro-82M Toggle */}
              <div className="rounded-2xl border border-slate-200 bg-[#FAF8F4] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#0F172A] flex items-center gap-1.5">
                    <Volume2 className="h-3.5 w-3.5 text-[#1446C8]" />
                    <span className="truncate">{engineMicroBadge}</span>
                  </p>
                  {kokoroStatusMsg && (
                    <p className="text-[10px] font-mono text-slate-600 mt-0.5">{kokoroStatusMsg}</p>
                  )}
                </div>
                <button
                  type="button"
                  disabled={kokoroLoading}
                  onClick={() => void handleToggleKokoro()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[11px] font-bold transition-colors ${
                    ttsEngineChoice === "kokoro"
                      ? "border-[#10B981] bg-[#ECFDF5] text-[#059669]"
                      : "border-slate-300 bg-white text-slate-700 hover:border-[#1446C8] hover:text-[#1446C8]"
                  }`}
                >
                  <span>
                    {kokoroLoading
                      ? "Loading Kokoro-82M..."
                      : ttsEngineChoice === "kokoro"
                        ? "HD Offline Voice (Kokoro-82M) On"
                        : "Enable HD Offline Voice (Kokoro-82M)"}
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleJoinRoom}
                className="btn-cobalt-sheen tap-target w-full rounded-2xl bg-[#1446C8] hover:bg-[#1D4ED8] py-4 px-6 text-sm sm:text-base font-extrabold text-white shadow-xl flex items-center justify-center gap-2"
              >
                <Sparkles className="h-4 w-4 text-[#F97316]" />
                <span>Join Live Interview With Ananya →</span>
              </button>
            </div>
          </div>
        )}

        {/* LIVE VIDEO CALL STUDIO */}
        {stage === "call" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left 68% Desktop: Photorealistic Ananya Video Stage + Dock */}
            <div className="lg:col-span-8">
              <InterviewerStage
                trackShortTitle={track.shortTitle}
                turnIndex={turnIndex}
                totalTurns={TOTAL_TURNS}
                callSeconds={callSeconds}
                callState={callState}
                subtitleText={activeSubtitle}
                studentInitials={studentInitials}
                muted={muted}
                onToggleMute={() => {
                  const next = !muted;
                  setMuted(next);
                  ananyaVoiceEngine.setMuted(next);
                }}
                micActive={micActive}
                micLevel={micLevel}
                onToggleMic={() => void startMicRecognition()}
                onDoneSpeaking={() => void submitStudentTurn()}
                onCancelSilenceCountdown={() => {
                  lastSpeechAtRef.current = Date.now();
                  setSilenceCountdownSec(null);
                  setCallState("listening");
                }}
                silenceCountdownSec={silenceCountdownSec}
                typeModeOpen={typeModeOpen}
                onToggleTypeMode={() => setTypeModeOpen((v) => !v)}
                typedValue={typedInput}
                onChangeTypedValue={setTypedInput}
                onSubmitTyped={() => void submitStudentTurn(typedInput)}
                onReplayLastLine={handleReplayLastLine}
                onEndCall={() => void handleEndCallEarly()}
                cameraOn={cameraOn}
                onToggleCamera={() => void toggleCamera()}
                selfStream={selfStream}
                micUnavailableReason={micUnavailableReason}
                audioEngineLabel={engineMicroBadge}
              />
            </div>

            {/* Right 32% Desktop / Collapsible Mobile Conversation Panel */}
            <div className="lg:col-span-4">
              <div className="fruitful-card rounded-3xl overflow-hidden flex flex-col lg:max-h-[600px]">
                <button
                  type="button"
                  onClick={() => setMobileChatOpen((o) => !o)}
                  className="lg:pointer-events-none flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-5 py-3.5 text-left"
                >
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1446C8] flex items-center gap-1.5">
                      <MessageSquare className="h-3.5 w-3.5" /> Live Conversation Feed
                    </p>
                    <p className="text-xs font-extrabold text-[#0F172A]">
                      Ananya &amp; Your Transcript ({messages.length})
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="tabular-mono rounded-full border border-amber-200 bg-[#FFF4ED] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#C2410C]">
                      Fillers: {totalFillerStats.count + liveDraftFillers.count}
                    </span>
                    <span className="lg:hidden text-slate-500">
                      {mobileChatOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    </span>
                  </div>
                </button>

                <div
                  ref={chatScrollRef}
                  className={`${
                    mobileChatOpen ? "flex" : "hidden lg:flex"
                  } flex-1 flex-col gap-3.5 overflow-y-auto bg-[#FAF8F4] p-4 min-h-[300px] max-h-[460px]`}
                >
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`flex flex-col gap-1 ${m.speaker === "student" ? "items-end" : "items-start"}`}
                    >
                      <div className="flex items-center gap-1.5 text-[10px] text-slate-500">
                        {m.speaker === "ananya" && (
                          <span className="relative h-5 w-5 overflow-hidden rounded-full border border-slate-300">
                            <Image
                              src="/images/interviewer-ananya.png"
                              alt="Ananya avatar"
                              fill
                              sizes="20px"
                              className="object-cover"
                            />
                          </span>
                        )}
                        <span className="font-bold text-[#0F172A]">
                          {m.speaker === "ananya" ? "Ananya Sharma" : "You"}
                        </span>
                        <span className="font-mono">{m.timestamp}</span>
                        {m.quickFeedbackTag && (
                          <span className="rounded bg-[#EFF6FF] border border-blue-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#1446C8]">
                            {m.quickFeedbackTag}
                          </span>
                        )}
                        {m.wpm ? (
                          <span className="rounded bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 font-mono text-[9px] font-bold text-[#059669]">
                            {m.wpm} WPM
                          </span>
                        ) : null}
                      </div>

                      <div
                        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                          m.speaker === "ananya"
                            ? "border border-slate-200 bg-white text-[#0F172A]"
                            : "border border-blue-200 bg-[#EFF6FF] text-[#0F172A]"
                        }`}
                      >
                        {m.speaker === "student" ? renderHighlightedFillers(m.text) : m.text}
                      </div>
                    </div>
                  ))}

                  {liveDraftText && (
                    <div className="flex flex-col items-end gap-1 opacity-90">
                      <span className="font-mono text-[10px] font-bold text-[#059669]">
                        Live Speaking / Draft ({liveDraftFillers.count} fillers)
                      </span>
                      <div className="max-w-[92%] rounded-2xl border border-dashed border-emerald-400 bg-white px-3.5 py-2 text-xs text-slate-700">
                        {renderHighlightedFillers(liveDraftText)}
                      </div>
                    </div>
                  )}

                  {callState === "thinking" && (
                    <DiagnosticLoader
                      compact
                      title="Ananya Thinking"
                      steps={[
                        "Processing your point & filler rhythm...",
                        "Tailoring next follow-up question...",
                      ]}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* EVALUATING LOADER */}
        {stage === "evaluating" && (
          <div className="mx-auto max-w-2xl">
            <DiagnosticLoader
              title="Ananya Is Compiling Your Interview Readiness Scorecard..."
              steps={[
                `Benchmarking ${questionsAsked.length} spoken rounds for ${track.shortTitle}...`,
                "Evaluating WPM confidence, clarity & filler-word habits...",
                "Recording Top-5% candidate answers you can listen to aloud...",
              ]}
            />
          </div>
        )}

        {/* POST-CALL EXECUTIVE SCORECARD & COACHING */}
        {stage === "done" && evaluation && (
          <div className="space-y-6">
            {!revealedScore || !unlocked ? (
              <div className="relative fruitful-card rounded-3xl p-8 text-center space-y-5 overflow-hidden">
                <div className="pointer-events-none select-none opacity-45 blur-sm space-y-4" aria-hidden="true">
                  <p className="text-4xl font-extrabold text-[#0F172A]">Readiness: •• / 100</p>
                  <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto">
                    <div className="rounded-xl border border-slate-200 p-4">Clarity: ••/100</div>
                    <div className="rounded-xl border border-slate-200 p-4">Pacing: ••/100</div>
                    <div className="rounded-xl border border-slate-200 p-4">Fillers: ••/100</div>
                  </div>
                </div>

                <div className="space-y-3 pt-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 border border-rose-200 px-3 py-1 font-mono text-[11px] font-bold text-[#E11D48]">
                    {computedStats.fillerCount} Filler Words Logged · {evaluation.questionFeedback.length} Turns Audited
                  </span>
                  <h2 className="text-2xl font-extrabold text-[#0F172A]">
                    Unlock Ananya&rsquo;s Readiness Scorecard &amp; Spoken Model Answers
                  </h2>
                  <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    Submit your 1-time Free Pass to reveal your 0–100 interview score, per-question critique, and{" "}
                    <strong>Hear Ananya Say This Answer</strong> coaching playback.
                  </p>
                  <button
                    type="button"
                    onClick={handleUnlockScore}
                    className="btn-cobalt-sheen tap-target inline-flex items-center gap-2 rounded-xl bg-[#1446C8] hover:bg-[#0F37A3] px-7 py-3.5 text-sm font-bold text-white shadow-md"
                  >
                    <Lock className="h-4 w-4" />
                    <span>Reveal My Interview Score Free →</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#0B1120] to-[#131B31] p-6 sm:p-8 text-white shadow-2xl space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-400/35 bg-orange-500/15 px-3 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#FB923C]">
                        {evaluation.poweredBy === "gemini" ? "ANANYA · GEMINI VIDEO SCORE" : "ANANYA · 34-TRACK ASSESSMENT"}
                      </span>
                      <h2 className="text-2xl sm:text-3xl font-extrabold mt-2">{evaluation.readinessLabel}</h2>
                      <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">{evaluation.actionNext}</p>
                    </div>
                    <div className="rounded-2xl border border-white/20 bg-white/10 px-6 py-4 text-center">
                      <span className="block font-mono text-[10px] uppercase text-slate-300">Overall Readiness</span>
                      <p className="tabular-mono text-4xl sm:text-5xl font-extrabold text-[#38BDF8]">
                        <RollingNumber value={evaluation.overallScore} />
                      </p>
                      <span className="text-[11px] text-slate-400">/ 100 Verdict</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      {
                        label: "Technical Clarity",
                        val: evaluation.subScores.clarity,
                        meta: `${questionsAsked.length} conversational rounds`,
                        tone: "text-[#38BDF8]",
                        bar: "bg-[#38BDF8]",
                      },
                      {
                        label: "Confidence & Pacing",
                        val: evaluation.subScores.pacing,
                        meta: `${computedStats.wpm} WPM average`,
                        tone: "text-[#34D399]",
                        bar: "bg-[#10B981]",
                      },
                      {
                        label: "Filler-Word Control",
                        val: evaluation.subScores.fillerControl,
                        meta: `${computedStats.fillerCount} fillers caught`,
                        tone: "text-[#FB923C]",
                        bar: "bg-[#F97316]",
                      },
                    ].map((s) => (
                      <div key={s.label} className="rounded-2xl border border-white/15 bg-white/5 p-4 space-y-2">
                        <div className="flex items-center justify-between text-xs text-slate-300">
                          <span>{s.label}</span>
                          <span className="font-mono text-[10px] text-slate-400">{s.meta}</span>
                        </div>
                        <p className={`tabular-mono text-2xl font-extrabold ${s.tone}`}>
                          <RollingNumber value={s.val} suffix="/100" />
                        </p>
                        <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                          <div className={`h-full rounded-full ${s.bar}`} style={{ width: `${s.val}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <Link
                      href="/book-audit"
                      className="tap-target inline-flex items-center gap-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-lg"
                    >
                      <Award className="h-4 w-4" />
                      <span>Fix These Gaps — Book Free 1:1 Mock &amp; Skill Audit →</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() =>
                        void downloadVoiceFeedbackPdf({
                          candidateName: pass?.fullName || "Candidate",
                          trackTitle: track.title,
                          overallScore: evaluation.overallScore,
                          subScores: evaluation.subScores,
                          readinessLabel: evaluation.readinessLabel,
                          feedback: evaluation.questionFeedback,
                        })
                      }
                      className="tap-target inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-xs sm:text-sm font-bold text-[#0F172A] hover:bg-slate-100"
                    >
                      <Download className="h-4 w-4" />
                      <span>Download PDF Report</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleShareScoreCard()}
                      className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <Share2 className="h-4 w-4" />
                      <span>Share Score Card</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        ananyaVoiceEngine.stop();
                        setStage("setup");
                      }}
                      className="tap-target inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-4 py-3 text-xs font-semibold text-white hover:bg-white/20"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>Try Another Track</span>
                    </button>
                  </div>
                </div>

                {/* Turn-by-Turn Coaching Cards With Side-by-Side Answers + Ananya Audio Playback */}
                <div className="space-y-5">
                  {evaluation.questionFeedback.map((qf, idx) => {
                    const isPlaying = playingModelId === qf.id;
                    return (
                      <div key={qf.id} className="fruitful-card rounded-3xl p-6 sm:p-7 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-bold uppercase text-[#1446C8]">
                            Turn {idx + 1} · {qf.category}
                          </span>
                          <span className="tabular-mono rounded-full border border-slate-200 bg-[#FAF8F4] px-3 py-0.5 text-xs font-extrabold text-[#0F172A]">
                            Score: {qf.score}/100
                          </span>
                        </div>

                        <h3 className="text-base sm:text-lg font-extrabold text-[#0F172A]">{qf.question}</h3>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="rounded-2xl border border-slate-200 bg-[#FAF8F4] p-4 space-y-2">
                            <p className="font-mono text-[10px] font-bold uppercase text-slate-500">What You Said</p>
                            <p className="text-xs sm:text-sm leading-relaxed text-[#0F172A]">
                              {renderHighlightedFillers(qf.transcript)}
                            </p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {qf.weakPhrases.map((wp) => (
                                <span
                                  key={wp}
                                  className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700"
                                >
                                  {wp}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="rounded-2xl border border-emerald-200 bg-[#ECFDF5] p-4 space-y-2.5 flex flex-col justify-between">
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase text-[#059669]">
                                  <CheckCircle2 className="h-3.5 w-3.5" /> How a Top-5% Candidate Answers This
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm leading-relaxed text-[#0F172A]">{qf.modelAnswer}</p>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleHearBetterAnswer(qf.id, qf.modelAnswer)}
                              className={`tap-target self-start inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors shadow-xs ${
                                isPlaying
                                  ? "bg-[#EA580C] text-white"
                                  : "bg-[#1446C8] hover:bg-[#0F37A3] text-white"
                              }`}
                            >
                              <Volume2 className={`h-3.5 w-3.5 ${isPlaying ? "animate-pulse" : ""}`} />
                              <span>{isPlaying ? "Ananya Speaking Answer..." : "🔊 Hear Ananya Say This Answer"}</span>
                            </button>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 border-t border-slate-100 pt-3">
                          <strong className="text-[#E11D48]">Ananya&rsquo;s Coaching Note: </strong>
                          {qf.critique}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <RecommendedToolsRail currentHref="/tools/voice-interview" />
    </div>
  );
}
