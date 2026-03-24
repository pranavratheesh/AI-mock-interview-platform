import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import useSpeechRecognition from "./useSpeechRecognition";
import useSpeechSynthesis from "./useSpeechSynthesis";
import {
  evaluateAnswer,
  generateAIFinalFeedback,
  generateCodingFollowUp,
  generateInterviewQuestions,
  generateNextQuestion,
  generatePoliteAcknowledgement,
  getPanelTurn,
  inferDomainType
} from "../services/geminiService";
import { rememberQuestion, getQuestionMemory } from "../services/storageService";
import { shuffleQuestions } from "../services/questionBankService";
import logger from "../utils/logger";

export const INTERVIEW_PHASE = {
  IDLE: "idle",
  GREETING: "greeting",
  LISTENING_NAME: "listening_name",
  INTRO_QUESTION: "intro_question",
  QUESTION: "question",
  LISTENING: "listening",
  THINKING: "thinking",
  NEXT_QUESTION: "next_question",
  INTERVIEW_COMPLETE: "interview_complete",
  FEEDBACK: "feedback"
};

const ANSWER_IDLE_SUBMIT_MS = 3400;
const NAME_IDLE_SUBMIT_MS = 1800;
const POST_TTS_LISTEN_DELAY_MS = 350;
const MAX_EMPTY_RETRIES = 1;

const QUESTION_PHASE = {
  INTRO: "intro",
  MAIN: "main",
  PRACTICAL: "practical"
};

const SUPPORTED_DOMAINS = new Set([
  "it",
  "non_it",
  "creative",
  "communication",
  "business",
  "general"
]);

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeForSet = (question = "") =>
  String(question || "")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const tokenize = (text = "") =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const computeQuestionEchoScore = (question = "", answer = "") => {
  const questionTokens = tokenize(question);
  const answerTokens = tokenize(answer);

  if (!questionTokens.length || !answerTokens.length) {
    return 0;
  }

  const questionTokenSet = new Set(questionTokens);
  let overlapCount = 0;
  answerTokens.forEach((token) => {
    if (questionTokenSet.has(token)) {
      overlapCount += 1;
    }
  });

  const overlapRatio = overlapCount / Math.max(1, answerTokens.length);
  const lengthRatio = answerTokens.length / Math.max(1, questionTokens.length);

  if (answer.includes(question)) {
    return 1;
  }

  return Math.max(overlapRatio, Math.min(1, overlapRatio * lengthRatio));
};

const parseCandidateName = (rawText = "", defaultName = "Candidate") => {
  const cleaned = String(rawText || "")
    .replace(/[^a-zA-Z\s]/g, " ")
    .replace(/\b(my name is|i am|this is|it's|it is|im)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return defaultName || "Candidate";
  }

  const words = cleaned.split(" ").filter(Boolean).slice(0, 2);
  const normalized = words.join(" ").trim();
  return normalized || defaultName || "Candidate";
};

const getQuestionTypeForPhase = (phase, domainType, questionCount) => {
  if (phase === QUESTION_PHASE.INTRO) {
    return questionCount === 0 ? "skill" : "skill";
  }
  if (phase === QUESTION_PHASE.MAIN) {
    const types = domainType === "it"
      ? ["technical", "mcq", "technical"]
      : ["skill", "mcq", "logical"];
    return types[questionCount % types.length];
  }
  if (phase === QUESTION_PHASE.PRACTICAL) {
    return domainType === "it" ? "coding" : "skill";
  }
  return "skill";
};

const getInterviewPhase = (timeLeftSec, totalDurationSec) => {
  const elapsed = totalDurationSec - timeLeftSec;
  const progress = elapsed / Math.max(1, totalDurationSec);
  if (progress < 0.2) return QUESTION_PHASE.INTRO;
  if (progress < 0.6) return QUESTION_PHASE.MAIN;
  return QUESTION_PHASE.PRACTICAL;
};

export default function useInterviewEngine({
  setup,
  durationSec = 900,
  onInterviewFinished
} = {}) {
  const [phase, setPhase] = useState(INTERVIEW_PHASE.IDLE);
  const [currentQuestion, setCurrentQuestion] = useState("");
  const [currentQuestionType, setCurrentQuestionType] = useState("technical");
  const [history, setHistory] = useState([]);
  const [timeLeftSec, setTimeLeftSec] = useState(durationSec);
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [latestError, setLatestError] = useState("");
  const [candidateName, setCandidateName] = useState(setup?.fullName || "Candidate");
  const [feedback, setFeedback] = useState(null);
  const [startedAt, setStartedAt] = useState(null);
  const [endedAt, setEndedAt] = useState(null);
  const [domainType, setDomainType] = useState("it");
  const [questionBank, setQuestionBank] = useState([]);
  const [questionBankLoaded, setQuestionBankLoaded] = useState(false);
  const [bankLoadError, setBankLoadError] = useState("");
  const [currentQuestionOptions, setCurrentQuestionOptions] = useState(null);

  const phaseRef = useRef(phase);
  const historyRef = useRef(history);
  const currentQuestionRef = useRef(currentQuestion);
  const currentQuestionTypeRef = useRef(currentQuestionType);
  const currentQuestionOptionsRef = useRef(currentQuestionOptions);
  const candidateNameRef = useRef(candidateName);
  const startedAtRef = useRef(startedAt);
  const activeRef = useRef(false);
  const finishLockRef = useRef(false);
  const processingRef = useRef(false);
  const timerRef = useRef(null);
  const generationRunRef = useRef(0);
  const answerCommitTimerRef = useRef(null);
  const latestSpeechRef = useRef("");
  const captureModeRef = useRef("answer");
  const emptyRetryCountRef = useRef(0);
  const submitCaptureRef = useRef(() => {});
  const adminQueueRef = useRef([]);
  const askedQuestionsRef = useRef(new Set());
  const allAskedQuestionsRef = useRef(new Set());
  const sessionSeedRef = useRef(Math.floor(Math.random() * 1_000_000));
  const questionPointerRef = useRef(0);

  // Debounce "no speech detected" retries coming from Web Speech API
  const noSpeechRetryInProgressRef = useRef(false);
  const lastNoSpeechRetryAtRef = useRef(0);

  // Coding interview adaptive follow-up state
  const codingProblemRef = useRef("");
  const codingCandidateCodeRef = useRef("");
  const codingCodeOutputRef = useRef("");
  const codingFollowUpStageRef = useRef(null); // "complexity" | "optimize" | "edge" | "variation"
  const codingFollowUpProbesRef = useRef([]);

  const {
    isSupported: isSpeechSupported,
    isSpeaking,
    error: speechError,
    speak,
    stop: stopSpeaking
  } = useSpeechSynthesis();

  const clearAnswerCommitTimer = useCallback(() => {
    if (answerCommitTimerRef.current) {
      clearTimeout(answerCommitTimerRef.current);
      answerCommitTimerRef.current = null;
    }
  }, []);

  const {
    isSupported: isRecognitionSupported,
    transcript,
    interimTranscript,
    error: recognitionError,
    isListening,
    startListening,
    stopListening,
    clearTranscript
  } = useSpeechRecognition({
    autoRestart: true,
    silenceTimeoutMs: 9000,
    onStart: () => logger.info("SpeechEngine", "listening started"),
    onResult: ({ transcript: fullTranscript }) => {
      if (!activeRef.current) {
        return;
      }

      latestSpeechRef.current = String(fullTranscript || "").trim();
      clearAnswerCommitTimer();

      if (captureModeRef.current === "name" && phaseRef.current === INTERVIEW_PHASE.LISTENING_NAME) {
        answerCommitTimerRef.current = setTimeout(() => {
          submitCaptureRef.current("auto-name-idle");
        }, NAME_IDLE_SUBMIT_MS);
      }

      if (captureModeRef.current === "answer" && phaseRef.current === INTERVIEW_PHASE.LISTENING) {
        answerCommitTimerRef.current = setTimeout(() => {
          submitCaptureRef.current("auto-answer-idle");
        }, ANSWER_IDLE_SUBMIT_MS);
      }
    },
    onError: (message, event) => {
      const normalizedMessage = message || "Speech recognition failed.";
      setLatestError(normalizedMessage);

      const code = event?.error || event?.code || "";
      const isNoSpeech =
        code === "no-speech" ||
        String(normalizedMessage).toLowerCase().includes("no speech detected");

      // When the user is supposed to speak but nothing was captured, trigger the existing retry flow.
      if (!isNoSpeech) return;
      if (!activeRef.current) return;
      if (processingRef.current) return;
      if (noSpeechRetryInProgressRef.current) return;

      const isNameCapture =
        captureModeRef.current === "name" && phaseRef.current === INTERVIEW_PHASE.LISTENING_NAME;
      const isAnswerCapture =
        captureModeRef.current === "answer" && phaseRef.current === INTERVIEW_PHASE.LISTENING;
      if (!isNameCapture && !isAnswerCapture) return;

      const now = Date.now();
      const MIN_RETRY_INTERVAL_MS = 3000;
      if (now - lastNoSpeechRetryAtRef.current < MIN_RETRY_INTERVAL_MS) return;

      if (emptyRetryCountRef.current < MAX_EMPTY_RETRIES) {
        emptyRetryCountRef.current += 1;
        lastNoSpeechRetryAtRef.current = now;
        noSpeechRetryInProgressRef.current = true;

        const retryFn = isNameCapture ? promptRetryName : promptRetryAnswer;

        // retryFn is async; schedule it so we don't block the speech callback.
        Promise.resolve()
          .then(async () => {
            await retryFn();
          })
          .finally(() => {
            noSpeechRetryInProgressRef.current = false;
          });
      }
    }
  });

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  useEffect(() => {
    historyRef.current = history;
  }, [history]);

  useEffect(() => {
    currentQuestionRef.current = currentQuestion;
  }, [currentQuestion]);

  useEffect(() => {
    currentQuestionTypeRef.current = currentQuestionType;
  }, [currentQuestionType]);

  useEffect(() => {
    currentQuestionOptionsRef.current = currentQuestionOptions;
  }, [currentQuestionOptions]);

  useEffect(() => {
    candidateNameRef.current = candidateName;
  }, [candidateName]);

  useEffect(() => {
    startedAtRef.current = startedAt;
  }, [startedAt]);

  useEffect(() => {
    if (!activeRef.current) {
      setTimeLeftSec(durationSec);
    }
  }, [durationSec]);

  const beginListening = useCallback(
    ({ mode = "answer", resetRetryCount = false } = {}) => {
      captureModeRef.current = mode;
      clearTranscript();
      latestSpeechRef.current = "";
      clearAnswerCommitTimer();

      if (mode === "name") {
        setPhase(INTERVIEW_PHASE.LISTENING_NAME);
      } else {
        setPhase(INTERVIEW_PHASE.LISTENING);
      }

      if (resetRetryCount) {
        emptyRetryCountRef.current = 0;
      }

      startListening({ resetTranscript: true });
    },
    [clearAnswerCommitTimer, clearTranscript, startListening]
  );

  const speakText = useCallback(
    async (text, phaseName, { allowWhenInactive = false } = {}) => {
      const normalized = String(text || "").trim();
      if (!normalized) {
        return;
      }
      if (!allowWhenInactive && !activeRef.current) {
        return;
      }
      if (phaseName) {
        setPhase(phaseName);
      }

      clearAnswerCommitTimer();
      stopListening();

      try {
        await speak(normalized, { rate: 0.9, pitch: 1, volume: 1 });
      } catch (error) {
        setLatestError("AI voice playback failed. Continuing in text mode.");
        logger.warn("SpeechEngine", "tts output failed", {
          message: error?.message || "Unknown error"
        });
      }
    },
    [clearAnswerCommitTimer, speak, stopListening]
  );

  // Extracts the "template fingerprint" — strips skill names from question for comparison
  const getQuestionFingerprint = useCallback((questionText, skillsList = []) => {
    let normalized = String(questionText || "")
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();

    // Remove all skill names from the text to get the template shape
    const skills = Array.isArray(skillsList) ? skillsList : (setup?.skillsList || []);
    for (const skill of skills) {
      const escaped = String(skill || "").toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (escaped) {
        normalized = normalized.replace(new RegExp(escaped, "g"), "SKILL");
      }
    }

    // Take first 120 chars of the normalized + skill-stripped version
    return normalized.substring(0, 120).trim();
  }, [setup?.skillsList]);

  const markAsked = useCallback((questionText) => {
    const exact = String(questionText || "").toLowerCase().trim().substring(0, 100);
    const fingerprint = getQuestionFingerprint(questionText);
    if (exact) allAskedQuestionsRef.current.add(exact);
    if (fingerprint) allAskedQuestionsRef.current.add(`fp:${fingerprint}`);
  }, [getQuestionFingerprint]);

  const wasAsked = useCallback((questionText) => {
    const exact = String(questionText || "").toLowerCase().trim().substring(0, 100);
    const fingerprint = getQuestionFingerprint(questionText);
    if (exact && allAskedQuestionsRef.current.has(exact)) return true;
    if (fingerprint && allAskedQuestionsRef.current.has(`fp:${fingerprint}`)) return true;
    return false;
  }, [getQuestionFingerprint]);

  const parseMcqFromText = useCallback((text = "") => {
    const optionPattern = /^(?:\(?[A-Da-d]\)|[A-Da-d][).])\s+(.+)$/;
    const lines = String(text)
      .split(/\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const questionLines = [];
    const options = [];

    for (const line of lines) {
      const match = line.match(optionPattern);
      if (match) {
        options.push(match[1].trim());
      } else if (options.length === 0) {
        questionLines.push(line);
      }
    }

    if (options.length >= 2) {
      return {
        question: questionLines.join(" ").trim() || String(text || "").trim(),
        options: options.slice(0, 4)
      };
    }
    return null;
  }, []);

  const isQuestionOnSkill = useCallback((questionText, skillsList = []) => {
    if (!skillsList.length) {
      return true;
    }
    const qLower = String(questionText || "").toLowerCase();
    return skillsList.some((skill) =>
      qLower.includes(String(skill || "").toLowerCase().trim())
    );
  }, []);

  const askQuestion = useCallback(
    async ({
      text,
      type = "technical",
      source = "question-engine",
      remember = true,
      options = null
    }) => {
      const questionText = String(text || "").trim();
      if (!questionText || !activeRef.current) {
        return;
      }

      setCurrentQuestion(questionText);
      setCurrentQuestionType(type);
      setCurrentQuestionOptions(Array.isArray(options) ? options : null);
      setPhase(INTERVIEW_PHASE.QUESTION);

      const normalizedKey = normalizeForSet(questionText);
      if (remember && normalizedKey) {
        askedQuestionsRef.current.add(normalizedKey);
        markAsked(questionText);
        rememberQuestion(questionText);
      }

      logger.info("QuestionEngine", "asking question", { source, type });
      await speakText(questionText, INTERVIEW_PHASE.QUESTION);

      if (!activeRef.current) {
        return;
      }

      if (type === "coding") {
        return;
      }

      await delay(POST_TTS_LISTEN_DELAY_MS);
      beginListening({ mode: "answer", resetRetryCount: true });
    },
    [beginListening, markAsked, speakText]
  );

  const promptRetryAnswer = useCallback(async () => {
    if (!activeRef.current) {
      return;
    }

    await speakText("I could not catch that clearly. Please repeat your answer.");
    if (!activeRef.current) {
      return;
    }
    beginListening({ mode: "answer" });
  }, [beginListening, speakText]);

  const promptRetryName = useCallback(async () => {
    if (!activeRef.current) {
      return;
    }

    await speakText("I could not catch that clearly. Please repeat your name.");
    if (!activeRef.current) {
      return;
    }
    beginListening({ mode: "name" });
  }, [beginListening, speakText]);

  const getNextBankQuestion = useCallback(() => {
    if (!questionBank.length) {
      return null;
    }
    return questionBank[questionPointerRef.current] || null;
  }, [questionBank]);

  const generateAndAskNextQuestion = useCallback(
    async ({ candidateAnswer, updatedHistory }) => {
      if (!activeRef.current) {
        return;
      }

      setPhase(INTERVIEW_PHASE.THINKING);
      const runId = generationRunRef.current + 1;
      generationRunRef.current = runId;

      let bankQ = getNextBankQuestion();
      const currentPhase = getInterviewPhase(timeLeftSec, Number(durationSec) || 900);

      // Define which question types are acceptable per interview phase
      const PHASE_ALLOWED_TYPES = {
        [QUESTION_PHASE.INTRO]:      new Set(["behavioral", "intro", "skill"]),
        [QUESTION_PHASE.MAIN]:       new Set(["technical", "mcq", "skill", "logical"]),
        [QUESTION_PHASE.PRACTICAL]:  new Set(["coding", "skill", "logical", "technical"])
      };
      const allowedTypes = PHASE_ALLOWED_TYPES[currentPhase] || new Set(["technical", "skill"]);

      let phaseSkipCount = 0;

      while (bankQ) {
        questionPointerRef.current += 1;

        // Skip already-asked questions
        if (wasAsked(bankQ.question)) {
          logger.debug("useInterviewEngine", "bank question already asked, skipping");
          bankQ = getNextBankQuestion();
          continue;
        }

        // Skip questions not related to candidate skills
        const onSkill = isQuestionOnSkill(bankQ.question, setup?.skillsList || []);
        if (!onSkill) {
          logger.warn("useInterviewEngine", "bank question failed skill validation, skipping");
          bankQ = getNextBankQuestion();
          continue;
        }

        // Skip wrong-phase type — but allow at most 4 skips to avoid exhausting bank
        const typeOk = allowedTypes.has(bankQ.type) || phaseSkipCount >= 4;
        if (!typeOk) {
          phaseSkipCount += 1;
          bankQ = getNextBankQuestion();
          continue;
        }

        break;
      }

      if (bankQ) {
        if (!activeRef.current || runId !== generationRunRef.current) {
          return;
        }
        markAsked(bankQ.question);
        setPhase(INTERVIEW_PHASE.NEXT_QUESTION);
        await askQuestion({
          text: bankQ.question,
          type: bankQ.type,
          source: "question-bank",
          options: bankQ.options || null
        });
        return;
      }

      const phaseForNext = getInterviewPhase(timeLeftSec, Number(durationSec) || 900);
      const nextType = getQuestionTypeForPhase(
        phaseForNext,
        domainType,
        updatedHistory.length
      );
      const shouldUseAdminQuestion =
        adminQueueRef.current.length > 0 &&
        (updatedHistory.length % 3 === 0 || updatedHistory.length < 2);

      let questionPayload = null;

      if (shouldUseAdminQuestion) {
        const admin = adminQueueRef.current.shift();
        if (admin?.text) {
          questionPayload = {
            text: admin.text,
            type: admin.type || nextType,
            source: "admin"
          };
        }
      }

      const previousQuestionsArray = Array.from(allAskedQuestionsRef.current);

      let retryAttempt = 0;
      while (!questionPayload && retryAttempt < 4) {
        const lastTurn = updatedHistory[updatedHistory.length - 1];
        const answerScore = lastTurn?.answerScore ?? null;
        const candidateWeaknesses = updatedHistory
          .filter((t) => typeof t.answerScore === "number" && t.answerScore < 5)
          .map((t) => t.questionType)
          .slice(-3);
        const candidateStrengths = updatedHistory
          .filter((t) => typeof t.answerScore === "number" && t.answerScore >= 8)
          .map((t) => t.questionType)
          .slice(-3);
        const panelPersona = getPanelTurn({
          questionCount: updatedHistory.length + retryAttempt,
          questionType: nextType,
          domainType
        });

        const generated = await generateNextQuestion({
          setup,
          history: updatedHistory,
          lastAnswer: candidateAnswer,
          questionCount: updatedHistory.length + retryAttempt,
          previousQuestions: previousQuestionsArray,
          questionType: nextType,
          domainType,
          randomSeed: sessionSeedRef.current + retryAttempt,
          persona: panelPersona,
          answerScore,
          candidateWeaknesses,
          candidateStrengths
        });
        const parsedFromResult =
          Array.isArray(generated.parsedOptions) && generated.parsedOptions.length >= 2
            ? {
                question: String(generated.question || "").trim(),
                options: generated.parsedOptions.map(String).slice(0, 4)
              }
            : parseMcqFromText(generated.question);

        questionPayload = parsedFromResult
          ? {
              text: parsedFromResult.question,
              type: "mcq",
              source: generated.source,
              options: parsedFromResult.options
            }
          : {
              text: generated.question,
              type: nextType,
              source: generated.source,
              options: null
            };

        const normalized = normalizeForSet(questionPayload.text);
        if (normalized && (askedQuestionsRef.current.has(normalized) || wasAsked(questionPayload.text))) {
          questionPayload = null;
          retryAttempt += 1;
          continue;
        }
        break;
      }

      if (!questionPayload) {
        // Last-resort fallback: rotate through skills AND question templates to avoid repeats
        const skills = setup?.skillsList || [];
        const turnIndex = updatedHistory.length;

        // Per-skill, per-type template bank — never the same sentence twice
        const LAST_RESORT_BANK = [];
        if (skills.length > 0) {
          for (let i = 0; i < skills.length; i++) {
            const sk = skills[i];
            LAST_RESORT_BANK.push(
              { text: `What is one concept or feature in ${sk} that most beginners overlook?`, type: "technical" },
              { text: `Describe the most complex task you have completed using ${sk}.`, type: "skill" },
              { text: `How do you debug a problem when working with ${sk}?`, type: "technical" },
              { text: `What are the limitations or drawbacks of ${sk} that you have encountered?`, type: "technical" },
              { text: `Give an example of a time ${sk} saved you significant time or effort on a real task.`, type: "behavioral" }
            );
          }
        } else {
          LAST_RESORT_BANK.push(
            { text: "What has been your most technically challenging project and how did you approach it?", type: "skill" },
            { text: "How do you ensure the quality of your work before delivering it?", type: "behavioral" },
            { text: "Describe a time you had to learn something new under time pressure. What was your strategy?", type: "behavioral" },
            { text: "How do you prioritize tasks when multiple deadlines conflict?", type: "logical" },
            { text: "What do you consider your strongest technical skill and why?", type: "skill" }
          );
        }

        // Filter out already-asked questions
        const freshFallbacks = LAST_RESORT_BANK.filter(
          (item) => !wasAsked(item.text)
        );
        const chosen = freshFallbacks.length > 0
          ? freshFallbacks[turnIndex % freshFallbacks.length]
          : LAST_RESORT_BANK[turnIndex % LAST_RESORT_BANK.length];

        questionPayload = {
          text: chosen.text,
          type: chosen.type || nextType,
          source: "fallback",
          options: null
        };
      }

      if (!activeRef.current || runId !== generationRunRef.current) {
        return;
      }

      markAsked(questionPayload.text);
      setPhase(INTERVIEW_PHASE.NEXT_QUESTION);
      await askQuestion(questionPayload);
    },
    [
      askQuestion,
      domainType,
      durationSec,
      getNextBankQuestion,
      getQuestionFingerprint,
      isQuestionOnSkill,
      markAsked,
      parseMcqFromText,
      setup,
      timeLeftSec,
      wasAsked
    ]
  );

  const finalizeInterview = useCallback(
    async (reason = "manual-stop") => {
      if (finishLockRef.current) {
        return;
      }

      finishLockRef.current = true;
      activeRef.current = false;
      processingRef.current = false;
      setIsInterviewActive(false);
      clearAnswerCommitTimer();
      stopListening();

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      setPhase(INTERVIEW_PHASE.INTERVIEW_COMPLETE);
      const finishedAt = new Date().toISOString();
      setEndedAt(finishedAt);

      const closingMessage =
        reason === "timer-ended"
          ? "Thank you for attending the interview. The interview time has completed."
          : "Thank you for attending the interview.";

      await speakText(closingMessage, INTERVIEW_PHASE.INTERVIEW_COMPLETE, {
        allowWhenInactive: true
      });

      let generatedFeedback = null;
      try {
        const answersForAI = historyRef.current.map((turn) => ({
          text: String(turn.answer || ""),
          code: turn.codeSubmission || null
        }));
        const questionsForAI = questionBank.length
          ? questionBank
          : historyRef.current.map((turn, idx) => ({
              questionNumber: idx + 1,
              question: turn.question,
              type: turn.questionType || "technical",
              options: null
            }));

        generatedFeedback = await generateAIFinalFeedback({
          jobRole: setup?.role || "Professional",
          skills: setup?.skillsList || [],
          questions: questionsForAI,
          answers: answersForAI,
          candidateName: candidateNameRef.current || setup?.fullName || "Candidate",
          perAnswerScores: historyRef.current.map((turn) => turn.answerScore ?? null)
        });
      } catch (error) {
        logger.warn("useInterviewEngine", "AI feedback failed, using local fallback", {
          error: error?.message
        });
        const { generateInterviewFeedback } = await import("../services/feedbackService");
        generatedFeedback = generateInterviewFeedback({
          history: historyRef.current,
          setup,
          candidateName: candidateNameRef.current
        });
      }

      if (generatedFeedback?.overall?.score != null && generatedFeedback?.score == null) {
        generatedFeedback = {
          ...generatedFeedback,
          score: generatedFeedback.overall.score,
          summary: generatedFeedback.summary || generatedFeedback.overall.comment || ""
        };
      }

      setFeedback(generatedFeedback);
      setPhase(INTERVIEW_PHASE.FEEDBACK);

      logger.info("InterviewFlow", "interview finalized", {
        reason,
        turns: historyRef.current.length,
        score: generatedFeedback?.overall?.score ?? generatedFeedback?.score
      });

      if (typeof onInterviewFinished === "function") {
        onInterviewFinished({
          reason,
          turns: historyRef.current,
          feedback: generatedFeedback,
          candidateName: candidateNameRef.current,
          startedAt: startedAtRef.current,
          endedAt: finishedAt
        });
      }

      finishLockRef.current = false;
    },
    [clearAnswerCommitTimer, onInterviewFinished, questionBank, setup, speakText, stopListening]
  );

  const processCandidateAnswer = useCallback(
    async (answerText, source, metadata = {}) => {
      const answer = String(answerText || "").trim() || "No answer provided.";
      const question = currentQuestionRef.current;

      let evaluation = null;
      try {
        evaluation = await evaluateAnswer({
          question,
          answer,
          jobRole: setup?.role || "Professional",
          skills: setup?.skillsList || [],
          questionType: currentQuestionTypeRef.current,
          persona: setup?.persona || "hr"
        });
      } catch (error) {
        logger.warn("useInterviewEngine", "evaluateAnswer failed", { error: error?.message });
      }

      let ack = evaluation?.acknowledgment || "";
      if (!ack) {
        ack = await generatePoliteAcknowledgement({
          answer,
          question,
          setup
        });
      }

      const turn = {
        question,
        questionType: currentQuestionTypeRef.current,
        answer,
        aiResponse: ack,
        answerScore: typeof evaluation?.score === "number" ? evaluation.score : null,
        source,
        ...metadata
      };

      const updatedHistory = [...historyRef.current, turn];
      historyRef.current = updatedHistory;
      setHistory(updatedHistory);
      emptyRetryCountRef.current = 0;

      if (evaluation?.acknowledgment && !evaluation.shouldSkip) {
        await speakText(evaluation.acknowledgment);
      } else if (!evaluation?.shouldSkip && ack) {
        await speakText(ack);
      }
      if (!activeRef.current) {
        return;
      }

      const currentQuestionType = currentQuestionTypeRef.current;
      const isCodingSubmit = currentQuestionType === "coding" && source === "coding-submit";
      const isCodingFollowUp = currentQuestionType === "coding_followup";

      // Adaptive coding follow-up stages: complexity -> optimize -> edge -> variation
      if (isCodingSubmit || isCodingFollowUp) {
        const stageOrder = ["complexity", "optimize", "edge", "variation"];
        let stageToAsk = null;

        if (isCodingSubmit) {
          stageToAsk = codingFollowUpStageRef.current || "complexity";
        } else {
          const completedStage = codingFollowUpStageRef.current;
          const idx = stageOrder.indexOf(completedStage);
          stageToAsk = idx >= 0 ? stageOrder[idx + 1] : null;
        }

        if (timeLeftSec > 90 && stageToAsk && codingProblemRef.current) {
          codingFollowUpStageRef.current = stageToAsk;

          const followUp = await generateCodingFollowUp({
            setup,
            codingQuestion: codingProblemRef.current,
            candidateCode: codingCandidateCodeRef.current,
            codeOutput: codingCodeOutputRef.current,
            previousCodingProbes: codingFollowUpProbesRef.current,
            followUpStage: stageToAsk,
            persona: "technical"
          });

          codingFollowUpProbesRef.current.push(followUp.question);
          await askQuestion({
            text: followUp.question,
            type: "coding_followup",
            source: followUp.source || "coding-followup",
            options: null
          });
          return;
        }

        // No further coding follow-ups
        codingFollowUpStageRef.current = null;
        codingFollowUpProbesRef.current = [];
      }

      if (
        !isCodingSubmit &&
        !isCodingFollowUp &&
        evaluation?.followUp &&
        evaluation?.followUpQuestion &&
        !evaluation.shouldSkip &&
        timeLeftSec > 90
      ) {
        await askQuestion({
          text: evaluation.followUpQuestion,
          type: "followup",
          source: evaluation.source || "evaluation-followup",
          options: null
        });
        return;
      }

      await generateAndAskNextQuestion({
        candidateAnswer: answer,
        updatedHistory
      });
    },
    [askQuestion, generateAndAskNextQuestion, generateCodingFollowUp, setup, speakText, timeLeftSec]
  );

  const submitDirectAnswer = useCallback(
    async (answerText, source = "manual-direct") => {
      const normalizedAnswer = String(answerText || "").trim();
      if (!activeRef.current || processingRef.current || !normalizedAnswer) {
        return;
      }
      processingRef.current = true;
      clearAnswerCommitTimer();
      stopListening();
      await processCandidateAnswer(normalizedAnswer, source);
      processingRef.current = false;
    },
    [clearAnswerCommitTimer, processCandidateAnswer, stopListening]
  );

  const submitCurrentCapture = useCallback(
    async (source = "manual-submit") => {
      if (!activeRef.current || processingRef.current) {
        return;
      }

      const mode = captureModeRef.current;
      const isNameCapture = mode === "name" && phaseRef.current === INTERVIEW_PHASE.LISTENING_NAME;
      const isAnswerCapture = mode === "answer" && phaseRef.current === INTERVIEW_PHASE.LISTENING;

      if (!isNameCapture && !isAnswerCapture) {
        return;
      }

      processingRef.current = true;
      clearAnswerCommitTimer();
      stopListening();

      const capturedValue = String(
        latestSpeechRef.current || `${transcript} ${interimTranscript}`.trim()
      ).trim();

      if (isNameCapture) {
        const name = parseCandidateName(capturedValue, setup?.fullName || "Candidate");
        setCandidateName(name);
        setLatestError("");
        setPhase(INTERVIEW_PHASE.INTRO_QUESTION);

        const introQuestion = `Nice to meet you ${name}. Could you please tell me a little about yourself?`;
        setCurrentQuestion(introQuestion);
        setCurrentQuestionType("intro");
        setCurrentQuestionOptions(null);
        markAsked(introQuestion);

        await speakText(introQuestion, INTERVIEW_PHASE.INTRO_QUESTION);

        if (activeRef.current) {
          await delay(POST_TTS_LISTEN_DELAY_MS);
          beginListening({ mode: "answer", resetRetryCount: true });
        }

        processingRef.current = false;
        return;
      }

      const echoScore = computeQuestionEchoScore(currentQuestionRef.current, capturedValue);
      const appearsToBeQuestionEcho = echoScore >= 0.78;

      if (!capturedValue || appearsToBeQuestionEcho) {
        if (appearsToBeQuestionEcho) {
          logger.warn("InterviewFlow", "possible tts echo detected", {
            echoScore: Number(echoScore.toFixed(2))
          });
        }

        if (emptyRetryCountRef.current < MAX_EMPTY_RETRIES) {
          emptyRetryCountRef.current += 1;
          processingRef.current = false;
          await promptRetryAnswer();
          return;
        }
      }

      await processCandidateAnswer(capturedValue || "No audible response captured.", source);
      processingRef.current = false;
    },
    [
      beginListening,
      clearAnswerCommitTimer,
      interimTranscript,
      processCandidateAnswer,
      promptRetryAnswer,
      setup?.fullName,
      speakText,
      stopListening,
      transcript,
      markAsked
    ]
  );

  submitCaptureRef.current = submitCurrentCapture;

  const submitCodeAnswer = useCallback(
    async ({ language, code, output }) => {
      if (!activeRef.current || processingRef.current) {
        return;
      }
      if (currentQuestionTypeRef.current !== "coding") {
        return;
      }

      processingRef.current = true;

      // Kick off adaptive coding follow-up stages after code submission.
      codingProblemRef.current = currentQuestionRef.current;
      codingCandidateCodeRef.current = code || "";
      codingCodeOutputRef.current = output || "";
      codingFollowUpStageRef.current = "complexity";
      codingFollowUpProbesRef.current = [];

      const answerText = `Coding Submission (${language})
Code:
${code || "No code submitted."}

Run Output:
${output || "No run output."}`;

      await processCandidateAnswer(answerText, "coding-submit", {
        codeSubmission: code || "",
        codeLanguage: language || "",
        codeOutput: output || ""
      });
      processingRef.current = false;
    },
    [processCandidateAnswer]
  );

  const startInterview = useCallback(async () => {
    if (activeRef.current) {
      return;
    }

    const startedTime = new Date().toISOString();
    const duration = Number(durationSec) || 900;
    const detectedDomain = setup?.industryType || inferDomainType(setup?.skillsList || setup?.skills || "");
    const resolvedDomain = SUPPORTED_DOMAINS.has(detectedDomain) ? detectedDomain : "general";

    activeRef.current = true;
    processingRef.current = false;
    setIsInterviewActive(true);
    setHistory([]);
    setCurrentQuestion("");
    setCurrentQuestionType("technical");
    setCurrentQuestionOptions(null);
    setLatestError("");
    setFeedback(null);
    setQuestionBank([]);
    setQuestionBankLoaded(false);
    setBankLoadError("");
    setCandidateName(setup?.fullName || "Candidate");
    setStartedAt(startedTime);
    startedAtRef.current = startedTime;
    setEndedAt(null);
    setTimeLeftSec(duration);
    setDomainType(resolvedDomain);
    generationRunRef.current += 1;
    sessionSeedRef.current = Math.floor(Math.random() * 1_000_000);
    emptyRetryCountRef.current = 0;
    adminQueueRef.current = shuffleQuestions(setup?.adminQuestions || []);
    allAskedQuestionsRef.current = new Set();
    askedQuestionsRef.current = new Set(
      getQuestionMemory().map((question) => normalizeForSet(question))
    );

    codingProblemRef.current = "";
    codingCandidateCodeRef.current = "";
    codingCodeOutputRef.current = "";
    codingFollowUpStageRef.current = null;
    codingFollowUpProbesRef.current = [];

    logger.info("InterviewFlow", "start", {
      durationSec: duration,
      domain: resolvedDomain,
      adminQuestions: adminQueueRef.current.length,
      seed: sessionSeedRef.current
    });

    setPhase(INTERVIEW_PHASE.THINKING);
    let bank = [];
    try {
      bank = await generateInterviewQuestions({
        jobRole: setup?.role || "Professional",
        skills: setup?.skillsList || [],
        experience: setup?.experience || "0",
        durationMinutes: Math.round((duration || 900) / 60),
        domainType: resolvedDomain || "general",
        jdText: setup?.jdText || (
          setup?.jd?.purpose
            ? `${setup.jd.purpose}\n${(setup.jd.responsibilities || []).join("\n")}`
            : ""
        ),
        recruiterQuestions: (setup?.adminQuestions || [])
          .map((question) => (typeof question === "string" ? question : question.text || ""))
          .filter(Boolean),
        persona: setup?.persona || "hr"
      });
      // Sort bank to match 20/40/40 phase distribution
      // Greeting/behavioral first → technical/mcq middle → coding/practical last
      const TYPE_PRIORITY = {
        behavioral: 0, intro: 0, skill: 1,
        technical: 2, mcq: 3,
        logical: 4, coding: 5, practical: 5
      };
      const introItems    = bank.filter((q) => q.isIntro || q.isRecruiter);
      const nonIntroItems = bank.filter((q) => !q.isIntro && !q.isRecruiter);
      const sortedBank = [
        ...introItems,
        ...nonIntroItems.sort((a, b) =>
          (TYPE_PRIORITY[a.type] ?? 3) - (TYPE_PRIORITY[b.type] ?? 3)
        )
      ];

      setQuestionBank(sortedBank);
      setQuestionBankLoaded(true);
      questionPointerRef.current = sortedBank[0]?.isIntro ? 1 : 0;
      logger.info("useInterviewEngine", "bank loaded and sorted", { total: sortedBank.length });
    } catch (error) {
      logger.warn("useInterviewEngine", "bank failed, using live generation fallback", {
        error: error?.message
      });
      setBankLoadError(error?.message || "Bank failed");
      questionPointerRef.current = 0;
    }

    await speakText("Hello! Welcome to your AI interview.", INTERVIEW_PHASE.GREETING);
    if (!activeRef.current) {
      return;
    }

    await speakText("May I know your name?", INTERVIEW_PHASE.GREETING);
    if (!activeRef.current) {
      return;
    }

    await delay(POST_TTS_LISTEN_DELAY_MS);
    beginListening({ mode: "name", resetRetryCount: true });
  }, [beginListening, durationSec, setup, speakText]);

  const repeatQuestion = useCallback(() => {
    if (!activeRef.current) {
      return;
    }
    if (!currentQuestionRef.current) {
      return;
    }
    if (currentQuestionTypeRef.current === "coding") {
      return;
    }
    beginListening({ mode: "answer", resetRetryCount: true });
  }, [beginListening]);

  const speakAgain = useCallback(async () => {
    if (!activeRef.current) {
      return;
    }
    if (!currentQuestionRef.current) {
      return;
    }
    await askQuestion({
      text: currentQuestionRef.current,
      type: currentQuestionTypeRef.current,
      source: "repeat-speak",
      remember: false,
      options: currentQuestionOptionsRef.current
    });
  }, [askQuestion]);

  const skipQuestion = useCallback(async () => {
    if (!activeRef.current || processingRef.current) {
      return;
    }
    if (!currentQuestionRef.current) {
      return;
    }

    processingRef.current = true;
    clearAnswerCommitTimer();
    stopListening();

    await processCandidateAnswer("Skipped by candidate.", "skip-question");
    processingRef.current = false;
  }, [clearAnswerCommitTimer, processCandidateAnswer, stopListening]);

  const stopInterview = useCallback(async () => {
    await finalizeInterview("manual-stop");
  }, [finalizeInterview]);

  useEffect(() => {
    if (!isInterviewActive) {
      return undefined;
    }

    timerRef.current = setInterval(() => {
      setTimeLeftSec((prev) => {
        if (prev <= 1) {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          Promise.resolve().then(() => finalizeInterview("timer-ended"));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [finalizeInterview, isInterviewActive]);

  useEffect(
    () => () => {
      activeRef.current = false;
      processingRef.current = false;
      clearAnswerCommitTimer();
      stopListening();
      stopSpeaking();
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    },
    [clearAnswerCommitTimer, stopListening, stopSpeaking]
  );

  const liveTranscript = useMemo(
    () => `${transcript} ${interimTranscript}`.trim(),
    [interimTranscript, transcript]
  );

  const clearError = useCallback(() => setLatestError(""), []);

  return {
    phase,
    currentQuestion,
    currentQuestionType,
    currentQuestionOptions,
    questionBankLoaded,
    bankLoadError,
    history,
    timeLeftSec,
    isInterviewActive,
    latestError,
    candidateName,
    feedback,
    startedAt,
    endedAt,
    domainType,
    transcript,
    interimTranscript,
    liveTranscript,
    isListening,
    isSpeaking,
    speechError,
    recognitionError,
    capabilities: {
      speechRecognition: isRecognitionSupported,
      speechSynthesis: isSpeechSupported
    },
    startInterview,
    stopInterview,
    repeatQuestion,
    speakAgain,
    skipQuestion,
    submitAnswer: submitCurrentCapture,
    submitDirectAnswer,
    submitCodeAnswer,
    clearError
  };
}
