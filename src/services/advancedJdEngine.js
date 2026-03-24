import logger from "../utils/logger";

const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash").trim();
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent`;

const TIMEOUT_MS = 12000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 900;

// ============= SKILL CLASSIFICATION MAPPINGS =============

const SKILL_CATEGORIES = {
  programming: [
    "python",
    "javascript",
    "java",
    "c++",
    "typescript",
    "go",
    "rust",
    "kotlin",
    "swift",
    "csharp",
    "php",
    "ruby",
    "perl"
  ],
  frontend: [
    "react",
    "angular",
    "vue",
    "html",
    "css",
    "tailwind",
    "bootstrap",
    "responsive",
    "ui"
  ],
  backend: [
    "node",
    "express",
    "django",
    "flask",
    "fastapi",
    "spring",
    "asp.net",
    "laravel",
    "rails"
  ],
  database: [
    "sql",
    "postgres",
    "mysql",
    "mongodb",
    "firebase",
    "redis",
    "dynamodb",
    "cassandra",
    "elasticsearch"
  ],
  devops: [
    "docker",
    "kubernetes",
    "aws",
    "azure",
    "gcp",
    "jenkins",
    "gitlab",
    "github",
    "ci/cd",
    "terraform",
    "ansible"
  ],
  datasci: [
    "machine learning",
    "ML",
    "data science",
    "tensorflow",
    "pytorch",
    "pandas",
    "numpy",
    "sklearn",
    "scipy",
    "data analysis",
    "statistics"
  ],
  content: [
    "writing",
    "blogging",
    "copywriting",
    "editing",
    "content creation",
    "seo",
    "journalism",
    "proofreading",
    "technical writing"
  ],
  communication: [
    "communication",
    "presentation",
    "speaking",
    "negotiation",
    "listening",
    "interpersonal"
  ],
  business: [
    "sales",
    "marketing",
    "business development",
    "crm",
    "lead generation",
    "account management",
    "leadership",
    "management"
  ],
  design: [
    "ui design",
    "ux design",
    "graphic design",
    "figma",
    "adobe",
    "design thinking",
    "prototyping"
  ],
  analytics: [
    "analytics",
    "data visualization",
    "tableau",
    "power bi",
    "google analytics",
    "reporting"
  ]
};

const INDUSTRY_KEYWORDS = {
  "Artificial Intelligence": [
    "machine learning",
    "ml",
    "deep learning",
    "neural",
    "ai",
    "nlp",
    "computer vision",
    "tensorflow",
    "pytorch"
  ],
  "Data Science": [
    "data science",
    "data analysis",
    "pandas",
    "numpy",
    "statistics",
    "data mining",
    "big data"
  ],
  "Web Development": [
    "react",
    "angular",
    "vue",
    "frontend",
    "backend",
    "node",
    "html",
    "css",
    "javascript",
    "typescript"
  ],
  "Full Stack Development": [
    "full stack",
    "mern",
    "mean",
    "django",
    "flask",
    "fastapi"
  ],
  "DevOps & Cloud": [
    "docker",
    "kubernetes",
    "aws",
    "azure",
    "gcp",
    "ci/cd",
    "devops"
  ],
  "Content & Media": [
    "writing",
    "content",
    "blogging",
    "editorial",
    "journalism",
    "copywriting"
  ],
  "Sales & Business": [
    "sales",
    "business development",
    "crm",
    "sales management",
    "account management"
  ],
  "Marketing": [
    "marketing",
    "seo",
    "digital marketing",
    "content marketing",
    "social media"
  ],
  "Design": [
    "ui design",
    "ux design",
    "graphic design",
    "design thinking"
  ]
};

// IT Topics to block for non-IT industries
const IT_BLOCKING_KEYWORDS = [
  "mongodb",
  "database",
  "sql",
  "api",
  "rest",
  "json",
  "http",
  "algorithm",
  "data structure",
  "variable",
  "function",
  "loop",
  "array",
  "object",
  "class",
  "inheritance",
  "polymorphism",
  "design pattern",
  "mvc",
  "react native",
  "git",
  "version control",
  "linux",
  "command line"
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

// ============= SKILL NORMALIZATION =============

export const normalizeSkills = (rawSkills = []) => {
  if (!Array.isArray(rawSkills)) {
    return [];
  }

  const normalized = [];
  const seenSkills = new Set();

  rawSkills.forEach((skill) => {
    const skillStr = String(skill || "").toLowerCase().trim();
    if (!skillStr || seenSkills.has(skillStr)) return;
    seenSkills.add(skillStr);

    // Determine category
    let category = "other";
    for (const [cat, keywords] of Object.entries(SKILL_CATEGORIES)) {
      if (keywords.some((kw) => skillStr.includes(kw) || kw.includes(skillStr))) {
        category = cat;
        break;
      }
    }

    normalized.push({
      skill: String(skill || ""),
      skillLower: skillStr,
      category
    });
  });

  logger.info("[Advanced JD]", "skills normalized", {
    count: normalized.length,
    categories: [...new Set(normalized.map((s) => s.category))]
  });

  return normalized;
};

// ============= INDUSTRY DETECTION =============

export const detectIndustry = (normalizedSkills = []) => {
  if (!normalizedSkills || normalizedSkills.length === 0) {
    return { industry: "General Professional", type: "general", confidence: 0.5 };
  }

  const skillsString = normalizedSkills
    .map((s) => s.skillLower)
    .join(" ");

  let bestMatch = null;
  let bestScore = 0;

  for (const [industry, keywords] of Object.entries(INDUSTRY_KEYWORDS)) {
    const matches = keywords.filter((kw) =>
      skillsString.includes(kw)
    ).length;

    const score = matches / keywords.length;
    if (score > bestScore) {
      bestScore = score;
      bestMatch = industry;
    }
  }

  // Determine type
  let type = "general";
  if (
    normalizedSkills.some(
      (s) =>
        s.category === "programming" ||
        s.category === "frontend" ||
        s.category === "backend" ||
        s.category === "database" ||
        s.category === "devops" ||
        s.category === "datasci"
    )
  ) {
    type = "it";
  } else if (
    normalizedSkills.some(
      (s) =>
        s.category === "content" ||
        s.category === "design"
    )
  ) {
    type = "creative";
  } else if (
    normalizedSkills.some(
      (s) =>
        s.category === "business" ||
        s.category === "communication"
    )
  ) {
    type = "business";
  }

  const industry = bestMatch || "Professional Services";
  const confidence = Math.min(0.99, bestScore * 1.2 + 0.3);

  logger.info("[Advanced JD]", "industry detected", {
    industry,
    type,
    confidence: confidence.toFixed(2)
  });

  return { industry, type, confidence };
};

// ============= GEMINI API WRAPPER =============

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const cleanText = (text) =>
  String(text || "")
    .replace(/^["'\s]+|["'\s]+$/g, "")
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
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const response = await fetch(`${GEMINI_ENDPOINT}?key=${encodeURIComponent(GEMINI_API_KEY)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.8,
            topP: 0.95,
            topK: 40,
            maxOutputTokens: 500
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini error ${response.status}`);
      }

      const data = await response.json();
      const text = extractGeminiText(data);
      if (!text) throw new Error("Empty Gemini response");

      logger.info("[Advanced JD]", "gemini api success", { attempt: attempt + 1 });
      return text;
    } catch (error) {
      lastError = error;
      logger.warn("[Advanced JD]", "gemini api failed", {
        attempt: attempt + 1,
        message: error?.message
      });

      if (attempt < retries) {
        await delay(RETRY_DELAY_MS * (attempt + 1));
      }
    } finally {
      clearTimeout(timeoutId);
    }
  }

  throw lastError;
};

const safeGenerate = async ({ prompt, fallbackText, context }) => {
  if (!GEMINI_API_KEY) {
    logger.debug("[Advanced JD]", "using fallback (no API key)", { context });
    return { text: fallbackText, source: "fallback" };
  }

  try {
    const text = await requestGemini(prompt);
    return { text: cleanText(text) || fallbackText, source: "gemini" };
  } catch (error) {
    logger.warn("[Advanced JD]", "fallback mode", { context, error: error?.message });
    return { text: fallbackText, source: "fallback" };
  }
};

// ============= JOB ROLE GENERATION FROM SKILLS =============

export const generateJobRoles = async (normalizedSkills = [], industry = "Professional") => {
  const skillsList = normalizedSkills
    .map((s) => s.skill)
    .slice(0, 6) // Top 6 skills
    .join(", ");

  if (!skillsList) {
    return { roles: ["Professional", "Specialist"], source: "fallback" };
  }

  const prompt = `You are a senior recruiter. A candidate has these skills: ${skillsList}

Generate exactly 5 realistic job titles for this candidate.

RULES:
- Every title must DIRECTLY require one or more of: ${skillsList}
- Do NOT suggest roles that need unlisted skills
- Use specific titles (e.g. "React Developer" not "Developer")
- Include range: 2 entry-level, 2 mid, 1 senior
- One title per line
- No numbers, no bullets, no explanations
- If skills are non-technical (writing, speaking, sales), suggest non-technical roles only

Titles:`;

  const fallbackRoles = [];
  for (const ns of normalizedSkills.slice(0, 4)) {
    const key = String(ns.skillLower || ns.skill || "").toLowerCase().trim();
    const matches = ROLE_LOOKUP[key] || [];
    fallbackRoles.push(...matches);
    if (fallbackRoles.length >= 5) {
      break;
    }
  }
  const uniqueFallback = [...new Set(fallbackRoles)].slice(0, 5);
  const fallback = uniqueFallback.length
    ? uniqueFallback
    : normalizedSkills.slice(0, 3).map((s) => `${s.skill} Specialist`);

  const result = await safeGenerate({
    prompt,
    fallbackText: fallback.join("\n"),
    context: "generateJobRoles"
  });

  const roles = result.text
    .split("\n")
    .map((line) => cleanText(line.replace(/^[-*\d+.)\s]+/, "")))
    .filter((r) => r.length > 2)
    .slice(0, 6);

  const finalRoles = roles.length ? roles : (fallback.length ? fallback : ["Professional Specialist"]);

  logger.info("[Advanced JD]", "job roles generated", {
    count: finalRoles.length,
    source: result.source
  });

  return { roles: finalRoles, source: result.source };
};

// ============= STRUCTURED JD GENERATION =============

export const generateJD = async ({
  jobTitle = "Professional",
  normalizedSkills = [],
  industry = "Professional",
  experience = "Not specified"
} = {}) => {
  const skillsList = normalizedSkills.map((s) => s.skill).join(", ");
  const experienceContext =
    experience && experience !== "Not specified"
      ? `Candidate Experience: ${experience}
Adjust ALL responsibility levels and expectations to match this exact experience level. Entry level = basic tasks. Senior = leadership and architecture.`
      : "";

  const prompt = `You are a professional HR recruiter writing a complete, industry-standard job description.

Job Title: ${jobTitle}
Industry: ${industry}
Key Skills Required: ${skillsList}
${experienceContext}

Write a complete job description following this exact JSON format. Each section must be substantive and realistic:
{
  "jobTitle": "${jobTitle}",
  "jobSummary": "2-3 sentence elevator pitch. Explain the role's purpose, how it fits into the team, and the impact this person will have. Use inclusive, welcoming language.",
  "companyOverview": "2-3 sentence description of a professional company in the ${industry} space. Describe culture, mission, and what makes it a great place to work. Keep it realistic and warm.",
  "responsibilities": [
    "8 bullet points. Each starts with a present-tense action verb (Manages, Analyzes, Develops, Collaborates).",
    "Each bullet explains WHAT the person does AND the impact/why behind it.",
    "Focus only on the listed skills: ${skillsList}",
    "Make them specific, realistic daily tasks - not vague or generic"
  ],
  "minimumRequirements": [
    "4-5 non-negotiable requirements: education, certifications, or years of experience",
    "Include exact proficiency expectations for: ${skillsList}",
    "State experience range clearly (e.g. '2+ years of hands-on experience with...')"
  ],
  "preferredQualifications": [
    "3-4 nice-to-have skills or experiences that give candidates an edge",
    "Things related to ${skillsList} but not deal-breakers"
  ],
  "workingConditions": "One sentence. State the work model: Remote / Hybrid / On-site. Include any travel requirements.",
  "salaryAndBenefits": "One sentence with a realistic salary range for ${industry} and ${jobTitle}, plus 3-4 key benefits.",
  "callToAction": "2 sentences. Tell the candidate how to apply, what documents to include, and any deadline. Make it welcoming and clear."
}

IMPORTANT RULES:
- Return ONLY valid JSON. No markdown, no backticks, no explanation outside the JSON.
- Use inclusive language throughout (no \"ninja\", \"rockstar\", \"guru\"). Use \"you\" or \"the candidate\".
- Every responsibility must relate to the listed skills: ${skillsList}
- Salary range must be realistic for ${industry} industry and ${experienceContext ? "adjusted for experience level" : "mid-level"}
- Do NOT copy the example text - generate real, unique content for ${jobTitle}`;

  const fallbackJD = {
    jobTitle,
    jobSummary: `The ${jobTitle} plays a key role in the ${industry} team, applying expertise in ${skillsList} to deliver impactful outcomes that move the business forward.`,
    companyOverview: `We are a growing ${industry} company committed to innovation and building an inclusive, collaborative culture where every team member can do their best work.`,
    responsibilities: [
      `Applies ${skillsList.split(",")[0]?.trim() || "core"} skills to deliver high-quality work on time`,
      "Collaborates with cross-functional teams to plan, execute, and review project deliverables",
      "Communicates progress, blockers, and results clearly to stakeholders and team leads",
      "Contributes to documentation, knowledge sharing, and team best practices",
      "Continuously improves processes and approaches based on feedback and data",
      "Participates in planning meetings and contributes to team goal-setting",
      "Mentors or supports junior team members where applicable",
      "Ensures quality standards are met across all delivered work"
    ],
    minimumRequirements: [
      `Proven hands-on experience with: ${skillsList}`,
      "Strong communication skills and ability to work both independently and collaboratively",
      "Ability to manage multiple tasks and meet deadlines in a fast-paced environment",
      "Relevant degree or equivalent practical experience"
    ],
    preferredQualifications: [
      `Experience in the ${industry} industry or a similar domain`,
      "Familiarity with industry best practices and current trends",
      "Track record of successful project delivery"
    ],
    workingConditions: "This is a hybrid role based in our main office, with flexibility for remote work on agreed days. Minimal travel required.",
    salaryAndBenefits: "Competitive salary commensurate with experience, plus health insurance, flexible working hours, and an annual professional development budget.",
    callToAction: `To apply, send your resume and a brief cover letter explaining your experience with ${skillsList.split(",")[0]?.trim() || "the listed skills"} to careers@company.com. Applications are reviewed on a rolling basis.`
  };
  fallbackJD.purpose = fallbackJD.jobSummary;
  fallbackJD.requirements = fallbackJD.minimumRequirements;

  const result = await safeGenerate({
    prompt,
    fallbackText: JSON.stringify(fallbackJD),
    context: "generateJD"
  });

  let jd = fallbackJD;

  try {
    const parsed = JSON.parse(result.text);
    if (parsed.jobSummary || parsed.purpose || parsed.responsibilities) {
      const parsedResponsibilities = Array.isArray(parsed.responsibilities)
        ? parsed.responsibilities.filter((r) => String(r).length > 5).slice(0, 8)
        : fallbackJD.responsibilities;
      const parsedMinimumRequirements = Array.isArray(parsed.minimumRequirements)
        ? parsed.minimumRequirements.filter((r) => String(r).length > 5).slice(0, 5)
        : Array.isArray(parsed.requirements)
          ? parsed.requirements.filter((r) => String(r).length > 5).slice(0, 5)
        : fallbackJD.minimumRequirements;
      jd = {
        jobTitle: parsed.jobTitle || jobTitle,
        jobSummary: parsed.jobSummary || parsed.purpose || fallbackJD.jobSummary,
        companyOverview: parsed.companyOverview || fallbackJD.companyOverview,
        responsibilities: parsedResponsibilities,
        minimumRequirements: parsedMinimumRequirements,
        preferredQualifications: Array.isArray(parsed.preferredQualifications)
          ? parsed.preferredQualifications.filter((r) => String(r).length > 5).slice(0, 4)
          : fallbackJD.preferredQualifications,
        workingConditions: parsed.workingConditions || fallbackJD.workingConditions,
        salaryAndBenefits: parsed.salaryAndBenefits || fallbackJD.salaryAndBenefits,
        callToAction: parsed.callToAction || fallbackJD.callToAction,
        purpose: parsed.jobSummary || parsed.purpose || fallbackJD.jobSummary,
        requirements: parsedMinimumRequirements
      };
    }
  } catch (e) {
    logger.warn("[Advanced JD]", "jd parsing failed, using fallback");
    jd = fallbackJD;
  }

  logger.info("[Advanced JD]", "jd generated", { jobTitle, source: result.source });

  return { ...jd, source: result.source };
};

// ============= SKILL-BASED QUESTION GENERATION =============

export const generateSkillQuestions = async ({
  normalizedSkills = [],
  jobTitle = "Professional",
  industry = "Professional",
  questionType = "skill", // mcq, technical, coding, logical, skill
  previousQuestions = [],
  industryType = "general", // it, creative, business, general
  skillIndex = 0 // for rotating through skills
} = {}) => {
  const skillsList = normalizedSkills.map((s) => s.skill).join(", ");
  const previousQuestionsText = previousQuestions
    .slice(-5)
    .map((q, i) => `${i + 1}. ${q}`)
    .join("\n");

  // Skill rotation for focused questions
  const targetSkill = normalizedSkills[skillIndex % Math.max(normalizedSkills.length, 1)]?.skill
    || normalizedSkills[0]?.skill
    || "your listed skills";

  let prompt = "";
  let category = "skill";

  // Choose prompt based on question type and industry
  if (industryType === "it") {
    // IT-specific question generation
    if (questionType === "coding") {
      category = "coding";

      // Determine primary coding language from skills
      const codingLanguages = ["python", "javascript", "java", "typescript", "c++", "go", "rust", "php", "ruby", "kotlin", "swift"];
      const detectedLang = normalizedSkills
        .map((s) => s.skillLower)
        .find((s) => codingLanguages.some((lang) => s.includes(lang)));
      const codingLang = detectedLang
        ? detectedLang.charAt(0).toUpperCase() + detectedLang.slice(1)
        : (skillsList.split(",")[0] || "the selected language").trim();

      prompt = `Generate a practical coding problem for a ${jobTitle} candidate.

The candidate knows: ${skillsList}
Write this question in ${codingLang} ONLY.
Focus skill: ${targetSkill}

Requirements:
- Real-world, practical problem
- Solvable in 10-20 minutes
- Medium difficulty
- Directly relevant to ${codingLang}
- Do NOT ask about: ${normalizedSkills.every((s) => !["sql","mongo","database"].includes(s.skillLower)) ? "databases, SQL, MongoDB" : ""}
- Start with: "Write a ${codingLang} function/program that..."
- One question only

Question:`;
    } else if (questionType === "mcq") {
      category = "mcq";
      prompt = `Generate a multiple choice question for a ${jobTitle} role in ${industry}.

Skills: ${skillsList}
Context: Assess technical knowledge relevant to the job.
Focus specifically on the skill: "${targetSkill}"

Requirements:
• 4 options (A, B, C, D)
• Clear and unambiguous
• Based on listed skills only
• Medium difficulty
• One question only

Format:
Question text?
A) Option 1
B) Option 2
C) Option 3
D) Option 4
Correct answer: [Letter]

Question:`;
    } else {
      category = "technical";
      prompt = `Generate a technical interview question for a ${jobTitle} role.

Skills: ${skillsList}
Industry: ${industry}
Focus specifically on the skill: "${targetSkill}"

Requirements:
• Open-ended question (not MCQ)
• Assess technical knowledge
• Based on the listed skills
• Medium difficulty
• One question only
• Encourage detailed explanation

Question:`;
    }
  } else {
    // Non-IT question generation
    if (questionType === "mcq") {
      category = "mcq";
      prompt = `Generate a multiple choice question for a ${jobTitle} role.

Skills: ${skillsList}
Industry: ${industry}
Focus specifically on the skill: "${targetSkill}"

Requirements:
• 4 options (A, B, C, D)
• Assess professional competency
• Based on listed skills only
• NO technical or IT topics
• One question only

Important: Do NOT ask about:
databases, APIs, programming, coding, algorithms, MongoDB, JavaScript, HTML, REST, JSON

Format:
Question text?
A) Option 1
B) Option 2
C) Option 3
D) Option 4
Correct answer: [Letter]

Question:`;
    } else if (questionType === "logical") {
      category = "logical";
      prompt = `Generate a logical reasoning question for a ${jobTitle} role.

Skills: ${skillsList}
Industry: ${industry}
Focus specifically on the skill: "${targetSkill}"

Requirements:
• Problem-solving scenario
• Based on listed skills
• No technical/IT topics
• Medium difficulty
• One question only

Important: Do NOT ask about:
databases, APIs, programming, algorithms, MongoDB, JavaScript, REST

Question:`;
    } else {
      category = "skill";
      prompt = `Generate a skill-based interview question for a ${jobTitle} role.

Skills: ${skillsList}
Industry: ${industry}
Focus specifically on the skill: "${targetSkill}"

Requirements:
• Assess practical skills
• Based on the listed skills
• Focus on real-world application
• Open-ended
• One question only
• NO IT or technical topics

Important: Do NOT ask about:
databases, APIs, programming, algorithms, MongoDB, JavaScript, REST, coding, HTML, CSS

Question:`;
    }
  }

  // Add previous questions context
  if (previousQuestionsText) {
    prompt += `\n\nPreviously asked (avoid similar):
${previousQuestionsText}`;
  }

  // Skill-specific fallbacks with rotation
  const primarySkill = normalizedSkills[0]?.skill || skillsList || "your skills";
  const fallbackQuestions = {
    skill: `Tell me about a specific project or achievement that demonstrates your ${primarySkill} ability.`,
    mcq: `How would you rate your proficiency in ${primarySkill}?\nA) Beginner — just started learning\nB) Intermediate — can apply independently\nC) Advanced — mentor others\nD) Expert — deep specialization`,
    technical: `Describe how you have used ${primarySkill} to deliver a real outcome. What was the challenge and result?`,
    logical: `If you had to improve a workflow or process using your ${primarySkill} ability, what steps would you take?`,
    coding: `Walk me through a task or deliverable you have created using ${primarySkill}. What decisions did you make?`
  };

  const result = await safeGenerate({
    prompt,
    fallbackText: fallbackQuestions[category] || fallbackQuestions.skill,
    context: "generateSkillQuestions"
  });

  // Validate question doesn't contain IT keywords if non-IT
  let question = result.text;
  if (industryType !== "it") {
    const hasITKeyword = IT_BLOCKING_KEYWORDS.some((kw) =>
      question.toLowerCase().includes(kw)
    );

    if (hasITKeyword) {
      logger.warn("[Advanced JD]", "IT keyword detected in non-IT question, regenerating");
      question = fallbackQuestions[category];
    }
  }

  logger.info("[Advanced JD]", "question generated", {
    category,
    industryType,
    source: result.source
  });

  return {
    question: cleanText(question),
    category,
    source: result.source,
    tags: [industryType, jobTitle]
  };
};

// ============= FOLLOW-UP QUESTION GENERATION =============

export const generateFollowUp = async ({
  normalizedSkills = [],
  lastQuestion = "",
  candidateAnswer = "",
  jobTitle = "Professional",
  industryType = "general"
} = {}) => {
  const skillsList = normalizedSkills.map((s) => s.skill).join(", ");

  const prompt = `You are conducting a professional interview. Generate exactly ONE follow-up question based on the candidate's response.

Job Title: ${jobTitle}
Skills: ${skillsList}
Question Asked: ${lastQuestion}
Candidate's Answer: "${candidateAnswer}"

Requirements:
• Build on what they said
• Show genuine interest
• Keep it conversational
• One question only
• NO IT technical questions if industry is non-IT
• Dig deeper into their skills and experience

Generate ONLY the follow-up question:`;

  const fallback = "Can you provide a specific example to illustrate that?";

  const result = await safeGenerate({
    prompt,
    fallbackText: fallback,
    context: "generateFollowUp"
  });

  // Validate for IT keywords if non-IT
  let followUp = result.text;
  if (industryType !== "it") {
    const hasITKeyword = IT_BLOCKING_KEYWORDS.some((kw) =>
      followUp.toLowerCase().includes(kw)
    );
    if (hasITKeyword) {
      followUp = fallback;
    }
  }

  logger.info("[Advanced JD]", "follow-up generated", {
    industryType,
    source: result.source
  });

  return {
    question: cleanText(followUp),
    source: result.source
  };
};

// ============= COMPLETE SKILL-BASED PIPELINE =============

export const generateCompleteSkillJD = async ({
  rawSkills = [],
  selectedRole = null,
  experience = "Not specified"
} = {}) => {
  logger.info("[Advanced JD]", "complete pipeline started", { skillCount: rawSkills.length });

  try {
    // Step 1: Normalize skills
    const normalizedSkills = normalizeSkills(rawSkills);

    // Step 2: Detect industry
    const industryData = detectIndustry(normalizedSkills);

    // Step 3: Generate job roles
    const rolesData = await generateJobRoles(normalizedSkills, industryData.industry);

    // Step 4: Select role
    const jobTitle = selectedRole || rolesData.roles[0] || "Professional";

    // Step 5: Generate JD
    const jd = await generateJD({
      jobTitle,
      normalizedSkills,
      industry: industryData.industry,
      experience
    });

    logger.info("[Advanced JD]", "complete pipeline succeeded");

    return {
      normalizedSkills,
      industry: industryData,
      suggestedRoles: rolesData.roles,
      jobTitle,
      jd,
      config: {
        skillCount: normalizedSkills.length,
        industryType: industryData.type,
        questionTypes:
          industryData.type === "it"
            ? ["mcq", "coding", "technical"]
            : ["mcq", "logical", "skill"]
      }
    };
  } catch (error) {
    logger.error("[Advanced JD]", "pipeline failed", { error: error?.message });
    throw error;
  }
};

// ============= QUESTION HISTORY MANAGEMENT =============

export const createQuestionHistory = () => {
  const history = new Set();

  return {
    add: (question) => {
      history.add(question.toLowerCase().trim());
    },
    has: (question) => {
      return history.has(question.toLowerCase().trim());
    },
    clear: () => {
      history.clear();
    },
    size: () => history.size,
    getAll: () => Array.from(history)
  };
};
