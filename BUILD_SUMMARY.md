# Find My Skills (`find-my-skill`) — Production Build & Deployment Summary

## Live Deployment & Firebase Project Details
- **Live Hosting URL:** `https://findmyskill-in.web.app`
- **Firebase Project ID:** `aksnova-policy-saim` (Hosting site `findmyskill-in`, registered Web App ID `1:606726623866:web:3f78c336ed438ae41b61c3`)
- **Counselor Admin Email (Firestore Rules):** `kordixglobal@gmail.com` (`email_verified == true`)
- **Gemini Model:** `gemini-3.5-flash-lite` (configured via `.env.local` `NEXT_PUBLIC_GEMINI_API_KEY` with deterministic local fallbacks)
- **Executive Pitch Deck:** `pitch/FindMySkill_Aksnova_Lead_Engine.pptx` & `scripts/google-sheets-webhook.gs`

---

## Core Platform Capabilities & Production Hardening

1. **Real Firebase Authentication + Mandatory Mobile & City Flow (`src/context/AuthContext.tsx`, `src/components/AuthModal.tsx`):**
   - Enforces valid 10-digit Indian mobile number (`validateIndianPhone`), non-empty `city`, and explicit DPDP consent BEFORE both Email/Password sign-up AND Google Sign-In.
   - Persists learner profile (`users/{uid}`) and creates an enriched CRM lead inside Firestore `leads`.

2. **CRM Lead Sync, Clickstream & Production Guardrails (`src/lib/leadService.ts`, `src/lib/analyticsTracker.ts`, `src/components/AdminCrmWorkspace.tsx`, `src/app/admin-leads/AdminLeadsClient.tsx`):**
   - Recursive `stripUndefined()` serialization on Firestore writes, live `events` stream merging, Priority Score sorting (`0–100`), CSV export, and 1-click Counselor Google Sign-In (`kordixglobal@gmail.com`).
   - Empty session guards on `/results` and `/peer-check`.

3. **20-Second Website Visit Career Counselling Popup (`src/components/ScrollCounselingPopup.tsx`, `src/app/layout.tsx`):**
   - Triggers at 20 seconds on site visit; closing re-triggers after 20 seconds on revisit; submitting sets `fms_counseling_filled_v1 = "true"`, syncs to Firestore/CRM, and suppresses future popups permanently.

4. **Technical & Structured SEO (`src/lib/seo.ts`, `src/app/**/page.tsx`, `src/app/sitemap.ts`, `src/app/robots.ts`, `public/llms.txt`):**
   - Route-specific metadata, JSON-LD (`Organization`, `WebSite`, `SearchAction`, `SoftwareApplication`, `ItemList`, `FAQPage`, `Occupation`, `BreadcrumbList`), canonical tags, `noindex` on `/results`, `/peer-check`, `/admin-leads`, and `87` indexed URLs in `/sitemap.xml`.

---

## 5 Expansion Features & Tools Hub (`15` Free Tools + `/verify`)

1. **Feature 1 — AI Voice Mock Interviewer (`/tools/voice-interview`):**
   - Files: `src/lib/speechInterview.ts`, `src/app/tools/voice-interview/VoiceInterviewClient.tsx`, `src/app/tools/voice-interview/page.tsx`, `public/images/tools/tool-voice-interview.webp`
   - 3 personalized Indian placement interview prompts (`Conceptual Core`, `Practical Project Scenario`, `HR & Pressure Round`) tailored to the learner's matched track/resume/degree.
   - Browser Web Speech API (`window.speechSynthesis` readout + `SpeechRecognition` / `webkitSpeechRecognition` `en-IN` capture), 45-second countdown per question, live `countFillerWords` detector (`um`, `uh`, `like`, `actually`, `basically`, `you know`, `kind of`, `sort of`, `matlab`), Quick-Type fallback if mic/API unavailable, form-gated readiness scorecard (`evaluateVoiceInterviewWithGemini`), stronger model answers, and PDF export (`downloadVoiceFeedbackPdf`).
   - CRM enrichment: `voiceInterviewScore`, `voiceSubScores`, `fillerCount`, `interviewTrack`, `weakestQuestion`.

2. **Feature 2 — "Parent Convincer" 1-Page Executive Brief (`EN / हिंदी / मराठी`):**
   - Files: `src/lib/parentReportI18n.ts` (`PARENT_I18N`, `buildParentWhatsappUrl`), `src/components/ParentConvincerModal.tsx`, `src/app/layout.tsx` (`Noto_Sans_Devanagari`), `src/app/globals.css` (`.font-devanagari`)
   - Wired directly into `src/app/results/ResultsClient.tsx`, `src/app/tools/resume-xray/ResumeXrayClient.tsx`, and `src/app/tools/salary-roi/SalaryRoiClient.tsx`.
   - Instant English / हिंदी / मराठी switching, salary progression (Year 0 / Year 2 / Year 5), 6-Month vs. 2-Yr Master's ROI table, AI Safety readout, lossless `html-to-image` -> 1-page A4 `jspdf` export (`FindMySkills_Parent_Brief_[LANG].pdf`), WhatsApp PNG download, and localized `https://wa.me/?text=...` share summary.
   - CRM enrichment: `parentReportGenerated`, `parentReportLanguage`.

3. **Feature 3 — "6-Second Recruiter Rejection" Simulator:**
   - Files: `src/components/BrutalRecruiterSimulator.tsx`, wired into `src/app/tools/resume-xray/ResumeXrayClient.tsx` and Hero Resume X-Ray deep link (`?mode=brutal` in `src/components/HeroSection.tsx`).
   - `Professional Mode` vs `Brutal Recruiter Mode` switch, `6.0s -> 0.0s` live eye-tracking scan simulation, stamped rejection/shortlist verdict, `getBrutalRecruiterRoastWithGemini` line critiques + 1-click resume line rewrites, and `9:16` Roast Card PNG export.
   - CRM enrichment: `brutalRoastScore`, `brutalRoastVerdict`.

4. **Feature 4 — Free GitHub & LinkedIn Profile Grader (`/tools/profile-grader`):**
   - Files: `src/lib/profileGrader.ts`, `src/app/tools/profile-grader/ProfileGraderClient.tsx`, `src/app/tools/profile-grader/page.tsx`, `public/images/tools/tool-profile-grader.webp`
   - Public GitHub REST API analyzer (`fetchGitHubProfileData`, `evaluateOnlinePresence`), copied/forked tutorial repo ratio flag (`copiedRepoPct`, `copiedRepoFlag`), optional `SAMPLE_STUDENT_PROFILE` audit preset, rate-limit manual paste fallback, LinkedIn keyword audit, plus `getProfileGraderRewritesWithGemini` generating 3 LinkedIn headlines, 3 STAR/impact project bullets, and a 5-point 48-hour checklist.
   - CRM enrichment: `githubUsername`, `githubScore`, `copiedRepoPct`, `copiedRepoFlag`, `profileSignals`.

5. **Feature 5 — Verifiable "Skill IQ Digital Badge" + 1-Click "Add to LinkedIn" (`/verify`):**
   - Files: `src/lib/badgeService.ts`, `src/components/ClaimBadgeBanner.tsx`, `src/app/verify/VerifyBadgeClient.tsx`, `src/app/verify/page.tsx`, `public/images/tools/tool-verify-badge.webp`
   - Wired directly into `src/app/results/ResultsClient.tsx` and `src/app/tools/sandbox/SandboxClient.tsx`.
   - Deterministic Credential ID (`FMS-YYYY-XXXXXX`), UTF-8 base64url `?id=...&d=...` portable payload (`encodeBadgePayload` / `decodeBadgePayload`) paired with Firestore `badges/{badgeId}`, interactive mini Spider Graph, 1080x1080 Badge PNG export, and official `https://www.linkedin.com/profile/add?startTask=CERTIFICATION_NAME&organizationName=FindMySkills&certId=FMS-...` button. Strict zero-PII enforcement on `/verify` (no phone/email).
   - CRM enrichment: `verifiedBadgeId`, `verifiedBadgeUrl`, `badgeAddedToLinkedIn`.

6. **Tools Hub (`15` Tools), Navigation, Search & Counselor CRM Upgrade:**
   - Expanded homepage `TOOLS_DIRECTORY`, `src/app/tools/ToolsHubClient.tsx` (`ALL_15_TOOLS`), `src/components/Navbar.tsx`, `src/components/CommandPalette.tsx` (`t1`–`t15`), `src/components/RecommendedToolsRail.tsx`, `src/components/Footer.tsx`, `src/app/sitemap.ts`, and `public/llms.txt` to include all `15` free tools + `/verify`.
   - Updated `src/lib/fmsMasterPrompt.ts` (`FMS_MASTER_SYSTEM_PROMPT`) and `src/lib/geminiService.ts` (`evaluateVoiceInterviewWithGemini`, `getBrutalRecruiterRoastWithGemini`, `getProfileGraderRewritesWithGemini`).
   - Upgraded `src/lib/leadService.ts` (`computeLeadPriorityScore`, `generateCounselorScript`, `enrichLeadActivity`, `exportLeadsToCsv`) and `src/components/AdminCrmWorkspace.tsx` with 4 filter pills (`Did Voice Interview`, `Shared Parent Report`, `Graded GitHub/LinkedIn`, `Claimed LinkedIn Badge`), table tags, and a 5-card Expansion Signal grid inside the Lead X-Ray Drawer.

---

## Firestore Rules & Manual Merge Warning (`aksnova-policy-saim`)
- Updated `firestore.rules` locally to include:
  - `match /badges/{badgeId}`: `allow read: if true; allow create: if !('phone' in request.resource.data) && !('email' in request.resource.data) && ...; allow update, delete: if false;`
  - Plus `isCounselorAdmin()` (`kordixglobal@gmail.com` + `email_verified == true`) for `leads`, `peer_checks`, `erasure_requests`, `consent_withdrawals`, `users`, and `events`.
- **Important Deployment Note:** `firestore.rules` was **NOT** force-deployed over `aksnova-policy-saim` automatically because `aksnova-policy-saim` also serves **Aksnova Policy Dashboard** (`leaveApplications` collection rules). Before running `npm run build && firebase deploy --only hosting,firestore:rules`, merge the existing `leaveApplications` match block from the live `aksnova-policy-saim` ruleset into `firestore.rules` inside Firebase Console -> Firestore Rules -> Publish (so neither app breaks).

---

## Cherry-On-Top Master Polish Layer (Layers 1–5)

1. **Physical Tactility & Fluid Motion Physics:**
   - Added gliding Framer Motion `layoutId` spring tabs/pills across Hero Ask FMS category tabs ([HeroSection.tsx](src/components/HeroSection.tsx)), Homepage Track filters ([HomeSkillTrackCatalog.tsx](src/components/HomeSkillTrackCatalog.tsx)), Compare Battle presets ([HomeCompareSpotlight.tsx](src/components/HomeCompareSpotlight.tsx), [SkillComparatorWorkspace.tsx](src/components/SkillComparatorWorkspace.tsx)), Resume X-Ray Professional vs Brutal toggle ([ResumeXrayClient.tsx](src/app/tools/resume-xray/ResumeXrayClient.tsx)), Parent Convincer language toggle ([ParentConvincerModal.tsx](src/components/ParentConvincerModal.tsx)), Skill Stacker & Sandbox pills ([SkillStackerClient.tsx](src/app/tools/skill-stacker/SkillStackerClient.tsx), [SandboxClient.tsx](src/app/tools/sandbox/SandboxClient.tsx)), and `/admin-leads` view tabs ([AdminCrmWorkspace.tsx](src/components/AdminCrmWorkspace.tsx)).
   - Built [src/components/motion/FoilTiltCard.tsx](src/components/motion/FoilTiltCard.tsx) wrapping the Homepage Perforated Skill Pass ([PerforatedSkillPass.tsx](src/components/PerforatedSkillPass.tsx)) and Verified Credential Seal ([VerifyBadgeClient.tsx](src/app/verify/VerifyBadgeClient.tsx)).
   - Added diagonal CTA specular sheen (`.btn-cobalt-sheen`), tactile micro-paper background texture (`.fms-paper-texture`), dark band edge vignettes (`.fms-dark-seam`) in [src/app/globals.css](src/app/globals.css), typewriter cycling placeholders in Hero Ask FMS, and smooth `tabular-nums` interpolation via [src/components/motion/RollingNumber.tsx](src/components/motion/RollingNumber.tsx).

2. **Earned Confetti, Web-Audio SFX, Quick-Jump Pill & Branded 404:**
   - Created [src/lib/confetti.ts](src/lib/confetti.ts) (`fireBrandConfetti`) firing on Free Pass Unlock, Verified Badge Claim, and passing Live Sandbox (`>= 70%`).
   - Created [src/lib/microAudio.ts](src/lib/microAudio.ts) (`useMicroAudio`, `playTickClick`, `playStampThud`, `playWarmChime`, muted by default with header & studio toggles).
   - Built [src/components/motion/FloatingSectionJump.tsx](src/components/motion/FloatingSectionJump.tsx) scroll-spied desktop anchor pill on `/results`, `/tools/compare`, and `/skills/[slug]` (hidden cleanly on mobile `< 768px` and spaced to avoid overlapping bottom-right Ask FMS).
   - Created [src/components/DiagnosticLoader.tsx](src/components/DiagnosticLoader.tsx), [src/components/ToastProvider.tsx](src/components/ToastProvider.tsx), [src/components/FadeImage.tsx](src/components/FadeImage.tsx), and custom branded 404 page [src/app/not-found.tsx](src/app/not-found.tsx).

3. **Real-Time Cross-Tab BroadcastChannel CRM & Executive Demo View:**
   - Created [src/lib/crmBroadcast.ts](src/lib/crmBroadcast.ts) (`fms_live_crm_channel`) wired into [src/lib/analyticsTracker.ts](src/lib/analyticsTracker.ts), [src/lib/leadService.ts](src/lib/leadService.ts), and [src/app/admin-leads/AdminLeadsClient.tsx](src/app/admin-leads/AdminLeadsClient.tsx) for live cross-tab CRM updates (`< 200ms`) + `Clean Demo View` toggle in [src/components/AdminCrmWorkspace.tsx](src/components/AdminCrmWorkspace.tsx).

---

## Free-First Voice Stack Upgrade (Ananya Live Video-Call Interviewer)

1. **Dual-Mode Whisper STT Capture (`src/lib/whisperSttEngine.ts`):**
   - Captures audio via `MediaRecorder` (negotiating `audio/webm;codecs=opus`, `audio/webm`, `audio/mp4`, `audio/ogg;codecs=opus`) with Web Audio `AnalyserNode` mic-level & voice-activity detection + simultaneous Web Speech API live interim captions where supported.
   - Uploads captured turns to `NEXT_PUBLIC_GROQ_PROXY_URL` / `${NEXT_PUBLIC_VOICE_PROXY_URL}/stt` / Groq Whisper (`whisper-large-v3-turbo`, `language: "en"`) with filler-preserving prompt hints (`um`, `uh`, `actually`, `basically`, `like`, `matlab`), automatically falling back on `429`, missing key, or missing mic hardware/permission to live Web Speech / Type Response mode.
2. **4-Tier Free-First Female Voice Cascade (`src/lib/realisticVoiceEngine.ts`):**
   - `TtsEngineChoice` (`auto | elevenlabs | groq-orpheus | gemini | kokoro | browser`) routed through a shared Web Audio `AudioContext` + `AnalyserNode` (`fftSize: 256`) and in-memory `clipCache`:
     - Tier 1: ElevenLabs Flash v2.5 `/stream` (`stability: 0.48`, `similarity_boost: 0.78`) when configured.
     - Tier 2: Groq Orpheus (`canopylabs/orpheus-v1-english`, voice `hannah` for friendly or `diana` for panel/strict, `[friendly]`/`[warm]` cues, `.wav`) when Groq key/proxy is active.
     - Tier 3: Gemini 2.5 Flash Native TTS (`Aoede` / `Kore` 24kHz PCM).
     - Tier 4: Zero-key natural female device voice cascade (`Microsoft Neerja` -> `Google UK/US Female` -> `Samantha`/`Veena`/`Heera`) plus optional 1-click lazy browser-loaded **Kokoro-82M (`af_heart`)** toggle (loaded dynamically via CDN ESM URL at runtime so `./out/` static export stays free of WASM binaries).
3. **UI Integration & Environment Setup (`VoiceInterviewClient.tsx`, `InterviewerStage.tsx`, `.env.example`):**
   - Added Green Room audio stack status badge, 1-click Kokoro-82M toggle, and live `"Transcribing voice..."` status feedback during Whisper commits.
   - Documented `NEXT_PUBLIC_GROQ_API_KEY`, `NEXT_PUBLIC_ELEVENLABS_API_KEY`, `NEXT_PUBLIC_ELEVENLABS_VOICE_ID`, `NEXT_PUBLIC_GEMINI_API_KEY`, and `NEXT_PUBLIC_VOICE_PROXY_URL` inside `.env.example`.

---

## Verified Build, Deploy & Live Test Results
- `npx tsc --noEmit`: Passed (0 errors).
- `npm run lint`: Passed (0 errors, 0 warnings).
- `npm test` (`tsx src/lib/skillEngine.test.ts`): Passed (`All Adaptive Find My Skill engine tests passed!`).
- `npx tsx src/lib/voiceStack.test.ts`: Passed (`All Free-First Voice Stack (Whisper + Orpheus/ElevenLabs/Gemini/Kokoro) tests passed!`).
- `npm run build` (`next build` 16.5.3 + `scripts/fix-static-rsc.mjs`): Built `97/97` static routes cleanly into `out/`.
- `firebase deploy --only hosting --project aksnova-policy-saim`: Uploaded `697` files in `out` to `https://findmyskill-in.web.app`.
- **Live Playwright Ananya Video Interviewer Suite (`verify_ananya_interview.mjs` against `https://findmyskill-in.web.app`, exit code 0, `0` app errors):**
  - Verified Green Room Ananya portrait, active voice engine micro-badge, optional `Enable HD Offline Voice (Kokoro-82M)` toggle, live mic meter, graceful mic-denial Type Response fallback, 4-turn conversational interview, scorecard unlock, CRM `BroadcastChannel` transcript sync, and zero horizontal overflow on mobile (`390x844`).
  - Live Groq probes observed HTTP `200` on `whisper-large-v3-turbo` STT (`api.groq.com/openai/v1/audio/transcriptions`), while `canopylabs/orpheus-v1-english` returned HTTP `400` (`model_terms_required` pending 1-click acceptance in Groq Console), triggering our circuit-breaker handoff to Gemini Aoede / Browser Neural Voice cleanly (`429=1, 400_terms=1`).
- **Live Playwright Cherry-On-Top Suite (`verify_cherry.mjs` against `https://findmyskill-in.web.app`, exit code 0, 0 errors):**
  - Verified Tab 2 `/admin-leads` `BroadcastChannel` live intake (`Kabir Deshmukh`), `Clean Demo View`, and hidden floating `Ask FMS` on CRM route.
  - Verified Homepage hero spring tabs, cycling placeholder, single Navbar tactile audio toggle, and zero broken images.
  - Verified custom Branded `404` page (`HTTP 404` status + navigation actions), Toast notifications, Desktop `FloatingSectionJump` non-overlap at `1440x900`, `/verify` `FoilTiltCard` badge + toast, `/tools/resume-xray` spring toggle, and mobile (`390x844`) zero overflow & hidden quick-jump.
- **Live Playwright Expansion Suite (`verify_expansion.mjs` against `https://findmyskill-in.web.app`, exit code 0, 0 errors):**
  - `/` homepage: `32` images loaded (`naturalWidth > 0`).
  - `/tools`: `16` images loaded, all `15` tools displayed.
  - `/tools/voice-interview`: filler detection, gate unlock, readiness scorecard & model answers verified.
  - `/tools/resume-xray` Brutal Mode: 6-second stamp verdict + `9:16` Roast Card PNG exported (`255697` bytes).
  - `/tools/profile-grader`: sample audit, fork ratio flag & 3 LinkedIn headlines verified.
  - `ParentConvincerModal`: English / हिंदी / मराठी Devanagari rendering + `https://wa.me/?text=` localized share link + A4 PDF export (`11255900` bytes).
  - `/verify` & `Add to LinkedIn`: verified public `FMS-*` badge page with 0 PII leaks, exact LinkedIn `profile/add` certification query params, and `1080x1080` PNG badge download (`882569` bytes).
  - `/admin-leads` CRM: all 5 telemetry cards, warm call script, and 4 filter pills verified.
  - Mobile (`390x844`): 0 horizontal overflow on `/tools/voice-interview`, `/tools/profile-grader`, `/verify?id=...`, and `/tools`.
- **Live Playwright Production Regression Suite (`verify_prod.mjs` against `https://findmyskill-in.web.app`, exit code 0, 0 errors):**
  - SSR HTML, canonical URLs, JSON-LD schemas across public routes, `noindex` on `/results`, `/peer-check`, `/admin-leads`, `87` URLs in `/sitemap.xml`, `/robots.txt`, and `/llms.txt` verified.
  - `AuthModal` mandatory mobile + city guard before Google OAuth popup (`aksnova-policy-saim.firebaseapp.com/__/auth/handler`) + live Email/Password probe verified.
  - 20-second Career Counselling Popup visit/revisit/filled-suppression lifecycle and mobile `/admin-leads` CRM verified cleanly.
