import { useCallback, useEffect, useRef, useState } from "react";
import logger from "../utils/logger";

const PAUSE_BETWEEN_SENTENCES_MS = 180;
const DEFAULT_RATE = 0.95;
const DEFAULT_PITCH = 1;
const DEFAULT_VOLUME = 1;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getVoices = () => {
  if (!("speechSynthesis" in window)) {
    return [];
  }
  return window.speechSynthesis.getVoices() || [];
};

const splitSentences = (text = "") =>
  String(text)
    .replace(/\s+/g, " ")
    .trim()
    .split(/(?<=[.!?])\s+/)
    .filter(Boolean);

const pickNaturalEnglishVoice = (voices = [], preferredName) => {
  if (!voices.length) {
    return null;
  }

  if (preferredName) {
    const exact = voices.find((voice) => voice.name === preferredName);
    if (exact) {
      return exact;
    }
  }

  const lowerNames = ["google us english", "aria", "samantha", "jenny", "zira"];
  const preferred = voices.find((voice) => {
    const name = String(voice.name || "").toLowerCase();
    const lang = String(voice.lang || "").toLowerCase();
    return lang.startsWith("en") && lowerNames.some((tag) => name.includes(tag));
  });

  if (preferred) {
    return preferred;
  }

  return voices.find((voice) => String(voice.lang || "").toLowerCase().startsWith("en")) || voices[0];
};

export default function useSpeechSynthesis() {
  const isSupported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [voices, setVoices] = useState(() => (isSupported ? getVoices() : []));
  const [error, setError] = useState(null);

  const utteranceRef = useRef(null);
  const sessionRef = useRef(0);

  useEffect(() => {
    if (!isSupported) {
      return undefined;
    }

    const handleVoicesChanged = () => setVoices(getVoices());
    window.speechSynthesis.addEventListener("voiceschanged", handleVoicesChanged);
    setVoices(getVoices());

    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", handleVoicesChanged);
      window.speechSynthesis.cancel();
      utteranceRef.current = null;
      sessionRef.current += 1;
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) {
      return;
    }
    const wasSpeaking = window.speechSynthesis.speaking || Boolean(utteranceRef.current);
    sessionRef.current += 1;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
    if (wasSpeaking) {
      logger.info("SpeechEngine", "synthesis stopped");
    }
  }, [isSupported]);

  const speakOneChunk = useCallback(
    (chunk, options, sessionId) =>
      new Promise((resolve, reject) => {
        if (!isSupported) {
          resolve();
          return;
        }

        if (sessionId !== sessionRef.current) {
          resolve();
          return;
        }

        const utterance = new SpeechSynthesisUtterance(chunk);
        const selectedVoice = pickNaturalEnglishVoice(voices, options.voiceName);
        if (selectedVoice) {
          utterance.voice = selectedVoice;
        }

        utterance.rate = Number.isFinite(options.rate) ? options.rate : DEFAULT_RATE;
        utterance.pitch = Number.isFinite(options.pitch) ? options.pitch : DEFAULT_PITCH;
        utterance.volume = Number.isFinite(options.volume) ? options.volume : DEFAULT_VOLUME;

        utterance.onstart = () => {
          if (sessionId !== sessionRef.current) {
            resolve();
            return;
          }
          utteranceRef.current = utterance;
          setError(null);
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          if (sessionId !== sessionRef.current) {
            resolve();
            return;
          }
          utteranceRef.current = null;
          resolve();
        };

        utterance.onerror = (event) => {
          const nextError = event?.error || "Speech synthesis failed";
          const interruption = nextError === "interrupted" || nextError === "canceled";
          if (sessionId !== sessionRef.current || interruption) {
            resolve();
            return;
          }
          setError(nextError);
          utteranceRef.current = null;
          reject(new Error(nextError));
        };

        window.speechSynthesis.speak(utterance);
      }),
    [isSupported, voices]
  );

  const speak = useCallback(
    async (text, options = {}) => {
      const normalizedText = String(text || "").trim();
      if (!normalizedText) {
        return;
      }

      if (!isSupported) {
        return;
      }

      stop();
      sessionRef.current += 1;
      const sessionId = sessionRef.current;

      const chunks = splitSentences(normalizedText);
      const speakChunks = chunks.length ? chunks : [normalizedText];

      logger.info("SpeechEngine", "synthesis started");

      try {
        for (let index = 0; index < speakChunks.length; index += 1) {
          const chunk = speakChunks[index];
          await speakOneChunk(chunk, options, sessionId);
          if (index < speakChunks.length - 1) {
            await delay(PAUSE_BETWEEN_SENTENCES_MS);
          }
          if (sessionId !== sessionRef.current) {
            return;
          }
        }
      } catch (synthesisError) {
        logger.error("SpeechEngine", "synthesis error", {
          message: synthesisError.message
        });
        throw synthesisError;
      } finally {
        if (sessionId === sessionRef.current) {
          setIsSpeaking(false);
          utteranceRef.current = null;
          logger.info("SpeechEngine", "synthesis ended");
        }
      }
    },
    [isSupported, speakOneChunk, stop]
  );

  return {
    isSupported,
    isSpeaking,
    voices,
    error,
    speak,
    stop
  };
}
