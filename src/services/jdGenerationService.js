import logger from "../utils/logger";
import { generateJD, normalizeSkills } from "./advancedJdEngine";

const GEMINI_API_KEY = (import.meta.env.VITE_GEMINI_API_KEY || "").trim();
const GEMINI_MODEL = (import.meta.env.VITE_GEMINI_MODEL || "gemini-2.5-flash").trim();
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1/models/${GEMINI_MODEL}:generateContent`;
const REQUEST_TIMEOUT_MS = 12000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 900;

// ============= SKILL CLUSTERING MAPPINGS =============

const SKILL_CLUSTERS = {
  "Data Science": {
    keywords: ["python", "pandas", "numpy", "machine learning", "ml", "tensorflow", "pytorch", "scikit", "sklearn", "jupyter", "data analysis", "statistical"],
    roles: ["Data Scientist", "ML Engineer", "Python Data Analyst", "AI Engineer"]
  },
  "Frontend Development": {
    keywords: ["react", "vue", "angular", "javascript", "typescript", "html", "css", "frontend", "ui/ux", "web design", "bootstrap", "tailwind"],
    roles: ["Frontend Engineer", "React Developer", "UI Developer", "Web Developer"]
  },
  "Backend Development": {
    keywords: ["node", "nodejs", "express", "fastapi", "django", "python", "java", "spring", "backend", "api", "server", "database", "sql", "mongodb", "postgres"],
    roles: ["Backend Engineer", "Full Stack Developer", "API Developer", "Server-Side Developer"]
  },
  "DevOps & Cloud": {
    keywords: ["docker", "kubernetes", "aws", "gcp", "azure", "devops", "ci/cd", "jenkins", "terraform", "infrastructure", "deployment", "cloud"],
    roles: ["DevOps Engineer", "Cloud Architect", "Infrastructure Engineer", "Release Manager"]
  },
  "Content & Writing": {
    keywords: ["writing", "content", "seo", "blogging", "copywriting", "technical writing", "editing", "journalism", "marketing"],
    roles: ["Content Writer", "SEO Specialist", "Technical Writer", "Content Strategist"]
  },
  "Sales & Business": {
    keywords: ["sales", "negotiation", "crm", "business development", "lead generation", "account management", "customer relations"],
    roles: ["Sales Executive", "Business Development Manager", "Account Manager", "Sales Manager"]
  },
  "Product Management": {
    keywords: ["product", "product management", "roadmap", "stakeholder", "user experience", "requirements", "agile"],
    roles: ["Product Manager", "Product Owner", "Senior Product Manager", "Head of Product"]
  },
  "Project Management": {
    keywords: ["project management", "scrum", "agile", "kanban", "jira", "planning", "coordination", "team management"],
    roles: ["Project Manager", "Scrum Master", "Product Owner", "Delivery Manager"]
  },
  "Quality Assurance": {
    keywords: ["qa", "testing", "automation", "selenium", "jest", "cypress", "test", "quality assurance", "bug tracking"],
    roles: ["QA Engineer", "Test Automation Engineer", "Quality Assurance Manager", "Test Lead"]
  }
};

const INDUSTRY_MAPPING = {
  it: [
    "Information Technology",
    "Software Development",
    "Cloud Computing",
    "Data Science",
    "Machine Learning",
    "DevOps",
    "Web Development"
  ],
  business: [
    "Sales",
    "Marketing",
    "Business Development",
    "Project Management",
    "Operations"
  ],
  creative: [
    "Content Writing",
    "Technical Writing",
    "Media",
    "Communications"
  ]
};

// ============= LOCAL ROLE MAPPING (FALLBACK) =============

const LOCAL_ROLE_MAPPINGS = {
  "Python": [
    "Python Developer",
    "Backend Engineer",
    "Data Scientist",
    "Automation Engineer"
  ],
  "Machine Learning": [
    "Machine Learning Engineer",
    "AI Engineer",
    "Data Scientist",
    "ML Research Engineer"
  ],
  "React": [
    "React Developer",
    "Frontend Engineer",
    "Full Stack Developer",
    "UI Engineer"
  ],
  "JavaScript": [
    "JavaScript Developer",
    "Frontend Engineer",
    "Full Stack Developer",
    "Node.js Developer"
  ],
  "Java": [
    "Java Developer",
    "Backend Engineer",
    "Full Stack Developer",
    "Enterprise Developer"
  ],
  "AWS": [
    "AWS Solutions Architect",
    "DevOps Engineer",
    "Cloud Engineer",
    "Infrastructure Engineer"
  ],
  "Docker": [
    "DevOps Engineer",
    "Container Specialist",
    "Infrastructure Engineer",
    "Cloud Engineer"
  ],
  "Sales": [
    "Sales Executive",
    "Business Development Manager",
    "Account Manager",
    "Sales Manager"
  ],
  "Writing": [
    "Content Writer",
    "Technical Writer",
    "SEO Specialist",
    "Editor"
  ],
  "Communication": [
    "Communications Specialist",
    "Business Analyst",
    "Product Manager",
    "People Manager"
  ],
  "HTML": [
    "Web Developer",
    "Frontend Developer",
    "UI Developer",
    "HTML Developer"
  ],
  "CSS": [
    "Web Developer",
    "UI/UX Developer",
    "Frontend Developer",
    "Web Designer"
  ],
  "html": [
    "Web Developer",
    "Frontend Developer",
    "UI Developer",
    "HTML Developer"
  ],
  "css": [
    "Web Developer",
    "UI/UX Developer",
    "Frontend Developer",
    "Web Designer"
  ],
  "Excel": [
    "Data Analyst",
    "Business Analyst",
    "Operations Analyst",
    "Reporting Specialist"
  ],
  "PowerPoint": [
    "Business Analyst",
    "Presentation Specialist",
    "Operations Coordinator"
  ],
  "Photoshop": [
    "Graphic Designer",
    "Visual Designer",
    "UI Designer",
    "Digital Artist"
  ],
  "Figma": [
    "UI/UX Designer",
    "Product Designer",
    "Interface Designer"
  ],
  "SEO": [
    "SEO Specialist",
    "Digital Marketing Executive",
    "Content Strategist",
    "SEO Analyst"
  ],
  "Marketing": [
    "Marketing Executive",
    "Digital Marketing Specialist",
    "Brand Manager",
    "Marketing Coordinator"
  ],
  "Leadership": [
    "Team Lead",
    "Manager",
    "Operations Manager",
    "People Manager"
  ],
  "Public Speaking": [
    "Communications Specialist",
    "Trainer",
    "Public Relations Executive",
    "Corporate Trainer"
  ],
  "Negotiation": [
    "Sales Executive",
    "Business Development Executive",
    "Account Manager",
    "Procurement Specialist"
  ],
  "Teaching": [
    "Trainer",
    "Instructor",
    "Academic Coordinator",
    "Learning & Development Specialist"
  ],
  "Finance": [
    "Financial Analyst",
    "Accounts Executive",
    "Finance Manager",
    "Business Analyst"
  ],
  "Accounting": [
    "Accountant",
    "Finance Analyst",
    "Accounts Executive",
    "Audit Associate"
  ],
  "HR": [
    "HR Executive",
    "Talent Acquisition Specialist",
    "HR Coordinator",
    "People Operations"
  ],
  "Recruitment": [
    "Talent Acquisition Specialist",
    "Recruiter",
    "HR Executive",
    "Sourcing Specialist"
  ],
  "Photography": [
    "Photographer",
    "Visual Content Creator",
    "Media Specialist",
    "Brand Photographer"
  ],
  "Video Editing": [
    "Video Editor",
    "Content Creator",
    "Media Producer",
    "Post-Production Specialist"
  ],
  "Customer Service": [
    "Customer Support Executive",
    "Client Relations Manager",
    "Customer Success Associate"
  ],
  "Data Analysis": [
    "Data Analyst",
    "Business Analyst",
    "Reporting Analyst",
    "Insights Analyst"
  ],
  "Research": [
    "Research Analyst",
    "Market Research Specialist",
    "Academic Researcher",
    "Data Researcher"
  ],
  "Presentation": [
    "Business Analyst",
    "Communications Specialist",
    "Corporate Trainer",
    "Sales Executive"
  ]
};

// ============= ROLE GENERATION CACHE =============

let roleCache = {};

const setCacheKey = (skills) => {
  return skills.map((s) => String(s || "").toLowerCase().trim()).sort().join("-");
};

const getCachedRoles = (skills) => {
  const key = setCacheKey(skills);
  return roleCache[key] || null;
};

const setCachedRoles = (skills, roles) => {
  const key = setCacheKey(skills);
  roleCache[key] = roles;
  logger.info("[JD Engine]", "roles cached", { skillCount: skills.length });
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
            maxOutputTokens: 300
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

      logger.info("[JD Engine]", "gemini response received", { attempt: attempt + 1 });
      return text;
    } catch (error) {
      lastError = error;
      logger.warn("[JD Engine]", "gemini request failed", {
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

  throw lastError || new Error("Gemini request failed");
};

const safeGenerate = async ({ prompt, fallbackText, context }) => {
  if (!GEMINI_API_KEY) {
    logger.debug("[JD Engine]", "gemini fallback mode enabled", { context });
    return { text: fallbackText, source: "fallback" };
  }

  try {
    const responseText = await requestGemini(prompt);
    return { text: cleanText(responseText) || fallbackText, source: "gemini" };
  } catch (error) {
    logger.warn("[JD Engine]", "gemini failed, using fallback", {
      context,
      message: error?.message || "Unknown error"
    });
    return { text: fallbackText, source: "fallback" };
  }
};

// ============= INDUSTRY DETECTION =============

export const detectIndustry = async (skills = []) => {
  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s || "").trim()).filter(Boolean)
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (!normalizedSkills.length) {
    return { industry: "General", confidence: 0.5, type: "general" };
  }

  const prompt = `Analyze these professional skills and identify the industry/domain.
Return ONLY: one industry name and a confidence score (0.0-1.0).
Format: "Industry Name | 0.85"

Skills: ${normalizedSkills.join(", ")}`;

  const fallbackIndustry = "Professional Services";
  const result = await safeGenerate({
    prompt,
    fallbackText: `${fallbackIndustry} | 0.70`,
    context: "detectIndustry"
  });

  const parts = result.text.split("|");
  const industriyName = cleanText(parts[0]) || fallbackIndustry;
  const confidence = parseFloat(cleanText(parts[1])) || 0.7;

  // Determine type
  let type = "general";
  const joined = normalizedSkills.join(" ").toLowerCase();
  if (
    joined.includes("python") ||
    joined.includes("react") ||
    joined.includes("java") ||
    joined.includes("javascript") ||
    joined.includes("typescript") ||
    joined.includes("sql") ||
    joined.includes("api") ||
    joined.includes("node")
  ) {
    type = "it";
  } else if (
    joined.includes("writing") ||
    joined.includes("content") ||
    joined.includes("copywriting") ||
    joined.includes("design")
  ) {
    type = "creative";
  } else if (
    joined.includes("communication") ||
    joined.includes("public speaking") ||
    joined.includes("speaking") ||
    joined.includes("presentation") ||
    joined.includes("interpersonal")
  ) {
    type = "communication";
  } else if (
    joined.includes("sales") ||
    joined.includes("marketing") ||
    joined.includes("crm") ||
    joined.includes("business") ||
    joined.includes("management")
  ) {
    type = "business";
  }

  logger.info("[JD Engine]", "industry detected", {
    industry: industriyName,
    confidence,
    type
  });

  return {
    industry: industriyName,
    confidence: Math.min(1, Math.max(0, confidence)),
    type
  };
};

// ============= SKILL CLUSTERING =============

export const clusterSkills = async (skills = []) => {
  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s || "").trim()).filter(Boolean)
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (!normalizedSkills.length) {
    return [];
  }

  const clusters = [];
  const usedSkills = new Set();

  // Match against predefined clusters
  Object.entries(SKILL_CLUSTERS).forEach(([clusterName, clusterData]) => {
    const matchedSkills = normalizedSkills.filter((skill) => {
      const skillLower = skill.toLowerCase();
      return (
        clusterData.keywords.some((keyword) => skillLower.includes(keyword)) &&
        !usedSkills.has(skill)
      );
    });

    if (matchedSkills.length > 0) {
      matchedSkills.forEach((skill) => usedSkills.add(skill));
      clusters.push({
        cluster: clusterName,
        skills: matchedSkills,
        count: matchedSkills.length
      });
    }
  });

  // Remaining unmatched skills go to "Other"
  const unmatchedSkills = normalizedSkills.filter((skill) => !usedSkills.has(skill));
  if (unmatchedSkills.length > 0) {
    clusters.push({
      cluster: "Other Professional Skills",
      skills: unmatchedSkills,
      count: unmatchedSkills.length
    });
  }

  logger.info("[JD Engine]", "skills clustered", { clusterCount: clusters.length });
  return clusters;
};

// ============= JOB ROLE GENERATION WITH GEMINI =============

export const generateJobRoles = async (skills = [], industry = "General") => {
  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s || "").trim()).filter(Boolean)
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  if (!normalizedSkills.length) {
    return {
      roles: ["Professional", "Specialist", "Consultant"],
      source: "fallback",
      cached: false
    };
  }

  // Check cache first
  const cached = getCachedRoles(normalizedSkills);
  if (cached) {
    logger.info("[JD Engine]", "roles retrieved from cache", { skillCount: normalizedSkills.length });
    return { ...cached, cached: true };
  }

  const prompt = `You are a professional recruiter. A candidate has the following skills.
Your task is to suggest realistic job titles that DIRECTLY match these skills.

Candidate skills: ${normalizedSkills.join(", ")}

Rules:
- Generate EXACTLY 5 job titles
- Every title must directly require one or more of the listed skills
- Do NOT suggest roles that need skills not listed (e.g. don't suggest "Data Scientist" if python is not listed)
- Prioritize the most specific match first (e.g. "React Developer" before "Frontend Developer")
- Use real job titles that appear in actual job listings
- Mix seniority naturally: include 1-2 junior, 2-3 mid-level titles
- One title per line, no numbering, no explanations

Examples:
- Skills: css, html, javascript -> Web Developer, Frontend Developer, UI Developer, HTML/CSS Developer, Junior Web Developer
- Skills: writing, seo -> Content Writer, SEO Writer, Copywriter, Content Strategist, Blog Writer
- Skills: sales, crm -> Sales Executive, CRM Specialist, Account Manager, Inside Sales Representative, Sales Associate

Now generate 5 job titles for the skills: ${normalizedSkills.join(", ")}`;

  // Skill-aware fallback that checks all skills with case-insensitive matching.
  let fallbackRoles = [];
  normalizedSkills.forEach((skill) => {
    const capitalizedSkill = skill.charAt(0).toUpperCase() + skill.slice(1);
    const mapped = LOCAL_ROLE_MAPPINGS[capitalizedSkill]
      || LOCAL_ROLE_MAPPINGS[skill]
      || LOCAL_ROLE_MAPPINGS[skill.toLowerCase()]
      || [];
    fallbackRoles.push(...mapped);
  });
  fallbackRoles = [...new Set(fallbackRoles)].slice(0, 8);

  if (!fallbackRoles.length) {
    normalizedSkills.forEach((skill) => {
      const capitalizedSkill = skill.charAt(0).toUpperCase() + skill.slice(1);
      const mapped = LOCAL_ROLE_MAPPINGS[capitalizedSkill]
        || LOCAL_ROLE_MAPPINGS[skill.toLowerCase()]
        || [];
      fallbackRoles.push(...mapped);
    });
    fallbackRoles = [...new Set(fallbackRoles)].slice(0, 5);
  }

  if (!fallbackRoles.length) {
    fallbackRoles = normalizedSkills.slice(0, 3).map((s) => {
      const cap = s.charAt(0).toUpperCase() + s.slice(1);
      return `${cap} Specialist`;
    });
    if (!fallbackRoles.length) {
      fallbackRoles = ["Professional Specialist", "Industry Consultant", "Domain Expert"];
    }
  }

  const result = await safeGenerate({
    prompt,
    fallbackText: fallbackRoles.join("\n"),
    context: "generateJobRoles"
  });

  const roles = result.text
    .split("\n")
    .map((line) => cleanText(line.replace(/^[-*\d+.)\s]+/, "")))
    .filter(Boolean)
    .slice(0, 8);

  const finalRoles = roles.length ? roles : fallbackRoles;

  // Cache the result
  setCachedRoles(normalizedSkills, {
    roles: finalRoles,
    source: result.source,
    cached: false
  });

  logger.info("[JD Engine]", `roles generated (${result.source})`, { count: finalRoles.length });

  return {
    roles: finalRoles,
    source: result.source,
    cached: false
  };
};
// ============= JD FALLBACK HELPERS =============

const buildFallbackPurpose = ({ role, industry, skills }) => {
  const topSkills = (skills || []).slice(0, 3).join(", ");
  return `We are looking for a skilled ${role} to join our ${industry} team. `
    + `You will apply your expertise in ${topSkills || "your field"} to deliver high-quality outcomes. `
    + `The ideal candidate is passionate, detail-oriented, and thrives in a collaborative environment.`;
};

const buildFallbackResponsibilities = (skills = [], role = "Professional") => {
  const topSkills = skills.slice(0, 2).join(" and ");
  return [
    `Apply ${topSkills || "core professional"} skills to deliver quality work`,
    `Collaborate with team members to plan and execute projects`,
    `Communicate progress and results clearly to stakeholders`,
    `Continuously improve your approach based on feedback`,
    `Contribute to documentation and knowledge sharing`
  ];
};

const buildRequirements = (skills = [], experienceLevel = "Mid-Level", industry = "General") => {
  const skillsText = skills.slice(0, 5).length > 0 ? skills.slice(0, 5).join(", ") : "listed skills";
  const yearsRange = experienceLevel === "Entry Level" ? "0-2" : experienceLevel === "Senior" ? "5+" : "2-5";
  return [
    `Proven experience as a ${industry} professional or similar role`,
    `Strong proficiency in: ${skillsText}`,
    `${yearsRange} years of relevant experience`,
    `Excellent communication and interpersonal skills`,
    `Ability to work independently and as part of a team`,
    `Strong problem-solving and analytical mindset`,
    `Passion for continuous learning and improvement`
  ];
};

// ============= JOB DESCRIPTION CREATION =============

export const createJobDescription = async ({
  skills = [],
  role = "Professional",
  experience = "Not specified"
} = {}) => {
  const normalizedSkills = Array.isArray(skills)
    ? skills.map((s) => String(s || "").trim()).filter(Boolean)
    : String(skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

  // Get industry
  const industryData = await detectIndustry(normalizedSkills);

  // Get clusters
  const clusters = await clusterSkills(normalizedSkills);

  // Build interview focus based on role and skills
  const interviewFocus = normalizedSkills.slice(0, 5).map((skill) => {
    return `${skill} proficiency and practical application`;
  });

  // Add role-specific focus
  if (role) {
    interviewFocus.push(`Experience with ${role} responsibilities`);
  }

  // Add cluster-specific focus
  if (clusters.length > 0) {
    const topCluster = clusters[0];
    interviewFocus.push(`${topCluster.cluster} expertise`);
  }

  // Determine experience level
  const expString = String(experience || "").toLowerCase();
  let experienceLevel = "Mid-Level";
  if (expString.includes("entry") || expString.includes("junior") || expString.includes("fresher")) {
    experienceLevel = "Entry Level";
  } else if (expString.includes("senior") || expString.includes("lead") || expString.includes("5+") || expString.includes("10")) {
    experienceLevel = "Senior";
  }

  const jd = {
    industry: industryData.industry,
    industryType: industryData.type,
    industryConfidence: industryData.confidence,
    cluster: clusters[0]?.cluster || "General Professional",
    skills: normalizedSkills,
    role: role || "Professional",
    experienceLevel,
    interviewFocus: interviewFocus.slice(0, 6), // Top 6 focus areas
    clusters: clusters,
    generatedAt: new Date().toISOString()
  };

  // Call Gemini to generate professional JD sections.
  try {
    const normalizedByEngine = normalizeSkills(normalizedSkills);
    const normalizedForJd = normalizedByEngine.length
      ? normalizedByEngine
      : normalizedSkills.map((s) => ({
          skill: s,
          skillLower: s.toLowerCase().trim(),
          category: "other"
        }));

    const generatedContent = await generateJD({
      jobTitle: jd.role,
      normalizedSkills: normalizedForJd,
      industry: jd.industry,
      experience
    });

    jd.jobTitle = generatedContent.jobTitle || jd.role;
    jd.jobSummary = generatedContent.jobSummary || generatedContent.purpose || buildFallbackPurpose(jd);
    jd.companyOverview = generatedContent.companyOverview
      || `We are a growing ${jd.industry} organization focused on collaboration, innovation, and measurable impact.`;
    jd.purpose = generatedContent.purpose || buildFallbackPurpose(jd);
    jd.responsibilities = generatedContent.responsibilities?.length
      ? generatedContent.responsibilities
      : buildFallbackResponsibilities(normalizedSkills, jd.role);
    jd.minimumRequirements = generatedContent.minimumRequirements?.length
      ? generatedContent.minimumRequirements
      : generatedContent.requirements?.length
        ? generatedContent.requirements
        : buildRequirements(normalizedSkills, jd.experienceLevel, jd.industry);
    jd.preferredQualifications = generatedContent.preferredQualifications?.length
      ? generatedContent.preferredQualifications
      : [
          `Experience in the ${jd.industry} domain`,
          "Strong collaboration and communication practices",
          "Track record of consistent delivery"
        ];
    jd.workingConditions = generatedContent.workingConditions
      || "Hybrid work model with flexibility based on team and project requirements.";
    jd.salaryAndBenefits = generatedContent.salaryAndBenefits
      || "Compensation aligned with experience, plus health benefits and learning support.";
    jd.callToAction = generatedContent.callToAction
      || "Apply with your resume and a short summary of relevant project experience.";
    jd.requirements = generatedContent.requirements?.length
      ? generatedContent.requirements
      : buildRequirements(normalizedSkills, jd.experienceLevel, jd.industry);
    jd.jdSource = generatedContent.source || "gemini";
  } catch (e) {
    logger.warn("[JD Engine]", "generateJD failed, using fallback purpose/responsibilities");
    jd.jobTitle = jd.role;
    jd.jobSummary = buildFallbackPurpose(jd);
    jd.companyOverview = `We are a growing ${jd.industry} organization focused on collaboration, innovation, and measurable impact.`;
    jd.purpose = buildFallbackPurpose(jd);
    jd.responsibilities = buildFallbackResponsibilities(normalizedSkills, jd.role);
    jd.minimumRequirements = buildRequirements(normalizedSkills, jd.experienceLevel, jd.industry);
    jd.preferredQualifications = [
      `Experience in the ${jd.industry} domain`,
      "Strong collaboration and communication practices",
      "Track record of consistent delivery"
    ];
    jd.workingConditions = "Hybrid work model with flexibility based on team and project requirements.";
    jd.salaryAndBenefits = "Compensation aligned with experience, plus health benefits and learning support.";
    jd.callToAction = "Apply with your resume and a short summary of relevant project experience.";
    jd.requirements = buildRequirements(normalizedSkills, jd.experienceLevel, jd.industry);
    jd.jdSource = "fallback";
  }

  logger.info("[JD Engine]", "jd created", {
    role: jd.role,
    industry: jd.industry,
    skillCount: normalizedSkills.length,
    hasContent: !!(jd.purpose && jd.responsibilities?.length)
  });

  return jd;
};

// ============= PUBLIC API =============

export const generateCompleteJD = async ({
  skills = [],
  role = null,
  experience = "Not specified"
} = {}) => {
  logger.info("[JD Engine]", "jd generation started", { skillCount: skills.length });

  try {
    // Step 1: Detect industry
    logger.debug("[JD Engine]", "detecting industry...");
    const industryData = await detectIndustry(skills);

    // Step 2: Cluster skills
    logger.debug("[JD Engine]", "clustering skills...");
    const clusters = await clusterSkills(skills);

    // Step 3: Generate roles
    logger.debug("[JD Engine]", "generating role suggestions...");
    const rolesData = await generateJobRoles(skills, industryData.industry);

    // Step 4: Create full JD
    logger.debug("[JD Engine]", "creating job description...");
    const jd = await createJobDescription({
      skills,
      role: role || rolesData.roles[0],
      experience
    });

    logger.info("[JD Engine]", "jd generation completed successfully");

    return {
      jd,
      industry: industryData,
      clusters,
      suggestedRoles: rolesData.roles,
      rolesSource: rolesData.source
    };
  } catch (error) {
    logger.error("[JD Engine]", "jd generation failed", {
      message: error?.message || "Unknown error"
    });
    throw error;
  }
};

// ============= UTILITY: CLEAR CACHE =============

export const clearRoleCache = () => {
  roleCache = {};
  logger.info("[JD Engine]", "role cache cleared");
};

export const getRoleCacheStats = () => {
  return {
    cachedKeys: Object.keys(roleCache).length,
    totalCacheSize: Object.keys(roleCache).reduce(
      (sum, key) => sum + (roleCache[key]?.roles?.length || 0),
      0
    )
  };
};

