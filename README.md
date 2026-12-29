# Find My Skills (`find-my-skill`)

Free, form-gated Indian career & skill intelligence platform built with Next.js 16 (App Router + static export `output: 'export'`), TypeScript, Tailwind CSS, Framer Motion, Three.js, Gemini AI, Groq Voice (`whisper-large-v3-turbo` STT + Orpheus TTS), and Firebase (Spark-tier Hosting, Auth & Firestore).

- **Live Deployment:** https://findmyskill-in.web.app
- **Project Documentation:** See [BUILD_SUMMARY.md](./BUILD_SUMMARY.md) for architecture, route inventory, Firestore rules notes, and QA verification details.

## Quick Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment variables:

```bash
cp .env.example .env.local
```

Fill `.env.local` with your Firebase client config, optional Google Gemini key (`NEXT_PUBLIC_GEMINI_API_KEY`), and optional Groq free API key (`NEXT_PUBLIC_GROQ_API_KEY`) for Whisper STT and Orpheus TTS. Never commit `.env.local`.

3. Run local development server:

```bash
npm run dev
```

4. Verify types, lint, unit tests, and static production export (`out/`):

```bash
npx tsc --noEmit
npm run lint
npm test
npx tsx src/lib/voiceStack.test.ts
npm run build
```

5. Deploy static hosting to Firebase:

```bash
firebase deploy --only hosting
```
