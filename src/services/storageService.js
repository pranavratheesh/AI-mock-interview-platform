const QUESTION_MEMORY_KEY = "interview.question.memory.v1";
const CUSTOM_ADMIN_QUESTIONS_KEY = "interview.admin.custom.questions.v2";

const readJsonArray = (key) => {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
};

const writeJsonArray = (key, value) => {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    // Ignore write failures to keep interview flow resilient.
  }
};

const normalizeQuestion = (question) => String(question || "").trim();

const normalizeAdminQuestion = (entry) => {
  if (!entry) {
    return null;
  }

  if (typeof entry === "string") {
    const text = normalizeQuestion(entry);
    if (!text) {
      return null;
    }
    return { text, type: "technical" };
  }

  const text = normalizeQuestion(entry.text);
  if (!text) {
    return null;
  }

  const type = normalizeQuestion(entry.type || "technical").toLowerCase();
  return { text, type: type || "technical" };
};

export const getQuestionMemory = () =>
  readJsonArray(QUESTION_MEMORY_KEY)
    .map(normalizeQuestion)
    .filter(Boolean);

export const rememberQuestion = (question) => {
  const normalized = normalizeQuestion(question);
  if (!normalized) {
    return;
  }

  const current = getQuestionMemory();
  const deduped = [normalized, ...current.filter((item) => item !== normalized)];
  writeJsonArray(QUESTION_MEMORY_KEY, deduped.slice(0, 300));
};

export const getCustomAdminQuestions = () =>
  readJsonArray(CUSTOM_ADMIN_QUESTIONS_KEY)
    .map(normalizeAdminQuestion)
    .filter(Boolean);

export const addCustomAdminQuestion = (entry) => {
  const normalized = normalizeAdminQuestion(entry);
  if (!normalized) {
    return getCustomAdminQuestions();
  }

  const current = getCustomAdminQuestions();
  const deduped = [
    normalized,
    ...current.filter(
      (item) =>
        item.text.toLowerCase() !== normalized.text.toLowerCase() ||
        item.type.toLowerCase() !== normalized.type.toLowerCase()
    )
  ];

  const sliced = deduped.slice(0, 120);
  writeJsonArray(CUSTOM_ADMIN_QUESTIONS_KEY, sliced);
  return sliced;
};
