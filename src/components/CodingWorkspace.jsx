import { useEffect, useMemo, useState } from "react";
import Editor from "@monaco-editor/react";
import { runCode as executeCode } from "../services/codeExecutionService";

const DEFAULT_SNIPPETS = {
  javascript: `function solve(input) {\n  // Write your solution here\n  return input;\n}\n\nconsole.log(solve("test"));`,
  python: `def solve(input_value):\n    # Write your solution here\n    return input_value\n\nprint(solve("test"))`,
  java: `public class Main {\n    public static void main(String[] args) {\n        // Write your solution here\n        System.out.println("test");\n    }\n}`,
  typescript: `function solve(input: string): string {\n  // Write your solution here\n  return input;\n}\n\nconsole.log(solve("test"));`,
  cpp: `#include <iostream>\nusing namespace std;\n\nint main() {\n    // Write your solution here\n    cout << "test" << endl;\n    return 0;\n}`,
  c: `#include <stdio.h>\n\nint main() {\n    // Write your solution here\n    printf("test\\n");\n    return 0;\n}`,
  go: `package main\n\nimport "fmt"\n\nfunc main() {\n    // Write your solution here\n    fmt.Println("test")\n}`,
  ruby: `# Write your solution here\nputs "test"`,
  php: `<?php\n// Write your solution here\necho "test\\n";`,
  rust: `fn main() {\n    // Write your solution here\n    println!(\"test\");\n}`,
  swift: `import Foundation\n\n// Write your solution here\nprint("test")`,
  kotlin: `fun main() {\n    // Write your solution here\n    println("test")\n}`,
  csharp: `using System;\n\nclass Program {\n    static void Main() {\n        // Write your solution here\n        Console.WriteLine("test");\n    }\n}`,
  perl: `# Write your solution here\nprint "test\\n";`
};

const mapEditorLanguage = (language) => {
  const normalized = String(language || "").toLowerCase();
  if (normalized === "python" || normalized === "python3") {
    return "python";
  }
  if (normalized === "java") {
    return "java";
  }
  if (normalized === "typescript" || normalized === "ts") {
    return "typescript";
  }
  if (normalized === "c++" || normalized === "cpp") {
    return "cpp";
  }
  if (normalized === "c") {
    return "c";
  }
  if (normalized === "c#" || normalized === "csharp") {
    return "csharp";
  }
  if (normalized === "go") {
    return "go";
  }
  if (normalized === "ruby") {
    return "ruby";
  }
  if (normalized === "php") {
    return "php";
  }
  if (normalized === "rust") {
    return "rust";
  }
  if (normalized === "swift") {
    return "swift";
  }
  if (normalized === "kotlin") {
    return "kotlin";
  }
  if (normalized === "perl") {
    return "perl";
  }
  return "javascript";
};

const getSnippetForLanguage = (language) => {
  const normalized = mapEditorLanguage(language);
  return DEFAULT_SNIPPETS[normalized] || DEFAULT_SNIPPETS.javascript;
};

export default function CodingWorkspace({
  question,
  onSubmit,
  defaultLanguage = "javascript",
  requireApproachFirst = false,
  onApproachSubmit = null
}) {
  const initialLanguage = mapEditorLanguage(defaultLanguage);
  const [language, setLanguage] = useState(initialLanguage);
  const [code, setCode] = useState(getSnippetForLanguage(initialLanguage));
  const [runOutput, setRunOutput] = useState("");
  const [isRunning, setIsRunning] = useState(false);

  const [approachPhase, setApproachPhase] = useState(requireApproachFirst);
  const [approach, setApproach] = useState("");
  const [approachSubmitted, setApproachSubmitted] = useState(false);

  const editorLanguage = useMemo(() => mapEditorLanguage(language), [language]);

  useEffect(() => {
    const nextLanguage = mapEditorLanguage(defaultLanguage);
    setLanguage(nextLanguage);
    setCode(getSnippetForLanguage(nextLanguage));
    setRunOutput("");

    // Reset approach gate when switching turns
    setApproachPhase(requireApproachFirst);
    setApproach("");
    setApproachSubmitted(false);
  }, [defaultLanguage, question, requireApproachFirst]);

  const handleLanguageChange = (event) => {
    const nextLanguage = mapEditorLanguage(event.target.value);
    setLanguage(nextLanguage);
    setCode(getSnippetForLanguage(nextLanguage));
    setRunOutput("");
  };

  const runCode = async () => {
    setIsRunning(true);
    setRunOutput("Running your code...");
    try {
      const result = await executeCode(language, code);
      if (result.stderr && result.stderr.trim()) {
        setRunOutput(`Error:\n${result.stderr}${result.stdout ? `\n\nOutput:\n${result.stdout}` : ""}`);
      } else {
        setRunOutput(result.output || result.stdout || "No output returned.");
      }
    } catch (error) {
      setRunOutput(`Execution error: ${error.message}`);
    } finally {
      setIsRunning(false);
    }
  };

  const submitCode = () => {
    onSubmit?.({
      language,
      code,
      output: runOutput || "No run output."
    });
  };

  return (
    <section className="coding-card">
      <style>{`
        .approach-gate {
          background: var(--bg-elevated);
          border: 1px solid var(--border-gold);
          border-radius: var(--radius-md);
          padding: 20px;
          margin-bottom: 16px;
          display: flex;
          flex-direction: column;
          gap: 12px;
        }
        .approach-gate-header { display: flex; flex-direction: column; gap: 6px; }
        .approach-badge {
          display: inline-block; font-size: 11px; font-weight: 700;
          color: var(--gold); text-transform: uppercase; letter-spacing: .06em;
          background: var(--gold-bg); padding: 2px 10px;
          border-radius: 20px; width: fit-content;
        }
        .approach-gate h4 {
          font-family: var(--font-display); font-size: 15px;
          font-weight: 700; color: var(--text-primary); margin: 0;
        }
        .approach-textarea {
          width: 100%; min-height: 120px; padding: 12px 14px;
          background: var(--bg-secondary); border: 1px solid var(--border);
          border-radius: var(--radius-md); color: var(--text-primary);
          font-family: var(--font-body); font-size: 13px; line-height: 1.6;
          resize: vertical;
        }
        .approach-textarea:focus { border-color: var(--border-gold); outline: none; }
      `}</style>

      <h3>Coding Question</h3>
      <p className="muted small">{question}</p>

      <div className="row">
        <label className="small">
          Language
          <select value={language} onChange={handleLanguageChange}>
            <option value="javascript">JavaScript</option>
            <option value="python">Python</option>
            <option value="java">Java</option>
            <option value="typescript">TypeScript</option>
            <option value="cpp">C++</option>
            <option value="c">C</option>
            <option value="go">Go</option>
            <option value="ruby">Ruby</option>
            <option value="php">PHP</option>
            <option value="rust">Rust</option>
            <option value="swift">Swift</option>
            <option value="kotlin">Kotlin</option>
            <option value="csharp">C#</option>
            <option value="perl">Perl</option>
          </select>
        </label>
      </div>

      {/* Approach-first gate */}
      {approachPhase && !approachSubmitted ? (
        <div className="approach-gate">
          <div className="approach-gate-header">
            <span className="approach-badge">Step 1 of 2</span>
            <h4>Explain your approach before coding</h4>
            <p className="muted small">
              Describe your algorithm, the data structure you would use, and the
              expected time complexity. The interviewer will review this before you code.
            </p>
          </div>
          <textarea
            className="approach-textarea"
            value={approach}
            onChange={(e) => setApproach(e.target.value)}
            placeholder="Example: I would use a hash map to store... The time complexity would be O(n) because..."
            rows={5}
          />
          <div className="row" style={{ marginTop: "10px", gap: "10px" }}>
            <span className="muted small">
              {approach.trim().split(/\s+/).filter(Boolean).length} words
            </span>
            <button
              type="button"
              className="btn btn-primary"
              disabled={approach.trim().length < 20}
              onClick={() => {
                setApproachSubmitted(true);
                setApproachPhase(false);
                if (typeof onApproachSubmit === "function") {
                  onApproachSubmit(approach.trim());
                }
              }}
            >
              Submit Approach → Start Coding
            </button>
          </div>
        </div>
      ) : null}

      {/* Show coding editor only after approach is submitted (or if approach not required) */}
      {(!approachPhase || approachSubmitted) && (
        <>
          <div className="editor-wrap">
            <Editor
              height="280px"
              language={editorLanguage}
              value={code}
              onChange={(value) => setCode(value || "")}
              theme="vs-dark"
              options={{
                fontSize: 13,
                minimap: { enabled: false },
                wordWrap: "on",
                scrollBeyondLastLine: false
              }}
            />
          </div>

          <div className="row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={runCode}
              disabled={isRunning}
            >
              {isRunning ? "Running..." : "Run"}
            </button>
            <button type="button" className="btn btn-primary" onClick={submitCode}>
              Submit Code
            </button>
          </div>

          {runOutput ? <pre className="run-output">{runOutput}</pre> : null}
        </>
      )}
    </section>
  );
}
