# AI Interview Web Application

Production-grade AI interview app built with React + Vite + Gemini API + Browser Speech/Media APIs.

## Features

- Multi-step flow: Home -> Job Setup -> Device Setup -> Live Interview
- Gemini-powered question generation with retry + fallback
- Web Speech API recognition with auto-restart and silence recovery
- SpeechSynthesis interviewer voice with overlap protection
- Camera preview with retry and safe teardown
- Timer-driven interview (10 minutes) with auto-finish
- Stable central interview engine state machine

## Setup

1. Install dependencies:

```bash
npm install
```

2. Configure environment:

```bash
cp .env.example .env
```

Set `VITE_GEMINI_API_KEY` in `.env`.

3. Run locally:

```bash
npm run dev
```

4. Production build:

```bash
npm run build
```

## Project Structure

```
src/
  components/
    Interview.jsx
    InterviewSetup.jsx
    DeviceSetup.jsx
  hooks/
    useSpeechRecognition.js
    useSpeechSynthesis.js
    useCamera.js
    useInterviewEngine.js
  services/
    geminiService.js
  utils/
    logger.js
```
