// ============================================================================
// PISTON API — Real code execution for Python, JavaScript, Java, C++, and more
// ============================================================================

const PISTON_EXECUTE = "https://emkc.org/api/v2/piston/execute";
const PISTON_RUNTIMES = "https://emkc.org/api/v2/piston/runtimes";

let cachedRuntimes = null;

const fetchRuntimes = async () => {
  if (cachedRuntimes) return cachedRuntimes;

  try {
    const response = await fetch(PISTON_RUNTIMES);
    if (!response.ok) {
      throw new Error("Runtimes fetch failed");
    }
    cachedRuntimes = await response.json();
    return cachedRuntimes;
  } catch {
    return [];
  }
};

const getVersion = async (pistonLang) => {
  const runtimes = await fetchRuntimes();
  const match = runtimes
    .filter((runtime) =>
      runtime.language.toLowerCase() === pistonLang ||
      (runtime.aliases || []).includes(pistonLang)
    )
    .sort((a, b) => b.version.localeCompare(a.version, undefined, { numeric: true }))[0];
  return match?.version || null;
};

const LANG_MAP = {
  python: "python3",
  python3: "python3",
  javascript: "javascript",
  js: "javascript",
  java: "java",
  "c++": "cpp",
  cpp: "cpp",
  c: "c",
  typescript: "typescript",
  ts: "typescript",
  go: "go",
  ruby: "ruby",
  php: "php",
  rust: "rust",
  swift: "swift",
  kotlin: "kotlin",
  csharp: "csharp",
  "c#": "csharp",
  perl: "perl"
};

const EXT_MAP = {
  python3: "py",
  javascript: "js",
  java: "java",
  cpp: "cpp",
  c: "c",
  go: "go",
  ruby: "rb",
  php: "php",
  rust: "rs",
  typescript: "ts",
  csharp: "cs",
  swift: "swift",
  kotlin: "kt",
  perl: "pl"
};

export const runCode = async (language, code, stdin = "") => {
  const normalizedInput = String(language || "").toLowerCase();
  const pistonLang = LANG_MAP[normalizedInput] || normalizedInput;
  const version = await getVersion(pistonLang);

  if (!version) {
    throw new Error(`No runtime found for language: ${language}`);
  }

  const ext = EXT_MAP[pistonLang] || "txt";
  const response = await fetch(PISTON_EXECUTE, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: pistonLang,
      version,
      files: [{ name: `main.${ext}`, content: code }],
      args: [],
      stdin: stdin || ""
    })
  });

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error("Failed to parse Piston API response");
  }

  if (!response.ok) {
    throw new Error(data?.message || "Piston execution failed");
  }

  const run = data.run || data.compile || data;
  const output = run.output || run.stdout || "";
  const stderr = run.stderr || "";
  const stdout = run.stdout || run.output || "";

  return {
    output,
    stdout,
    stderr,
    language: data.language || pistonLang,
    status: data.code ?? (stderr ? 1 : 0),
    raw: data
  };
};

export const getSupportedLanguages = async () => {
  const runtimes = await fetchRuntimes();
  return [...new Set(runtimes.map((runtime) => runtime.language))].sort();
};
