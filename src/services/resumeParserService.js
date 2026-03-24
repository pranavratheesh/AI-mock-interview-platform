// ============================================================================
// RESUME PDF PARSER - extracts skills, role, experience from uploaded PDF
// Uses pdf.js (cdnjs) loaded dynamically - no install required
// ============================================================================

const SKILL_PATTERNS = [
  // Programming languages
  "python", "javascript", "java", "typescript", "c\\+\\+", "c#", "go", "ruby",
  "php", "rust", "swift", "kotlin", "perl", "scala", "r",
  // Frontend
  "react", "angular", "vue", "html", "css", "tailwind", "bootstrap", "sass",
  "next\\.js", "nuxt", "svelte",
  // Backend
  "node", "express", "django", "flask", "fastapi", "spring", "laravel",
  "asp\\.net", "rails",
  // Database
  "sql", "mysql", "postgres", "mongodb", "firebase", "redis", "elasticsearch",
  "dynamodb", "cassandra",
  // DevOps / Cloud
  "docker", "kubernetes", "aws", "azure", "gcp", "jenkins", "terraform",
  "ansible", "ci/cd", "github actions",
  // Data / ML
  "machine learning", "tensorflow", "pytorch", "pandas", "numpy", "sklearn",
  "data science", "power bi", "tableau",
  // Design
  "figma", "adobe", "photoshop", "illustrator", "ui design", "ux design",
  // Business / Soft
  "sales", "marketing", "seo", "writing", "communication", "leadership",
  "project management", "agile", "scrum", "excel", "accounting", "finance",
  "hr", "recruitment", "customer service"
];

const EXPERIENCE_PATTERNS = [
  /(\d+)\+?\s*years?\s+(?:of\s+)?(?:experience|exp)/i,
  /experience\s*(?:of|:)?\s*(\d+)\+?\s*years?/i,
  /(\d+)\+?\s*yrs?\s+(?:of\s+)?(?:experience|exp)/i
];

const ROLE_PATTERNS = [
  /(?:current|present|working as|position|title|role)[:\s]+([A-Za-z\s]+(?:Developer|Engineer|Designer|Manager|Analyst|Specialist|Consultant|Lead|Architect))/i,
  /([A-Za-z\s]+(?:Developer|Engineer|Designer|Manager|Analyst|Specialist|Consultant|Lead|Architect))\s+(?:at|@|\|)/i
];

/**
 * Load pdf.js from CDN dynamically (no npm install needed)
 */
const loadPdfJs = async () => {
  if (window.pdfjsLib) return window.pdfjsLib;

  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc =
        "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error("Failed to load pdf.js"));
    document.head.appendChild(script);
  });
};

/**
 * Extract plain text from a PDF File object
 * @param {File} file
 * @returns {Promise<string>}
 */
export const extractTextFromPdf = async (file) => {
  const pdfjsLib = await loadPdfJs();

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

  const textPages = [];
  for (let i = 1; i <= pdf.numPages; i += 1) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const pageText = content.items.map((item) => item.str).join(" ");
    textPages.push(pageText);
  }

  return textPages.join("\n");
};

/**
 * Parse extracted text to find skills, experience, and role
 * @param {string} text
 * @returns {{ skills: string[], experience: string, suggestedRole: string }}
 */
export const parseResumeText = (text = "") => {
  const lower = text.toLowerCase();

  // Skill extraction
  const foundSkills = [];
  for (const pattern of SKILL_PATTERNS) {
    const regex = new RegExp(`\\b${pattern}\\b`, "i");
    if (regex.test(lower)) {
      const displayName = pattern
        .replace(/\\\+\\\+/, "++")
        .replace(/\\\./g, ".")
        .replace(/\\b/g, "")
        .split(" ")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
      foundSkills.push(displayName);
    }
  }

  // Deduplicate and limit to 12
  const uniqueSkills = [...new Set(foundSkills)].slice(0, 12);

  // Experience extraction
  let experience = "";
  for (const pattern of EXPERIENCE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      experience = match[1];
      break;
    }
  }

  // Role extraction
  let suggestedRole = "";
  for (const pattern of ROLE_PATTERNS) {
    const match = text.match(pattern);
    if (match) {
      suggestedRole = match[1].trim().replace(/\s+/g, " ");
      break;
    }
  }

  return {
    skills: uniqueSkills,
    experience: experience || "",
    suggestedRole: suggestedRole || ""
  };
};

/**
 * Full pipeline: PDF File -> parsed resume data
 * @param {File} file
 * @returns {Promise<{ skills: string[], experience: string, suggestedRole: string, rawText: string }>}
 */
export const parseResumePdf = async (file) => {
  if (!file || file.type !== "application/pdf") {
    throw new Error("Please upload a valid PDF file.");
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error("PDF file must be under 10MB.");
  }

  const rawText = await extractTextFromPdf(file);
  const parsed = parseResumeText(rawText);

  return { ...parsed, rawText };
};
