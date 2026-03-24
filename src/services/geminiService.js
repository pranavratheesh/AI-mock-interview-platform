import logger from "../utils/logger";

const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash").trim();
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent`;

const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 900;

const POLITE_ACKS = [
  "That's a good answer. Thank you for sharing that.",
  "Interesting approach. Thanks for explaining it clearly.",
  "Nice explanation. I appreciate the detail.",
  "Thank you for sharing that. That was helpful.",
  "Excellent perspective. I understand your approach.",
  "Great example. That really clarifies your thinking.",
  "I appreciate the thorough explanation.",
  "That's a solid understanding. Good job explaining it.",
  "Well articulated. I like how you broke that down.",
  "Thank you for being specific. That helps me understand better.",
  "I see your point. That makes perfect sense.",
  "Absolutely, that's a valid approach.",
  "Great thinking on that. I like that perspective.",
  "You've clearly thought about this deeply.",
  "That shows good problem-solving skills.",
  "I appreciate your practical approach.",
  "That's an insightful observation.",
  "You explained that very well.",
  "I can see you have solid experience in that area.",
  "That's exactly the kind of thinking we need."
];

const ROLE_LOOKUP = {
  python: ["Python Developer", "Backend Engineer", "Data Analyst", "Automation Engineer"],
  javascript: ["JavaScript Developer", "Frontend Engineer", "Full Stack Developer", "Node.js Developer"],
  java: ["Java Developer", "Backend Engineer", "Full Stack Developer", "Enterprise Developer"],
  react: ["React Developer", "Frontend Engineer", "UI Developer", "Full Stack Developer"],
  html: ["Web Developer", "Frontend Developer", "UI Developer", "Junior Web Developer"],
  css: ["Web Developer", "UI Developer", "Frontend Developer", "Junior Frontend Engineer"],
  typescript: ["TypeScript Developer", "Frontend Engineer", "Full Stack Developer", "React Developer"],
  node: ["Node.js Developer", "Backend Engineer", "Full Stack Developer", "API Developer"],
  sql: ["Database Administrator", "Data Analyst", "Backend Developer", "BI Analyst"],
  mongodb: ["Backend Developer", "Full Stack Developer", "Node.js Developer", "Database Engineer"],
  docker: ["DevOps Engineer", "Cloud Engineer", "Infrastructure Engineer", "Backend Developer"],
  aws: ["AWS Solutions Architect", "DevOps Engineer", "Cloud Engineer", "Infrastructure Engineer"],
  python3: ["Python Developer", "Backend Engineer", "Data Analyst", "Automation Engineer"],
  "machine learning": ["ML Engineer", "Data Scientist", "AI Engineer", "ML Research Engineer"],
  "data science": ["Data Scientist", "ML Engineer", "Data Analyst", "Research Analyst"],
  figma: ["UI/UX Designer", "Product Designer", "Interface Designer", "UI Designer"],
  "ui design": ["UI Designer", "UX Designer", "Product Designer", "Interface Designer"],
  writing: ["Content Writer", "Technical Writer", "Copywriter", "Content Strategist"],
  seo: ["SEO Specialist", "Digital Marketing Executive", "Content Strategist", "SEO Analyst"],
  sales: ["Sales Executive", "Business Development Manager", "Account Manager", "Sales Associate"],
  marketing: ["Marketing Executive", "Digital Marketing Specialist", "Brand Manager", "Marketing Coordinator"],
  communication: ["Communications Specialist", "Business Analyst", "PR Executive", "Corporate Trainer"],
  "public speaking": ["Corporate Trainer", "Communications Specialist", "PR Executive", "Presenter"],
  leadership: ["Team Lead", "Operations Manager", "People Manager", "Department Head"],
  hr: ["HR Executive", "Talent Acquisition Specialist", "HR Coordinator", "People Operations"],
  accounting: ["Accountant", "Finance Analyst", "Accounts Executive", "Audit Associate"],
  finance: ["Financial Analyst", "Finance Manager", "Accounts Executive", "Business Analyst"],
  excel: ["Data Analyst", "Business Analyst", "Operations Analyst", "Reporting Specialist"],
  photoshop: ["Graphic Designer", "Visual Designer", "UI Designer", "Digital Artist"],
  teaching: ["Trainer", "Instructor", "Academic Coordinator", "L&D Specialist"],
  "customer service": [
    "Customer Support Executive",
    "Client Relations Manager",
    "Customer Success Associate",
    "Support Lead"
  ]
};

// -- INTERVIEWER PERSONAS -----------------------------------------------------
export const INTERVIEWER_PERSONAS = {
  hr: {
    id: "hr",
    label: "HR Manager",
    description: "Warm, behavioral focus, cultural fit",
    style: "You are a warm, empathetic HR Manager. You focus on behavioral questions, cultural fit, soft skills, and career motivation. You are encouraging and make the candidate feel comfortable."
  },
  technical: {
    id: "technical",
    label: "Technical Lead",
    description: "Deep technical, implementation focused",
    style: "You are a sharp, precise Technical Lead. You focus on implementation details, architecture decisions, and real-world technical problem solving. You challenge vague answers and ask for specifics."
  },
  founder: {
    id: "founder",
    label: "Startup Founder",
    description: "Fast-paced, impact and adaptability focused",
    style: "You are a fast-moving Startup Founder. You care about impact, speed of execution, adaptability, and ownership mentality. You ask about results, mistakes, and how the candidate handles ambiguity."
  },
  senior: {
    id: "senior",
    label: "Senior Recruiter",
    description: "Structured, experience validation focused",
    style: "You are a methodical Senior Recruiter. You validate claims with specific examples, dig into resume gaps, and ensure the candidate meets the role requirements. You are professional and structured."
  }
};
// -----------------------------------------------------------------------------

let hasWarnedMissingKey = false;

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const cleanText = (text) =>
  String(text || "")
    .replace(/^["'\s]+|["'\s]+$/g, "")
    .replace(/^Interviewer:\s*/i, "")
    .replace(/^\d+[\).\s-]+/, "")
    .trim();

const extractGeminiText = (responseJson) => {
  const candidate = responseJson?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const text = parts
    .map((part) => (typeof part.text === "string" ? part.text : ""))
    .join(" ")
    .trim();
  return cleanText(text);
};

const requestGemini = async (prompt, retries = MAX_RETRIES) => {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY");
  }

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
      const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.8,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 260
          }
        })
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Gemini error ${response.status}: ${body}`);
      }

      const data = await response.json();
      const text = extractGeminiText(data);
      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      logger.info("QuestionEngine", "gemini response received", {
        model: GEMINI_MODEL,
        attempt: attempt + 1
      });
      return text;
    } catch (error) {
      lastError = error;
      logger.warn("QuestionEngine", "gemini request failed", {
        attempt: attempt + 1,
        message: error?.message || "Unknown error"
      });

      if (attempt < retries) {
        await delay(RETRY_DELAY_MS * (attempt + 1));
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error("Gemini request failed.");
};

// Large-output variant for calls that return JSON arrays.
const requestGeminiLarge = async (prompt, retries = MAX_RETRIES) => {
  if (!GEMINI_API_KEY) {
    throw new Error("Missing VITE_GEMINI_API_KEY");
  }

  let lastError;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: prompt }]
            }
          ],
          generationConfig: {
            temperature: 0.7,
            topP: 0.92,
            topK: 40,
            maxOutputTokens: 4096
          }
        })
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Gemini error ${response.status}: ${body}`);
      }

      const data = await response.json();
      const text = extractGeminiText(data);
      if (!text) {
        throw new Error("Gemini returned an empty response.");
      }

      logger.info("QuestionEngine", "gemini large response received", {
        model: GEMINI_MODEL,
        attempt: attempt + 1
      });
      return text;
    } catch (error) {
      lastError = error;
      logger.warn("QuestionEngine", "gemini large request failed", {
        attempt: attempt + 1,
        message: error?.message || "Unknown error"
      });

      if (attempt < retries) {
        await delay(RETRY_DELAY_MS * (attempt + 1));
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError || new Error("Gemini large request failed.");
};

const safeGenerate = async ({ prompt, fallbackText, context }) => {
  if (!GEMINI_API_KEY) {
    if (!hasWarnedMissingKey) {
      logger.warn("QuestionEngine", "gemini key missing; fallback mode enabled", {
        context
      });
      hasWarnedMissingKey = true;
    } else {
      logger.debug("QuestionEngine", "fallback mode in use", { context });
    }
    return { text: fallbackText, source: "fallback" };
  }

  try {
    const responseText = await requestGemini(prompt);
    return { text: cleanText(responseText) || fallbackText, source: "gemini" };
  } catch (error) {
    logger.error("QuestionEngine", "gemini failed, using local fallback", {
      context,
      message: error?.message || "Unknown error"
    });
    return { text: fallbackText, source: "fallback" };
  }
};

const safeGenerateLarge = async ({ prompt, fallbackText, context }) => {
  if (!GEMINI_API_KEY) {
    logger.debug("QuestionEngine", "fallback mode (no key)", { context });
    return { text: fallbackText, source: "fallback" };
  }

  try {
    const responseText = await requestGeminiLarge(prompt);
    return { text: cleanText(responseText) || fallbackText, source: "gemini" };
  } catch (error) {
    logger.error("QuestionEngine", "gemini large failed, using local fallback", {
      context,
      message: error?.message || "Unknown error"
    });
    return { text: fallbackText, source: "fallback" };
  }
};

const setupText = ({ role, skills, experience, skillsList = [], clusters = [] } = {}) => {
  const resolvedRole = role || "Not selected";
  const resolvedSkills = skills || "Not specified";
  const resolvedExperience = experience || "Not specified";
  const resolvedSkillsList = skillsList.length
    ? skillsList.join(", ")
    : resolvedSkills;
  const clusterSummary = clusters.length
    ? clusters.map((c) => `${c.cluster}: ${c.skills.join(", ")}`).join(" | ")
    : "Not grouped";

  return `Role: ${resolvedRole}
Experience: ${resolvedExperience}
Candidate Skills: ${resolvedSkillsList}
Skill Clusters: ${clusterSummary}`;
};

const historyText = (history = []) => {
  if (!history.length) return "No previous turns yet.";
  return history
    .slice(-3)
    .map(
      (turn, idx) =>
        `Candidate answer ${idx + 1}: ${String(turn.answer || "").substring(0, 120)}`
    )
    .filter((line) => !line.includes("undefined") && line.length > 20)
    .join("\n");
};

const previousQuestionsText = (questions = []) => {
  if (!questions.length) {
    return "None";
  }

  return questions
    .map((question, idx) => `${idx + 1}. ${question}`)
    .join("\n");
};

const parseRoleResponse = (text) => {
  const rows = String(text || "")
    .split("\n")
    .map((line) => cleanText(line.replace(/^[-*]\s*/, "")))
    .filter(Boolean)
    .map((line) => line.replace(/^\d+[\).\s-]*/, "").trim());

  return Array.from(new Set(rows)).slice(0, 5);
};

const DOMAIN_LABELS = {
  it: "IT/Technology",
  creative: "Creative/Content",
  communication: "Communication",
  business: "Business/Sales",
  non_it: "Non-IT/General",
  general: "General Professional"
};

export const inferDomainType = (skills = []) => {
  const normalizedSkills = Array.isArray(skills)
    ? skills
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  const joined = normalizedSkills.join(" ").toLowerCase();

  const IT_KEYWORDS_EXPANDED = ["react", "node", "javascript", "typescript", "python", "java",
    "mongo", "sql", "api", "devops", "cloud", "machine learning", "ai", "docker",
    "kubernetes", "backend", "frontend", "html", "css", "database", "coding"];
  const CREATIVE_KEYWORDS = ["writing", "content", "blogging", "copywriting", "editing",
    "journalism", "reading", "proofreading", "seo"];
  const COMMUNICATION_KEYWORDS = ["speaking", "presentation", "communication", "negotiation",
    "listening", "interpersonal", "public speaking"];
  const BUSINESS_KEYWORDS = ["sales", "marketing", "crm", "business development",
    "leadership", "management", "account", "strategy"];

  if (IT_KEYWORDS_EXPANDED.some((kw) => joined.includes(kw))) return "it";
  if (CREATIVE_KEYWORDS.some((kw) => joined.includes(kw))) return "creative";
  if (COMMUNICATION_KEYWORDS.some((kw) => joined.includes(kw))) return "communication";
  if (BUSINESS_KEYWORDS.some((kw) => joined.includes(kw))) return "business";
  return "non_it";
};

// ============= SKILL-BASED QUESTION GENERATION WRAPPER =============
// Bridges to Advanced JD Engine for skill-driven interviews

export const generateSkillBasedQuestion = async ({
  skillsList = [],
  jobTitle = "Professional",
  industryType = "general",
  questionType = "skill",
  previousQuestions = [],
  jdConfig = {}
} = {}) => {
  // Import here to avoid circular dependency
  const { generateSkillQuestions } = await import("./advancedJdEngine");

  // Normalize skills if they're strings
  const normalizedSkills = Array.isArray(skillsList)
    ? skillsList.map((s) => ({
        skill: String(s || ""),
        skillLower: String(s || "").toLowerCase().trim(),
        category: "other"
      }))
    : [];

  try {
    const questionData = await generateSkillQuestions({
      normalizedSkills,
      jobTitle,
      industry: jdConfig.industry || "General",
      questionType,
      previousQuestions,
      industryType
    });

    return {
      question: questionData.question,
      source: questionData.source,
      category: questionData.category,
      isSkillBased: true
    };
  } catch (error) {
    logger.warn("QuestionEngine", "skill-based generation failed, falling back", {
      error: error?.message
    });

    // Fallback to skill-driven question using pickFallbackQuestion
    const fbResult = pickFallbackQuestion({
      skillsList,
      questionType,
      questionCount: 0,
      previousQuestions
    });
    return {
      question:      fbResult?.isMcqFallback ? fbResult.question : String(fbResult || ""),
      parsedOptions: fbResult?.isMcqFallback ? fbResult.options  : null,
      source:        "fallback",
      category:      questionType,
      isSkillBased:  false
    };
  }
};

export const generateSkillBasedFollowUp = async ({
  skillsList = [],
  lastQuestion = "",
  candidateAnswer = "",
  jobTitle = "Professional",
  industryType = "general"
} = {}) => {
  const { generateFollowUp } = await import("./advancedJdEngine");

  const normalizedSkills = Array.isArray(skillsList)
    ? skillsList.map((s) => ({
        skill: String(s || ""),
        skillLower: String(s || "").toLowerCase().trim(),
        category: "other"
      }))
    : [];

  try {
    const followUpData = await generateFollowUp({
      normalizedSkills,
      lastQuestion,
      candidateAnswer,
      jobTitle,
      industryType
    });

    return {
      question: followUpData.question,
      source: followUpData.source,
      isSkillBased: true
    };
  } catch (error) {
    logger.warn("QuestionEngine", "skill-based follow-up failed, falling back", {
      error: error?.message
    });

    // Fallback
    return {
      question: "Can you provide more details about that?",
      source: "fallback",
      isSkillBased: false
    };
  }
};

const pickFallbackQuestion = ({
  skillsList = [],
  questionType = "skill",
  questionCount = 0,
  previousQuestions = []
}) => {
  const skills = Array.isArray(skillsList)
    ? skillsList.map((s) => String(s || "").trim()).filter(Boolean)
    : [];

  if (!skills.length) {
    return "Describe a situation where you had to learn something new quickly under pressure. What was your approach?";
  }

  const pool = [];
  for (const skill of skills) {
    pool.push(
      `What is one specific feature or concept in ${skill} that you find most useful, and why?`,
      `Describe a real problem you solved using ${skill}. What was the specific challenge?`,
      `What is the most common mistake beginners make when learning ${skill}?`,
      `How would you explain ${skill} to someone who has never used it before?`,
      `What resources did you use to learn ${skill} and how long did it take?`
    );
  }

  if (questionType === "mcq") {
    const skill = skills[questionCount % Math.max(skills.length, 1)] || skills[0] || "this skill";
    // Return a structured object — callers must unwrap it
    return {
      isMcqFallback: true,
      question: `Which statement best describes your current working level with ${skill}?`,
      options: [
        `I am still learning the fundamentals of ${skill}`,
        `I can complete routine ${skill} tasks with some guidance`,
        `I can independently build real solutions using ${skill}`,
        `I can architect systems and mentor others in ${skill}`
      ]
    };
  }

  const askedSet = new Set(
    previousQuestions.map((q) => String(q || "").toLowerCase().trim().substring(0, 80))
  );
  const fresh = pool.filter(
    (q) => !askedSet.has(q.toLowerCase().trim().substring(0, 80))
  );

  if (fresh.length > 0) {
    return fresh[questionCount % fresh.length];
  }

  const generic = [
    "What has been your biggest technical challenge in your career so far, and how did you overcome it?",
    "Describe a project you are most proud of and your specific contribution to it.",
    "How do you stay up to date with new developments in your field?",
    "What is the most important thing you have learned from a past mistake at work?",
    "How do you approach breaking down a complex problem into smaller, manageable pieces?"
  ];
  return generic[questionCount % generic.length];
};

export const suggestJobRoles = async ({ skills = [] } = {}) => {
  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s || "").trim()).filter(Boolean)
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (!normalizedSkills.length) {
    return ["Professional Specialist", "Industry Consultant"];
  }

  const prompt = `You are a professional recruiter. A candidate has listed exactly these skills.
Your ONLY job is to suggest 5 realistic job titles that DIRECTLY require these skills.

Candidate skills: ${normalizedSkills.join(", ")}

STRICT RULES - READ BEFORE RESPONDING:
1. Every title must DIRECTLY require at least one of the listed skills above
2. Do NOT suggest any role that requires a skill NOT in the list
3. Do NOT infer from the combination - only use what is explicitly listed
4. Do NOT suggest generic titles like "Manager", "Consultant", "Specialist" unless management or consulting is a listed skill
5. Use REAL job titles that appear in actual job postings on LinkedIn, Indeed, etc.
6. Mix: include at least 1 entry-level title and 1 senior title
7. Return ONLY the 5 job titles, one per line, no numbering, no bullets, no explanations

BAD examples (what NOT to do):
- Skills: html, css -> DO NOT return "Senior Software Engineer" (needs skills not listed)
- Skills: writing -> DO NOT return "Marketing Manager" (management not listed)
- Skills: python -> DO NOT return "AI Research Scientist" (research not listed)

GOOD examples (what TO do):
- Skills: html, css -> Web Developer, Frontend Developer, UI Developer, Junior Web Developer, HTML/CSS Developer
- Skills: writing, seo -> Content Writer, SEO Writer, Copywriter, Content Strategist, Blog Writer
- Skills: python -> Python Developer, Backend Developer, Python Automation Engineer, Junior Python Developer, Data Script Developer

Now generate 5 job titles for: ${normalizedSkills.join(", ")}
Titles (one per line):`;

  const fallbackRoles = [];
  for (const skill of normalizedSkills) {
    const key = skill.toLowerCase().trim();
    const matches = ROLE_LOOKUP[key] || [];
    fallbackRoles.push(...matches);
    if (fallbackRoles.length >= 5) {
      break;
    }
  }

  const uniqueFallback = [...new Set(fallbackRoles)].slice(0, 5);
  const finalFallback = uniqueFallback.length
    ? uniqueFallback
    : normalizedSkills.slice(0, 3).map((s) => {
        const skillTitle = s.charAt(0).toUpperCase() + s.slice(1);
        return `${skillTitle} Specialist`;
      });

  const result = await safeGenerate({
    prompt,
    fallbackText: finalFallback.join("\n"),
    context: "suggestJobRoles"
  });

  const parsed = result.text
    .split("\n")
    .map((line) => String(line || "").replace(/^[-*\d+.)\s]+/, "").trim())
    .filter((line) => line.length > 2);

  const deduped = [...new Set(parsed)].slice(0, 5);
  return deduped.length ? deduped : finalFallback;
};

export const generateNextQuestion = async ({
  setup,
  history = [],
  lastAnswer = "",
  questionCount = 0,
  previousQuestions = [],
  questionType = "technical",
  domainType = "it",
  randomSeed = 0,
  persona = "hr",
  answerScore = null, // 0-10 score of the last answer
  candidateWeaknesses = [], // accumulated weak topics
  candidateStrengths = [] // accumulated strong topics
} = {}) => {
  const targetSkill = setup?.skillsList?.length
    ? setup.skillsList[questionCount % setup.skillsList.length]
    : null;
  const jdContext = setup?.jdText
    ? `Job Description Context:\n${setup.jdText}`
    : setup?.jd?.purpose
      ? `Job Description Context:\n${setup.jd.purpose}\n\nKey Responsibilities:\n${(setup.jd.responsibilities || []).slice(0, 3).join("\n")}`
      : "";

  const personaStyle = INTERVIEWER_PERSONAS[persona]?.style || INTERVIEWER_PERSONAS.hr.style;

  // Determine adaptive direction based on last answer score
  const adaptiveInstruction =
    answerScore !== null
      ? answerScore >= 8
        ? `The candidate just answered excellently (score ${answerScore}/10). Increase difficulty. Ask a harder, deeper question on the same skill or a closely related concept. Challenge their understanding further.`
        : answerScore >= 5
          ? `The candidate gave a partial answer (score ${answerScore}/10). Probe deeper into the same topic with a follow-up that asks for a specific example, edge case, or implementation detail they missed.`
          : `The candidate struggled (score ${answerScore}/10). Ask a clarifying or simpler question on the same topic to help them demonstrate what they do know. Do not jump to a new topic yet.`
      : "Start with an experience-based warm-up question.";

  const weaknessContext =
    candidateWeaknesses.length > 0
      ? `\nCandidate has shown weakness in: ${candidateWeaknesses.slice(-3).join(", ")}. Consider probing these areas.`
      : "";

  const strengthContext =
    candidateStrengths.length > 0
      ? `\nCandidate has shown strength in: ${candidateStrengths.slice(-3).join(", ")}. Move to harder concepts in these areas.`
      : "";

  const prompt = `${personaStyle}

You are conducting a REAL adaptive interview. You must react to the candidate's performance.

ADAPTIVE INSTRUCTION: ${adaptiveInstruction}${weaknessContext}${strengthContext}

SKILL LOCK — ABSOLUTE RULE:
You may ONLY ask about these skills: ${(setup?.skillsList || []).join(", ") || "the listed skills"}
Do NOT ask about any topic, tool, or technology not in this exact list.
Do NOT infer skills from the job title.

Generate exactly ONE ${questionType} interview question.
${targetSkill ? `This question MUST specifically test: "${targetSkill}"` : `Choose one skill from: ${(setup?.skillsList || []).join(", ")}`}

Interview context:
Role: ${setup?.role || "Not specified"}
Experience: ${setup?.experience || "Not specified"}
Allowed skills only: ${(setup?.skillsList || []).join(", ") || "Not specified"}
${jdContext ? `\nJob Context:\n${jdContext}` : ""}

Panel Interview Rules:
- Ask "why did you choose X over Y?" style questions, not just "what is X?"
- If probing a weakness, ask for a specific real-world example, not theory
- If building on a strength, challenge with an edge case or optimization scenario
- 1-2 sentences only — conversational and direct
- NEVER repeat a previously asked question

Previously asked questions — DO NOT REPEAT:
${previousQuestionsText(previousQuestions)}

Candidate's last answer:
${String(lastAnswer || "No answer yet").substring(0, 200)}

Return ONLY the question text. Nothing else.`;

  const fallbackResult = pickFallbackQuestion({
    skillsList: setup?.skillsList || [],
    questionType,
    previousQuestions,
    questionCount
  });

  // Unwrap structured MCQ fallback object
  const fallbackText = fallbackResult?.isMcqFallback
    ? fallbackResult.question
    : String(fallbackResult || "");
  const fallbackOptions = fallbackResult?.isMcqFallback
    ? fallbackResult.options
    : null;

  const result = await safeGenerate({
    prompt,
    fallbackText,
    context: "generateNextQuestion"
  });

  const rawQuestion = cleanText(result.text) || fallbackText;

  const optionPattern = /\n[A-Da-d][).]\s+/;
  if (questionType === "mcq" && optionPattern.test(rawQuestion)) {
    const lines = rawQuestion.split("\n").map((line) => line.trim()).filter(Boolean);
    const optRegex = /^[A-Da-d][).]\s+(.+)$/;
    const stemLines = [];
    const parsedOptions = [];

    for (const line of lines) {
      const match = line.match(optRegex);
      if (match) {
        parsedOptions.push(match[1].trim());
      } else if (parsedOptions.length === 0) {
        stemLines.push(line);
      }
    }

    if (parsedOptions.length >= 2) {
      return {
        question: stemLines.join(" ").trim() || rawQuestion,
        source: result.source,
        parsedOptions: parsedOptions.slice(0, 4)
      };
    }
  }

  return {
    question: rawQuestion,
    source: result.source,
    parsedOptions: fallbackOptions   // carries structured options when Gemini failed for MCQ
  };
};

export const generateFollowUp = async ({
  setup,
  lastQuestion = "",
  lastAnswer = "",
  questionCount = 0,
  previousQuestions = [],
  domainType = "it"
} = {}) => {
  const prompt = `You are a friendly, professional interviewer.

STRICT RULE:
The follow-up question must ONLY be about one of these skills: ${(setup?.skillsList || []).join(", ") || setup?.skills || "the listed skills"}.
Do NOT introduce new topics not in this list.

Generate exactly ONE follow-up question that builds on the candidate's previous answer.

Rules:
- Build naturally on what they just said
- Stay within the candidate's listed skills
- Keep it conversational and warm
- 1-2 sentences only
- Do NOT repeat previous questions

Candidate skills (stay within these): ${(setup?.skillsList || []).join(", ") || setup?.skills || "Not specified"}
Role: ${setup?.role || "Not specified"}
Domain: ${DOMAIN_LABELS[domainType] || DOMAIN_LABELS.general}

Previous question: ${lastQuestion || "None"}
Candidate's answer: ${String(lastAnswer || "None").substring(0, 200)}

Previously asked (avoid): ${previousQuestionsText(previousQuestions)}
Question number: ${questionCount + 1}

Return ONLY the follow-up question. Nothing else.`;

  const fallbackText = pickFallbackQuestion({
    skillsList: setup?.skillsList || [],
    questionType: "followup",
    previousQuestions,
    questionCount
  });

  const result = await safeGenerate({
    prompt,
    fallbackText,
    context: "generateFollowUp"
  });

  return {
    question: cleanText(result.text) || fallbackText,
    source: result.source
  };
};

// ============================================================================
// CODING INTERVIEW — ADAPTIVE FOLLOW-UP (approach, optimize, edge cases)
// ============================================================================

export const generateCodingFollowUp = async ({
  setup,
  codingQuestion = "",
  candidateCode = "",
  codeOutput = "",
  previousCodingProbes = [],
  followUpStage = "approach", // "approach" | "complexity" | "optimize" | "edge" | "variation"
  persona = "technical"
} = {}) => {
  const skillsList = Array.isArray(setup?.skillsList)
    ? setup.skillsList.join(", ")
    : String(setup?.skills || "");

  const personaStyle =
    INTERVIEWER_PERSONAS[persona]?.style || INTERVIEWER_PERSONAS.technical.style;

  const stageInstructions = {
    approach: `The candidate has just seen the problem. Ask them to explain their APPROACH before writing any code.
Ask: What data structure would you use? What is your high-level algorithm? What is the time complexity you are aiming for?
Do NOT ask them to write code yet.`,

    complexity: `The candidate has explained their approach. Now probe the complexity.
Ask about time complexity, space complexity, or whether they have considered edge cases.
Examples: "What is the time complexity of your approach?", "How would this perform on very large input?", "What edge cases should we handle?"`,

    optimize: `The candidate has written or explained their solution. Challenge them to optimize it.
Examples: "Can you reduce the space complexity?", "Is there a way to do this in O(n) instead of O(n²)?",
"What if memory is constrained?", "Can you avoid the nested loop?"
Do NOT give the optimized solution — ask them to think.`,

    edge: `Push the candidate to think about edge cases and failure scenarios.
Examples: "What happens if the input array is empty?", "What if there are duplicate values?",
"How would you handle null inputs?", "What if the input size is 10 million records?"`,

    variation: `Modify the problem slightly to test adaptability.
Add a constraint: "Now solve it with O(1) extra space", "What if the data is streaming in real-time?",
"What if you can't sort the array first?", "How would this change if we need the solution in under 1ms?"
State the variation clearly then ask for their updated approach.`
  };

  const previousProbesText = previousCodingProbes.length
    ? `Already probed: ${previousCodingProbes.join(" | ")}`
    : "No previous probes yet.";

  const codeSection = candidateCode
    ? `Candidate's Code:
\`\`\`\n${candidateCode.substring(0, 600)}\n\`\`\`\nCode Output: ${codeOutput || "Not run yet"}`
    : "Candidate has not written code yet.";

  const prompt = `${personaStyle}

You are conducting a real coding interview. Your goal is depth, not breadth.

CODING PROBLEM:
${codingQuestion}

${codeSection}

CURRENT STAGE: ${followUpStage.toUpperCase()}
${stageInstructions[followUpStage] || stageInstructions.approach}

${previousProbesText}

RULES:
- Ask exactly ONE question
- Do NOT give the answer or solution — guide with questions only
- Be direct and slightly challenging, like a real technical interviewer
- Stay focused on: ${skillsList}
- 1-3 sentences maximum

Return ONLY the follow-up question. Nothing else.`;

  const fallbacks = {
    approach: "Before we write any code — can you walk me through your high-level approach and the data structure you would use?",
    complexity: "What is the time and space complexity of your current approach?",
    optimize: "This works, but can you think of a way to reduce the space complexity or avoid the nested iteration?",
    edge: "What happens if the input is empty, or contains only one element, or has duplicates?",
    variation: "Now let's add a constraint — what if you can only use O(1) extra space? How does your approach change?"
  };

  const result = await safeGenerate({
    prompt,
    fallbackText: fallbacks[followUpStage] || fallbacks.approach,
    context: "generateCodingFollowUp"
  });

  return {
    question: cleanText(result.text) || fallbacks[followUpStage],
    stage: followUpStage,
    source: result.source
  };
};

// ============================================================================
// PANEL INTERVIEW — determines which persona should ask next question
// ============================================================================

export const getPanelTurn = ({
  questionCount = 0,
  questionType = "technical",
  domainType = "it",
  lastPersona = null
} = {}) => {
  // Coding and technical questions always go to Technical Lead
  if (questionType === "coding" || questionType === "technical") {
    return "technical";
  }

  // Behavioral, cultural, motivational questions go to HR Manager
  if (questionType === "behavioral" || questionType === "skill" || questionType === "logical") {
    return "hr";
  }

  // MCQ alternates based on domain
  if (questionType === "mcq") {
    return domainType === "it" ? "technical" : "hr";
  }

  // Default: alternate between hr and technical every 2 questions
  // HR: questions 1-2, 5-6, 9-10 (intro + behavioral rounds)
  // Technical: questions 3-4, 7-8, 11-12
  const cycle = Math.floor(questionCount / 2) % 2;
  return cycle === 0 ? "hr" : "technical";
};

export const generatePoliteAcknowledgement = async ({
  answer = "",
  question = "",
  setup
} = {}) => {
  const trimmedAnswer = cleanText(answer);
  if (!trimmedAnswer) {
    return POLITE_ACKS[Math.floor(Math.random() * POLITE_ACKS.length)];
  }

  const prompt = `You are a friendly, professional interview. Generate one short, encouraging acknowledgement response.
Keep it natural, human-like, and brief (10-20 words max).
Do NOT ask a new question in this response - just acknowledge what was said.
Be warm and conversational.

Candidate setup:
${setupText(setup)}

Question asked:
${question}

Candidate's answer:
${trimmedAnswer}`;

  const fallbackText = POLITE_ACKS[Math.floor(Math.random() * POLITE_ACKS.length)];
  const result = await safeGenerate({
    prompt,
    fallbackText,
    context: "generatePoliteAcknowledgement"
  });

  return cleanText(result.text) || fallbackText;
};

// ============================================================================
// UPFRONT QUESTION BANK — generates all questions before interview starts
// ============================================================================

export const generateInterviewQuestions = async ({
  jobRole = "Professional",
  skills = [],
  experience = "0",
  durationMinutes = 30,
  domainType = "general",
  jdText = "",
  recruiterQuestions = [],
  persona = "hr"
} = {}) => {
  const skillsList = Array.isArray(skills) ? skills.join(", ") : String(skills || "");
  const skillWords = Array.isArray(skills)
    ? skills.map((s) => String(s || "").toLowerCase().trim()).filter(Boolean)
    : [];

  const LANGUAGE_MAP = [
    { key: "python", label: "Python" },
    { key: "java", label: "Java" },
    { key: "javascript", label: "JavaScript" },
    { key: "c++", label: "C++" },
    { key: "c#", label: "C#" },
    { key: "typescript", label: "TypeScript" },
    { key: "go", label: "Go" },
    { key: "ruby", label: "Ruby" },
    { key: "php", label: "PHP" },
    { key: "rust", label: "Rust" },
    { key: "swift", label: "Swift" },
    { key: "kotlin", label: "Kotlin" },
    { key: "perl", label: "Perl" }
  ];

  const roleWords = jobRole ? jobRole.toLowerCase().split(/[^a-zA-Z0-9#+]+/) : [];
  let detectedLang = null;
  for (const lang of LANGUAGE_MAP) {
    if (skillWords.includes(lang.key) || roleWords.includes(lang.key)) {
      detectedLang = lang.label;
      break;
    }
  }
  const isCodingRole = Boolean(detectedLang);

  const questionCount =
    durationMinutes <= 15 ? 8 :
    durationMinutes <= 30 ? 14 :
    durationMinutes <= 45 ? 20 : 28;

  const hasJD = jdText && jdText.trim().length > 30;

  const codingRule = isCodingRole
    ? `- Include 2-3 coding questions. ALL coding questions MUST be written in ${detectedLang} only.`
    : "- Do NOT include any coding questions. This is a non-coding role.";

  const qTypes = isCodingRole
    ? "technical, behavioral, coding, mcq"
    : (domainType === "creative" || domainType === "communication")
      ? "skill, behavioral, logical, mcq"
      : "technical, behavioral, logical, mcq";

  // Calculate exact counts for 20/40/40 distribution
  const greetingCount   = Math.max(1, Math.round(questionCount * 0.20));
  const coreCount       = Math.max(2, Math.round(questionCount * 0.40));
  const practicalCount  = questionCount - greetingCount - coreCount;

  const greetingTypes   = "behavioral / self-intro / experience-based";
  const coreTypes       = isCodingRole
    ? "technical concept questions and MCQ"
    : domainType === "creative" || domainType === "communication"
      ? "skill demonstration and logical reasoning"
      : "technical and MCQ";
  const practicalTypes  = isCodingRole
    ? `coding problems in ${detectedLang}`
    : "real-world scenario / practical skill application";

  const personaStyle = INTERVIEWER_PERSONAS[persona]?.style
    || INTERVIEWER_PERSONAS.hr.style;

  const prompt = `${personaStyle}

Generate a JSON array of EXACTLY ${questionCount} interview questions.

CANDIDATE PROFILE:
Role: ${jobRole}
Skills: ${skillsList}
Experience: ${experience} years
Domain: ${domainType}

${hasJD ? `JOB DESCRIPTION:\n${jdText.substring(0, 600)}\n` : ""}

MANDATORY DISTRIBUTION — YOU MUST FOLLOW THIS EXACTLY:
- Questions 1 to ${greetingCount}: GREETING / INTRO TYPE
  → Warm, experience-based, easy questions
  → Types: ${greetingTypes}
  → Example: "How long have you been working with ${skillWords[0] || skillsList.split(",")[0].trim()} and what type of projects have you worked on?"

- Questions ${greetingCount + 1} to ${greetingCount + coreCount}: CORE SKILL QUESTIONS
  → Specific technical knowledge questions
  → Types: ${coreTypes}
  → Example for python+html+css: "What is the difference between a list and a tuple in Python?" / "Explain the CSS box model."

- Questions ${greetingCount + coreCount + 1} to ${questionCount}: PRACTICAL / TECHNICAL-DEPTH
  → Deep application, real-world usage, or coding
  → Types: ${practicalTypes}
  ${codingRule}

STRICT RULES - EVERY RULE APPLIES TO EVERY QUESTION:
1. ONLY ask about these skills: ${skillsList}
2. Do NOT ask about any topic NOT in the skills list above
3. Do NOT infer skills from the job title "${jobRole}"
4. Spread questions evenly across ALL listed skills — do not repeat the same skill 3+ times in a row
5. Start easy, get progressively harder
6. MCQ must have exactly 4 options as a JSON array — never embed options in question text
7. Every question must be SPECIFIC and TECHNICAL — not vague or generic
8. NEVER generate questions like "Tell me about your experience with X" more than once

EXAMPLE OF REQUIRED OUTPUT FORMAT:
Skills example: python, html, css

Good questions (what to generate):
- "What is the difference between a list and a tuple in Python?"
- "What does the CSS box model consist of?"
- "What is the difference between id and class selectors in CSS?"
- "What is the purpose of the <meta> tag in HTML?"
- "How does Python handle memory management with garbage collection?"

Bad questions (do NOT generate like these):
- "Tell me about a project where you used Python" (too vague)
- "How have you used your skills professionally?" (too generic)
- "Walk me through your experience" (not technical)

For YOUR candidate with skills: ${skillsList}
Generate ${questionCount} specific, technical questions in this exact JSON format:

[
  {
    "questionNumber": 1,
    "question": "Specific technical question about one of: ${skillsList}",
    "type": "technical|behavioral|skill|logical|mcq|coding",
    "skillsRelated": ["skill_name_exactly_as_listed"],
    "difficulty": "easy|medium|hard",
    "options": null,
    "estimatedDurationSeconds": 90
  }
]

For MCQ questions, options MUST be a filled array like:
"options": ["Correct answer text", "Wrong answer 1", "Wrong answer 2", "Wrong answer 3"]

For all other types, options MUST be null.

Return ONLY the JSON array. No explanation, no markdown, no backticks.`;

  const buildFallbackQuestions = () => {
    const SKILL_QUESTION_BANK = {
      python: [
        { q: "What is the difference between a list and a tuple in Python?", t: "technical" },
        { q: "What is PIP in Python and how do you use it?", t: "technical" },
        { q: "Explain the difference between __init__ and __new__ in Python.", t: "technical" },
        { q: "What is a Python decorator and when would you use one?", t: "technical" },
        { q: "How does Python handle memory management and garbage collection?", t: "technical" },
        { q: "What is the difference between deepcopy and copy in Python?", t: "technical" },
        { q: "Explain list comprehension in Python with an example.", t: "technical" },
        {
          q: "Which of the following is used to define a function in Python?",
          t: "mcq",
          opts: ["def", "function", "func", "define"]
        },
        {
          q: "What does len([1,2,3]) return in Python?",
          t: "mcq",
          opts: ["3", "2", "1", "Error"]
        }
      ],
      html: [
        { q: "What is the difference between <div> and <span> in HTML?", t: "technical" },
        { q: "What is the purpose of the <meta> tag in HTML?", t: "technical" },
        { q: "What is the difference between block-level and inline elements in HTML?", t: "technical" },
        { q: "What does the alt attribute on an <img> tag do?", t: "technical" },
        { q: "What is the difference between <section> and <div> in HTML5?", t: "technical" },
        { q: "What is semantic HTML and why is it important?", t: "technical" },
        { q: "How does the HTML <form> element work? What attributes are required?", t: "technical" },
        {
          q: "Which HTML tag is used to define an internal style sheet?",
          t: "mcq",
          opts: ["<style>", "<css>", "<script>", "<link>"]
        }
      ],
      css: [
        { q: "What is the difference between class and id selectors in CSS?", t: "technical" },
        { q: "Explain the CSS box model and its components.", t: "technical" },
        { q: "What is the difference between position: relative and position: absolute in CSS?", t: "technical" },
        { q: "What does z-index do in CSS and when would you use it?", t: "technical" },
        { q: "What is flexbox in CSS? Give an example use case.", t: "technical" },
        { q: "What is the difference between em and rem units in CSS?", t: "technical" },
        { q: "How does CSS specificity work when multiple rules apply to the same element?", t: "technical" },
        {
          q: "Which CSS property is used to change the text color of an element?",
          t: "mcq",
          opts: ["color", "text-color", "font-color", "foreground-color"]
        }
      ],
      javascript: [
        { q: "What is the difference between var, let, and const in JavaScript?", t: "technical" },
        { q: "What is a closure in JavaScript and when is it useful?", t: "technical" },
        { q: "Explain the difference between == and === in JavaScript.", t: "technical" },
        { q: "What is the event loop in JavaScript?", t: "technical" },
        { q: "What is the difference between null and undefined in JavaScript?", t: "technical" },
        { q: "What are Promises in JavaScript and how do they work?", t: "technical" },
        { q: "What is the difference between call(), apply(), and bind() in JavaScript?", t: "technical" },
        {
          q: "What does typeof null return in JavaScript?",
          t: "mcq",
          opts: ["object", "null", "undefined", "string"]
        }
      ],
      react: [
        { q: "What is the difference between state and props in React?", t: "technical" },
        { q: "What is the purpose of useEffect in React?", t: "technical" },
        { q: "What is the Virtual DOM and how does React use it?", t: "technical" },
        { q: "What is the difference between a controlled and uncontrolled component in React?", t: "technical" },
        { q: "How does React handle re-rendering and what triggers it?", t: "technical" },
        {
          q: "Which hook is used to manage state in a functional React component?",
          t: "mcq",
          opts: ["useState", "useEffect", "useRef", "useContext"]
        }
      ],
      java: [
        { q: "What is the difference between an interface and an abstract class in Java?", t: "technical" },
        { q: "Explain the concept of polymorphism in Java with an example.", t: "technical" },
        { q: "What is the difference between HashMap and Hashtable in Java?", t: "technical" },
        { q: "What is garbage collection in Java and how does it work?", t: "technical" },
        { q: "What is the difference between checked and unchecked exceptions in Java?", t: "technical" },
        {
          q: "Which keyword is used to prevent a method from being overridden in Java?",
          t: "mcq",
          opts: ["final", "static", "private", "sealed"]
        }
      ],
      sql: [
        { q: "What is the difference between INNER JOIN and LEFT JOIN in SQL?", t: "technical" },
        { q: "What is a primary key and a foreign key in SQL?", t: "technical" },
        { q: "What is the difference between WHERE and HAVING clauses in SQL?", t: "technical" },
        { q: "What is normalization in databases and what are the normal forms?", t: "technical" },
        {
          q: "Which SQL command is used to retrieve data from a table?",
          t: "mcq",
          opts: ["SELECT", "GET", "FETCH", "READ"]
        }
      ],
      typescript: [
        { q: "What is the difference between interface and type in TypeScript?", t: "technical" },
        { q: "What are generics in TypeScript and when would you use them?", t: "technical" },
        { q: "What is the purpose of the any type in TypeScript and when should you avoid it?", t: "technical" },
        { q: "What are union types in TypeScript? Give an example.", t: "technical" }
      ],
      mongodb: [
        { q: "What is the difference between SQL and NoSQL databases?", t: "technical" },
        { q: "What is a MongoDB document and how is it structured?", t: "technical" },
        { q: "What is an index in MongoDB and why is it important?", t: "technical" }
      ],
      node: [
        { q: "What is the event-driven architecture of Node.js?", t: "technical" },
        { q: "What is the difference between require and import in Node.js?", t: "technical" },
        { q: "What is middleware in Express.js?", t: "technical" }
      ],
      writing: [
        { q: "How do you approach writing content for different target audiences?", t: "skill" },
        { q: "What is the difference between copywriting and content writing?", t: "skill" },
        { q: "How do you handle writer's block and maintain consistency in writing quality?", t: "skill" }
      ],
      seo: [
        { q: "What is the difference between on-page and off-page SEO?", t: "technical" },
        { q: "What are meta tags and how do they impact SEO?", t: "technical" },
        { q: "How do you perform keyword research?", t: "skill" }
      ],
      sales: [
        { q: "Walk me through your approach to handling a customer objection.", t: "skill" },
        { q: "How do you qualify a sales lead?", t: "skill" },
        { q: "Describe a time you exceeded a sales target. What was your strategy?", t: "behavioral" }
      ],
      marketing: [
        { q: "What is the difference between inbound and outbound marketing?", t: "technical" },
        { q: "How do you measure the ROI of a marketing campaign?", t: "skill" },
        { q: "What is a marketing funnel and what are its stages?", t: "technical" }
      ]
    };

    const generated = [];
    let qNum = 1;
    const primarySkill = skillWords[0] || "your field";

    generated.push({
      questionNumber: qNum++,
      question: `How long have you been working with ${primarySkill} and what kind of projects have you used it in?`,
      type: "behavioral",
      skillsRelated: [primarySkill],
      difficulty: "easy",
      options: null,
      estimatedDurationSeconds: 90
    });

    for (const skill of skillWords) {
      const bankQuestions = SKILL_QUESTION_BANK[skill] || [];
      for (const bq of bankQuestions) {
        if (generated.length >= questionCount) {
          break;
        }
        if (bq.t === "mcq") {
          generated.push({
            questionNumber: qNum++,
            question: bq.q,
            type: "mcq",
            skillsRelated: [skill],
            difficulty: "medium",
            options: bq.opts || [],
            estimatedDurationSeconds: 60
          });
        } else {
          generated.push({
            questionNumber: qNum++,
            question: bq.q,
            type: bq.t,
            skillsRelated: [skill],
            difficulty: "medium",
            options: null,
            estimatedDurationSeconds: 90
          });
        }
      }
      if (generated.length >= questionCount) {
        break;
      }
    }

    if (generated.length < questionCount) {
      for (const skill of skillWords) {
        if (generated.length >= questionCount) {
          break;
        }
        generated.push({
          questionNumber: qNum++,
          question: `Describe a real challenge you faced while working with ${skill} and how you resolved it.`,
          type: "behavioral",
          skillsRelated: [skill],
          difficulty: "medium",
          options: null,
          estimatedDurationSeconds: 90
        });
      }
    }

    const genericPads = [
      "What is the most important concept someone should master first in this skill area?",
      "Which real-world tradeoff do you evaluate most often when applying this skill?",
      "How do you validate that your solution actually solved the core problem?",
      "What debugging or review checklist do you follow before finalizing your work?"
    ];
    let padIdx = 0;
    while (generated.length < questionCount) {
      const skill = skillWords[generated.length % Math.max(1, skillWords.length)] || "your core skill";
      const promptText = genericPads[padIdx % genericPads.length];
      generated.push({
        questionNumber: qNum++,
        question: `${promptText} Please answer in the context of ${skill}.`,
        type: "technical",
        skillsRelated: [skill],
        difficulty: "medium",
        options: null,
        estimatedDurationSeconds: 90
      });
      padIdx += 1;
    }

    return JSON.stringify(generated.slice(0, questionCount));
  };

  const fallbackJson = buildFallbackQuestions();

  const result = await safeGenerateLarge({
    prompt,
    fallbackText: fallbackJson,
    context: "generateInterviewQuestions"
  });

  let questions = [];
  try {
    const cleaned = String(result.text || "")
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/\s*```$/i, "")
      .trim();
    const match = cleaned.match(/\[[\s\S]*\]/);
    questions = JSON.parse(match ? match[0] : cleaned);
  } catch (parseError) {
    logger.warn("geminiService", "generateInterviewQuestions parse failed, using rich fallback", {
      error: parseError?.message
    });
    try {
      questions = JSON.parse(fallbackJson);
    } catch {
      questions = [];
    }
  }

  questions = questions
    .filter((q) => q && String(q.question || "").trim().length > 10)
    .filter((q) =>
      !["introduce yourself", "tell me about yourself"]
        .some((phrase) => String(q.question || "").toLowerCase().includes(phrase))
    )
    .map((q) => {
      let options = null;
      const mapped = { ...q };

      if (mapped.type === "mcq") {
        if (Array.isArray(mapped.options) && mapped.options.length >= 2) {
          options = mapped.options.map(String).slice(0, 4);
        } else {
          options = [
            "Yes, always",
            "Sometimes, depends on context",
            "Rarely, only when necessary",
            "No, there are better alternatives"
          ];
        }
      }

      if (mapped.type === "coding" && detectedLang) {
        mapped.skillsRelated = [detectedLang];
      }

      return {
        questionNumber: Number(mapped.questionNumber || 1),
        question: String(mapped.question || "").trim(),
        type: String(mapped.type || "technical").toLowerCase(),
        skillsRelated: Array.isArray(mapped.skillsRelated) ? mapped.skillsRelated : [],
        difficulty: String(mapped.difficulty || "medium").toLowerCase(),
        options,
        estimatedDurationSeconds: Number(mapped.estimatedDurationSeconds || 90)
      };
    });

  const introQ = {
    questionNumber: 1,
    question: `Hello! Welcome to your AI mock interview for the ${jobRole} role. To get started, please briefly introduce yourself and tell me about your background with ${skillWords[0] || String(skillsList).split(",")[0].trim()}.`,
    type: "behavioral",
    skillsRelated: [],
    difficulty: "easy",
    options: null,
    estimatedDurationSeconds: 120,
    isIntro: true
  };
  questions.unshift(introQ);

  if (Array.isArray(recruiterQuestions) && recruiterQuestions.length > 0) {
    const rqs = recruiterQuestions.map((q, idx) => ({
      questionNumber: idx + 2,
      question: typeof q === "string" ? q : String(q.text || q),
      type: typeof q === "object" && q.type ? q.type : "custom",
      skillsRelated: [],
      difficulty: "medium",
      options: null,
      estimatedDurationSeconds: 90,
      isRecruiter: true
    }));
    questions = [questions[0], ...rqs, ...questions.slice(1)];
  }

  const mcqIdx = questions.findIndex(
    (q, i) => i > 0 && q.type === "mcq" && Array.isArray(q.options) && q.options.length >= 2
  );
  if (mcqIdx > 0 && questions.length > 3) {
    const [mcq] = questions.splice(mcqIdx, 1);
    questions.splice(3, 0, mcq);
  }

  questions = questions.map((q, i) => ({ ...q, questionNumber: i + 1 }));

  logger.info("geminiService", "question bank generated", {
    total: questions.length,
    isCodingRole,
    detectedLang,
    source: result.source
  });

  return questions;
};

// ============================================================================
// PER-ANSWER AI EVALUATION
// ============================================================================

export const evaluateAnswer = async ({
  question = "",
  answer = "",
  jobRole = "Professional",
  skills = [],
  questionType = "technical",
  persona = "hr"
} = {}) => {
  const skillsList = Array.isArray(skills) ? skills.join(", ") : String(skills || "");
  const trimmed = String(answer || "").trim().toLowerCase();

  const SKIP_PHRASES = [
    "i don't know",
    "i dont know",
    "don't know",
    "dont know",
    "no idea",
    "not sure",
    "skip",
    "pass",
    "next question",
    "no clue"
  ];

  const isSkip = SKIP_PHRASES.some((phrase) => trimmed.includes(phrase));
  const isBlank = trimmed.length < 6;

  if (isBlank || isSkip) {
    return {
      score: 0,
      acknowledgment: isSkip
        ? "That is alright, not every question needs a perfect answer. Let us keep going."
        : "Take your time. Let us move to the next question.",
      feedback: "Prepare a brief example from your experience before attempting this type of question.",
      followUp: false,
      followUpQuestion: null,
      shouldSkip: true,
      source: "fallback"
    };
  }

  const personaStyle = INTERVIEWER_PERSONAS[persona]?.style || INTERVIEWER_PERSONAS.hr.style;

  const prompt = `${personaStyle}

Now evaluate this candidate's answer in real time.

Job Role: ${jobRole}
Required Skills: ${skillsList}
Question Type: ${questionType}
Question: ${question}
Candidate's Answer: "${String(answer || "").substring(0, 300)}"

Evaluate and return JSON:
{
  "score": 0-10,
  "acknowledgment": "A warm 10-15 word acknowledgment (natural, human, encouraging)",
  "feedback": "One short constructive sentence - praise if good, gentle tip if weak",
  "followUp": true or false,
  "followUpQuestion": "A follow-up question if followUp is true, else null"
}

Scoring guide for "score":
- 9-10: Excellent - specific, detailed, with a real example, directly answers the question
- 7-8:  Good - relevant and mostly complete, minor gaps
- 5-6:  Partial - touches the right area but lacks depth or specifics
- 3-4:  Weak - vague, generic, or only partially relevant
- 1-2:  Poor - barely relevant or very short
- 0:    No answer, "I don't know", or completely off-topic

Rules:
- acknowledgment must sound like a real human, not robotic
- feedback is ONE sentence only
- Set followUp to true ONLY if answer was vague, too short, or missed the key point
- followUpQuestion must be about the candidate's listed skills only
- Return ONLY valid JSON`;

  const fallback = JSON.stringify({
    score: 5,
    acknowledgment: "Thank you for sharing that with me.",
    feedback: "Good effort - next time, try to include a specific example.",
    followUp: false,
    followUpQuestion: null
  });

  const result = await safeGenerate({ prompt, fallbackText: fallback, context: "evaluateAnswer" });

  try {
    const match = result.text.match(/\{[\s\S]*\}/);
    const parsed = JSON.parse(match ? match[0] : result.text);
    return { ...parsed, shouldSkip: false, source: result.source };
  } catch {
    return { ...JSON.parse(fallback), shouldSkip: false, source: "fallback" };
  }
};
// ============================================================================
// 7-SECTION AI FINAL FEEDBACK
// ============================================================================

export const generateAIFinalFeedback = async ({
  jobRole = "Professional",
  skills = [],
  questions = [],
  answers = [],
  candidateName = "Candidate",
  perAnswerScores = [] // array of 0-10 scores from evaluateAnswer
} = {}) => {
  const skillsList = Array.isArray(skills) ? skills.join(", ") : String(skills || "");

  const allEmpty = !answers.length || answers.every((answer) => !String(answer?.text || "").trim());
  if (allEmpty) {
    return {
      communication: { score: 0, comment: "No responses provided. Communication could not be evaluated." },
      knowledge: { score: 0, comment: "No answers given. Technical knowledge could not be assessed." },
      problemSolving: { score: 0, comment: "No responses. Critical thinking could not be evaluated." },
      culturalFit: { score: 0, comment: "No input given. Cultural fit could not be determined." },
      motivation: { score: 0, comment: "No responses. Motivation could not be assessed." },
      coding: { score: 0, comment: "No coding question was answered." },
      areasForImprovement: "Attempt all questions to receive a fair evaluation.",
      overall: { score: 0, comment: "No answers were given." },
      hiringRecommendation: "Not Recommended",
      candidateCode: [],
      candidateName,
      role: jobRole,
      skills: skillsList
    };
  }

  const qaText = questions
    .map((question, index) => {
      const answer = answers[index];
      const aText = String(answer?.text || "").trim() || "No answer provided.";
      const code = question.type === "coding" && answer?.code
        ? `\nCode:\n${String(answer.code).substring(0, 400)}`
        : "";
      const scoreStr =
        perAnswerScores[index] !== undefined && perAnswerScores[index] !== null
          ? ` [Score: ${perAnswerScores[index]}/10]`
          : "";
      return `Q${index + 1} [${String(question.type || "").toUpperCase()}]${scoreStr}: ${question.question}\nA: ${aText}${code}`;
    })
    .join("\n\n");

  // Calculate average per-answer score for use in final rating
  const validScores = perAnswerScores.filter((s) => typeof s === "number" && s >= 0);
  const avgAnswerScore = validScores.length > 0
    ? Math.round((validScores.reduce((a, b) => a + b, 0) / validScores.length) * 10)
    : null; // 0-100 scale

  const scoreContext = avgAnswerScore !== null
    ? `\nPer-Answer Performance: Candidate averaged ${avgAnswerScore}/100 across ${validScores.length} evaluated answers.
This should inform all section scores — do not contradict this observed performance.`
    : "";

  const prompt = `You are a senior HR interviewer generating a final evaluation report.

Candidate: ${candidateName}
Job Role: ${jobRole}
Required Skills: ${skillsList}
Total Questions: ${questions.length}

Full Interview Q&A:
${qaText.substring(0, 2500)}
${scoreContext}

Evaluation Rules:
- Score range 0-100. Use the FULL range.
- HIGH scores (70-100) for relevant, specific, example-based answers.
- LOW scores (0-35) ONLY for "I don't know", absent, or completely irrelevant answers.
- Each comment is exactly 1 short, actionable sentence.
- "areasForImprovement" is 1 sentence — most important suggestion only.
- "overall.comment" must NOT mention the score number.
- "hiringRecommendation" must be exactly one of: "Strongly Recommended" | "Recommended" | "Needs Development" | "Not Recommended"

Return ONLY valid JSON, no markdown:
{
  "communication":  { "score": 0-100, "comment": "" },
  "knowledge":      { "score": 0-100, "comment": "" },
  "problemSolving": { "score": 0-100, "comment": "" },
  "culturalFit":    { "score": 0-100, "comment": "" },
  "motivation":     { "score": 0-100, "comment": "" },
  "areasForImprovement": "",
  "overall":        { "score": 0-100, "comment": "" },
  "hiringRecommendation": ""
}`;

  const fallbackFB = JSON.stringify({
    communication: { score: 50, comment: "Response quality requires further assessment." },
    knowledge: { score: 50, comment: "Technical depth needs more specific examples." },
    problemSolving: { score: 50, comment: "Problem-solving approach was partially demonstrated." },
    culturalFit: { score: 50, comment: "Cultural alignment requires further discussion." },
    motivation: { score: 50, comment: "Motivation level requires further evaluation." },
    areasForImprovement: "Prepare concrete STAR-method examples for each listed skill.",
    overall: { score: 50, comment: "Partial evaluation completed based on available responses." },
    hiringRecommendation: "Needs Development"
  });

  const result = await safeGenerate({
    prompt,
    fallbackText: fallbackFB,
    context: "generateAIFinalFeedback"
  });

  let fb;
  try {
    const text = result.text
      .trim()
      .replace(/^```json/, "")
      .replace(/^```/, "")
      .replace(/```$/, "")
      .trim();
    const match = text.match(/\{[\s\S]*\}/);
    fb = JSON.parse(match ? match[0] : text);
  } catch {
    logger.warn("geminiService", "generateAIFinalFeedback parse failed");
    fb = JSON.parse(fallbackFB);
  }

  const SECTION_MAP = [
    { key: "communication", idx: 0, label: "Communication skills could not be evaluated." },
    { key: "knowledge", idx: 1, label: "Technical knowledge could not be assessed." },
    { key: "problemSolving", idx: 2, label: "Critical thinking could not be evaluated." },
    { key: "culturalFit", idx: 3, label: "Cultural fit could not be determined." },
    { key: "motivation", idx: 4, label: "Motivation could not be assessed." }
  ];

  SECTION_MAP.forEach(({ key, idx, label }) => {
    if (!String(answers[idx]?.text || "").trim() && fb[key]) {
      fb[key].score = 0;
      fb[key].comment = `No answer provided. ${label}`;
    }
  });

  let codingScore = 0;
  let codingComment = "No coding question was answered.";
  const candidateCode = [];

  for (let index = 0; index < questions.length; index += 1) {
    if (questions[index]?.type === "coding") {
      const codeAns = String(answers[index]?.code || answers[index]?.text || "").trim();
      if (codeAns) {
        codingScore = 100;
        codingComment = "Coding question was attempted.";
        candidateCode.push({
          question: questions[index].question,
          code: codeAns
        });
        break;
      }
    }
  }

  fb.coding = { score: codingScore, comment: codingComment };
  fb.candidateCode = candidateCode;
  fb.candidateName = candidateName;
  fb.role = jobRole;
  fb.skills = skillsList;

  logger.info("geminiService", "AI final feedback generated", {
    score: fb.overall?.score,
    source: result.source
  });
  return fb;
};
