import logger from "../utils/logger";
import {
  addCustomAdminQuestion,
  getCustomAdminQuestions
} from "./storageService";

const normalizeQuestionEntry = (entry) => {
  if (!entry) {
    return null;
  }
  if (typeof entry === "string") {
    const text = String(entry).trim();
    if (!text) {
      return null;
    }
    return { text, type: "technical" };
  }

  const text = String(entry.text || "").trim();
  if (!text) {
    return null;
  }
  const type = String(entry.type || "technical").trim().toLowerCase() || "technical";
  return { text, type };
};

const dedupeQuestions = (questions = []) =>
  Array.from(
    new Map(
      questions
        .map(normalizeQuestionEntry)
        .filter(Boolean)
        .map((question) => [`${question.type}::${question.text.toLowerCase()}`, question])
    ).values()
  );

export const shuffleQuestions = (questions = []) => {
  const result = [...questions];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
};

export const loadStaticAdminQuestions = async () => {
  try {
    const response = await fetch("/admin/questions.json", { cache: "no-cache" });
    if (!response.ok) {
      throw new Error(`Failed to load admin/questions.json (${response.status})`);
    }

    const data = await response.json();
    const normalized = dedupeQuestions(data?.questions || []);
    logger.info("QuestionEngine", "admin question bank loaded", {
      count: normalized.length
    });
    return normalized;
  } catch (error) {
    logger.warn("QuestionEngine", "failed to load static admin questions", {
      message: error?.message || "Unknown error"
    });
    return [];
  }
};

export const getAllAdminQuestions = async () => {
  const staticQuestions = await loadStaticAdminQuestions();
  const customQuestions = getCustomAdminQuestions();
  return dedupeQuestions([...customQuestions, ...staticQuestions]);
};

export const addAdminQuestion = (entry) => addCustomAdminQuestion(entry);
