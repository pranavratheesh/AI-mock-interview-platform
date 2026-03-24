import { useCallback, useEffect, useRef, useState } from "react";
import logger from "../utils/logger";

const DEFAULT_RESTART_DELAY = 850;
const DEFAULT_SILENCE_TIMEOUT = 9000;

const normalizeErrorMessage = (code) => {
  if (code === "not-allowed" || code === "service-not-allowed") {
    return "Microphone permission denied. Please allow microphone access.";
  }
  if (code === "audio-capture") {
    return "Microphone was not detected or is disconnected.";
  }
  if (code === "network") {
    return "Speech recognition network error occurred.";
  }
  if (code === "no-speech") {
    return "No speech detected. Please speak clearly.";
  }
  return code || "Speech recognition failed.";
};

export default function useSpeechRecognition({
  lang = "en-US",
  continuous = true,
  interimResults = true,
  autoRestart = true,
  restartDelayMs = DEFAULT_RESTART_DELAY,
  silenceTimeoutMs = DEFAULT_SILENCE_TIMEOUT,
  onStart,
  onResult,
  onError,
  onEnd
} = {}) {
  const SpeechRecognition =
    typeof window !== "undefined" &&
    (window.SpeechRecognition || window.webkitSpeechRecognition);

  const isSupported = Boolean(SpeechRecognition);

  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState(null);

  const transcriptRef = useRef("");
  const recognitionRef = useRef(null);
  const shouldBeListeningRef = useRef(false);
  const isListeningRef = useRef(false);
  const isStartingRef = useRef(false);
  const manualStopRef = useRef(false);
  const restartTimerRef = useRef(null);
  const silenceTimerRef = useRef(null);

  const callbackRef = useRef({
    onStart,
    onResult,
    onError,
    onEnd
  });

  useEffect(() => {
    callbackRef.current = {
      onStart,
      onResult,
      onError,
      onEnd
    };
  }, [onStart, onResult, onError, onEnd]);

  const clearRestartTimer = useCallback(() => {
    if (restartTimerRef.current) {
      clearTimeout(restartTimerRef.current);
      restartTimerRef.current = null;
    }
  }, []);

  const clearSilenceTimer = useCallback(() => {
    if (silenceTimerRef.current) {
      clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  }, []);

  const scheduleSilenceGuard = useCallback(() => {
    clearSilenceTimer();
    if (!silenceTimeoutMs || silenceTimeoutMs < 2000) {
      return;
    }

    silenceTimerRef.current = setTimeout(() => {
      if (!shouldBeListeningRef.current || !isListeningRef.current) {
        return;
      }
      logger.warn("SpeechEngine", "silence timeout reached, forcing recognition restart");
      try {
        recognitionRef.current?.stop();
      } catch (restartError) {
        logger.warn("SpeechEngine", "failed to stop recognition on silence", {
          message: restartError.message
        });
      }
    }, silenceTimeoutMs);
  }, [clearSilenceTimer, silenceTimeoutMs]);

  const clearTranscript = useCallback(() => {
    transcriptRef.current = "";
    setTranscript("");
    setInterimTranscript("");
  }, []);

  const scheduleRestart = useCallback(() => {
    if (!autoRestart || !shouldBeListeningRef.current) {
      return;
    }

    clearRestartTimer();
    restartTimerRef.current = setTimeout(() => {
      if (!shouldBeListeningRef.current || !recognitionRef.current) {
        return;
      }

      if (isListeningRef.current || isStartingRef.current) {
        return;
      }

      try {
        isStartingRef.current = true;
        recognitionRef.current.start();
      } catch (restartError) {
        isStartingRef.current = false;
        if (restartError.name !== "InvalidStateError") {
          const message = restartError.message || "Recognition restart failed";
          setError(message);
          logger.error("SpeechEngine", "restart error", { message });
        }
      }
    }, restartDelayMs);
  }, [autoRestart, clearRestartTimer, restartDelayMs]);

  const startListening = useCallback(
    ({ resetTranscript = false } = {}) => {
      if (!isSupported || !recognitionRef.current) {
        return false;
      }

      if (resetTranscript) {
        clearTranscript();
      }

      shouldBeListeningRef.current = true;
      manualStopRef.current = false;
      clearRestartTimer();
      setError(null);

      if (isListeningRef.current || isStartingRef.current) {
        return true;
      }

      try {
        isStartingRef.current = true;
        recognitionRef.current.start();
        return true;
      } catch (startError) {
        isStartingRef.current = false;
        if (startError.name !== "InvalidStateError") {
          const message = startError.message || "Unable to start speech recognition.";
          setError(message);
          callbackRef.current.onError?.(message);
          logger.error("SpeechEngine", "start error", { message });
          return false;
        }
        return true;
      }
    },
    [clearRestartTimer, clearTranscript, isSupported]
  );

  const stopListening = useCallback(() => {
    const hadListeningIntent = shouldBeListeningRef.current || isListeningRef.current;
    shouldBeListeningRef.current = false;
    manualStopRef.current = true;
    clearRestartTimer();
    clearSilenceTimer();

    try {
      recognitionRef.current?.stop();
      if (hadListeningIntent) {
        logger.info("SpeechEngine", "stop requested");
      }
    } catch (stopError) {
      logger.warn("SpeechEngine", "stop error", { message: stopError.message });
    }

    setInterimTranscript("");
  }, [clearRestartTimer, clearSilenceTimer]);

  const restartListening = useCallback(() => {
    if (!isSupported) {
      return false;
    }

    shouldBeListeningRef.current = true;
    manualStopRef.current = false;
    clearRestartTimer();

    try {
      recognitionRef.current?.stop();
    } catch (errorOnStop) {
      logger.debug("SpeechEngine", "restart stop ignored", { message: errorOnStop.message });
    }

    scheduleRestart();
    return true;
  }, [clearRestartTimer, isSupported, scheduleRestart]);

  useEffect(() => {
    if (!isSupported) {
      return undefined;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = interimResults;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      isStartingRef.current = false;
      isListeningRef.current = true;
      setIsListening(true);
      setError(null);
      scheduleSilenceGuard();
      callbackRef.current.onStart?.();
    };

    recognition.onresult = (event) => {
      let finalChunk = "";
      let interimChunk = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        const text = result?.[0]?.transcript?.trim() || "";
        if (!text) {
          continue;
        }
        if (result.isFinal) {
          finalChunk += `${text} `;
        } else {
          interimChunk += `${text} `;
        }
      }

      const finalText = finalChunk.trim();
      const interimText = interimChunk.trim();
      let mergedTranscript = transcriptRef.current;

      if (finalText) {
        mergedTranscript = `${mergedTranscript} ${finalText}`.trim();
        transcriptRef.current = mergedTranscript;
        setTranscript(mergedTranscript);
        logger.debug("SpeechEngine", "result", { finalText });
      }

      setInterimTranscript(interimText);
      scheduleSilenceGuard();

      callbackRef.current.onResult?.({
        finalText,
        interimText,
        transcript: finalText ? mergedTranscript : `${mergedTranscript} ${interimText}`.trim()
      });
    };

    recognition.onerror = (event) => {
      const code = event?.error || "unknown";
      const message = normalizeErrorMessage(code);
      setError(message);
      logger.warn("SpeechEngine", "recognition error", { code, message });
      callbackRef.current.onError?.(message, event);

      const permissionError = code === "not-allowed" || code === "service-not-allowed";
      if (!permissionError && autoRestart && shouldBeListeningRef.current) {
        scheduleRestart();
      }
    };

    recognition.onend = () => {
      isStartingRef.current = false;
      isListeningRef.current = false;
      setIsListening(false);
      clearSilenceTimer();
      callbackRef.current.onEnd?.();

      if (manualStopRef.current) {
        manualStopRef.current = false;
        return;
      }

      if (autoRestart && shouldBeListeningRef.current) {
        scheduleRestart();
      }
    };

    recognitionRef.current = recognition;

    return () => {
      shouldBeListeningRef.current = false;
      clearRestartTimer();
      clearSilenceTimer();

      if (recognitionRef.current) {
        recognitionRef.current.onstart = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        try {
          recognitionRef.current.stop();
        } catch (cleanupError) {
          logger.debug("SpeechEngine", "cleanup stop ignored", { message: cleanupError.message });
        }
      }

      recognitionRef.current = null;
    };
  }, [
    SpeechRecognition,
    autoRestart,
    clearRestartTimer,
    clearSilenceTimer,
    continuous,
    interimResults,
    isSupported,
    lang,
    scheduleRestart,
    scheduleSilenceGuard
  ]);

  return {
    isSupported,
    isListening,
    transcript,
    interimTranscript,
    error,
    startListening,
    stopListening,
    restartListening,
    clearTranscript
  };
}
