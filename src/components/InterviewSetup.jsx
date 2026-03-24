import { useEffect, useMemo, useState } from "react";
import { INTERVIEWER_PERSONAS, suggestJobRoles } from "../services/geminiService";
import {
  addAdminQuestion,
  getAllAdminQuestions
} from "../services/questionBankService";
import { generateCompleteJD } from "../services/jdGenerationService";
import { parseResumePdf } from "../services/resumeParserService";
import "../styles/InterviewSetup.css";

const DURATION_OPTIONS = [15, 30, 45, 60];
const ADMIN_TYPES = ["technical", "mcq", "coding", "logical", "skill"];

const parseSkills = (value) =>
  String(value || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

const isValidEmail = (email) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || "").trim());

export default function InterviewSetup({ defaultValue, onBack, onNext }) {
  const [form, setForm] = useState({
    fullName: defaultValue?.fullName || "",
    email: defaultValue?.email || "",
    role: defaultValue?.role || "",
    experience: defaultValue?.experience || "",
    durationMinutes: Number(defaultValue?.durationMinutes || 15),
    persona: defaultValue?.persona || "hr"
  });

  const [skills, setSkills] = useState(
    Array.isArray(defaultValue?.skillsList)
      ? defaultValue.skillsList
      : parseSkills(defaultValue?.skills)
  );
  const [resumeFile, setResumeFile] = useState(null);
  const [resumeParsing, setResumeParsing] = useState(false);
  const [resumeParseError, setResumeParseError] = useState("");
  const [resumeParsed, setResumeParsed] = useState(false);
  const [skillInput, setSkillInput] = useState("");
  const [roleSuggestions, setRoleSuggestions] = useState([]);
  const [loadingRoles, setLoadingRoles] = useState(false);

  const [adminQuestionText, setAdminQuestionText] = useState("");
  const [adminQuestionType, setAdminQuestionType] = useState("technical");
  const [adminQuestions, setAdminQuestions] = useState([]);
  const [error, setError] = useState("");

  const [industryData, setIndustryData] = useState(null);
  const [skillClusters, setSkillClusters] = useState([]);
  const [jdObject, setJdObject] = useState(null);
  const [loadingJD, setLoadingJD] = useState(false);
  const [showJDSummary, setShowJDSummary] = useState(false);

  useEffect(() => {
    let mounted = true;

    const loadQuestions = async () => {
      const questions = await getAllAdminQuestions();
      if (mounted) {
        setAdminQuestions(questions);
      }
    };

    loadQuestions();

    return () => {
      mounted = false;
    };
  }, []);

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const addSkillTag = (rawValue) => {
    const normalized = String(rawValue || "").trim();
    if (!normalized) {
      return;
    }

    setSkills((prev) => {
      if (prev.some((skill) => skill.toLowerCase() === normalized.toLowerCase())) {
        return prev;
      }
      return [...prev, normalized];
    });
  };

  const removeSkillTag = (skillToRemove) => {
    setSkills((prev) => prev.filter((skill) => skill !== skillToRemove));
  };

  const handleSkillInputKeyDown = (event) => {
    if (event.key === "Enter" || event.key === ",") {
      event.preventDefault();
      addSkillTag(skillInput);
      setSkillInput("");
    }
  };

  const handleSkillBlur = () => {
    if (skillInput.trim()) {
      addSkillTag(skillInput);
      setSkillInput("");
    }
  };

  const handleResumeUpload = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setResumeFile(file);
    setResumeParsing(true);
    setResumeParseError("");
    setResumeParsed(false);

    try {
      const result = await parseResumePdf(file);

      if (result.skills.length > 0) {
        setSkills((prev) => {
          const existingLower = prev.map((skill) => skill.toLowerCase());
          const newSkills = result.skills.filter(
            (skill) => !existingLower.includes(skill.toLowerCase())
          );
          return [...prev, ...newSkills];
        });
      }

      if (result.experience && !form.experience) {
        setForm((prev) => ({ ...prev, experience: result.experience }));
      }

      if (result.suggestedRole && !form.role) {
        setForm((prev) => ({ ...prev, role: result.suggestedRole }));
      }

      setResumeParsed(true);
    } catch (err) {
      setResumeParseError(err?.message || "Failed to parse resume.");
    } finally {
      setResumeParsing(false);
    }
  };

  const handleSuggestRoles = async () => {
    if (!skills.length) {
      setError("Please add at least one skill before suggesting roles.");
      return;
    }

    setLoadingRoles(true);
    setError("");
    setRoleSuggestions([]);

    try {
      const roles = await suggestJobRoles({ skills });
      setRoleSuggestions(Array.isArray(roles) ? roles : []);

      if (!form.role && roles?.length) {
        setForm((prev) => ({ ...prev, role: roles[0] }));
      }
    } catch (err) {
      setError(`Failed to suggest roles: ${err?.message || "Unknown error"}`);
    } finally {
      setLoadingRoles(false);
    }
  };

  const handleCreateJD = async () => {
    if (!skills.length) {
      setError("Please add at least one skill before creating the JD.");
      return;
    }
    if (!form.role.trim()) {
      setError("Please select or enter a role before creating the JD.");
      return;
    }

    setLoadingJD(true);
    setError("");
    setShowJDSummary(false);

    try {
      const jdResult = await generateCompleteJD({
        skills,
        role: form.role,
        experience: form.experience || "Not specified"
      });

      setIndustryData(jdResult.industry || null);
      setSkillClusters(Array.isArray(jdResult.clusters) ? jdResult.clusters : []);
      setJdObject(jdResult.jd || null);
      setShowJDSummary(true);

      if (!roleSuggestions.length && Array.isArray(jdResult.suggestedRoles)) {
        setRoleSuggestions(jdResult.suggestedRoles);
      }
    } catch (err) {
      setError(`Failed to create JD: ${err?.message || "Unknown error"}`);
    } finally {
      setLoadingJD(false);
    }
  };

  const handleAddAdminQuestion = () => {
    const text = adminQuestionText.trim();
    if (!text) {
      return;
    }

    const nextQuestions = addAdminQuestion({
      text,
      type: adminQuestionType
    });
    setAdminQuestions((prev) => [...nextQuestions, ...prev]);
    setAdminQuestionText("");
    setAdminQuestionType("technical");
  };

  const dedupedAdminQuestions = useMemo(() => {
    const map = new Map();
    adminQuestions.forEach((question) => {
      if (!question?.text) {
        return;
      }
      const key = `${question.type}::${question.text.toLowerCase()}`;
      if (!map.has(key)) {
        map.set(key, question);
      }
    });
    return Array.from(map.values());
  }, [adminQuestions]);

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.fullName.trim()) {
      setError("Full name is required.");
      return;
    }
    if (!isValidEmail(form.email)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!skills.length) {
      setError("Please add at least one skill.");
      return;
    }
    if (!form.role.trim()) {
      setError("Please select or enter a role.");
      return;
    }

    setError("");
    const durationMinutes = Number(form.durationMinutes || 15);

    onNext?.({
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      role: form.role.trim(),
      experience: form.experience.trim() || "Not specified",
      persona: form.persona || "hr",
      skills: skills.join(", "),
      skillsList: skills,
      durationMinutes,
      durationSec: durationMinutes * 60,
      adminQuestions: dedupedAdminQuestions,
      jd: jdObject,
      jdText: jdObject
        ? [
            jdObject.jobSummary ? `Role Summary:\n${jdObject.jobSummary}` : "",
            jdObject.purpose ? `Role Purpose:\n${jdObject.purpose}` : "",
            jdObject.responsibilities?.length
              ? `Key Responsibilities:\n${jdObject.responsibilities.slice(0, 6).map((item) => `- ${item}`).join("\n")}`
              : "",
            jdObject.minimumRequirements?.length
              ? `Minimum Requirements:\n${jdObject.minimumRequirements.slice(0, 4).map((item) => `- ${item}`).join("\n")}`
              : jdObject.requirements?.length
                ? `Minimum Requirements:\n${jdObject.requirements.slice(0, 4).map((item) => `- ${item}`).join("\n")}`
                : ""
          ].filter(Boolean).join("\n\n").trim()
        : "",
      industry: industryData,
      clusters: skillClusters,
      industryType: industryData?.type || "general"
    });
  };

  return (
    <div className="setup-page">
      <div className="setup-container">
        <div className="setup-header">
          <div className="setup-step-badge">Step 2 of 3</div>
          <h1 className="setup-title">Interview Setup</h1>
          <p className="setup-subtitle">
            Add your skills, get role suggestions, and generate your job description.
          </p>
        </div>

        <form className="setup-form" onSubmit={handleSubmit} autoComplete="off">
          <div className="setup-row-2col">
            <div className="setup-field">
              <label className="setup-label">Full Name</label>
              <input
                className="setup-input"
                name="fullName"
                value={form.fullName}
                onChange={updateField}
                placeholder="Your full name"
                autoComplete="name"
              />
            </div>
            <div className="setup-field">
              <label className="setup-label">Email Address</label>
              <input
                className="setup-input"
                name="email"
                value={form.email}
                onChange={updateField}
                placeholder="you@example.com"
                autoComplete="email"
              />
            </div>
          </div>

          <div className="setup-field">
            <label className="setup-label">Your Skills</label>
            <p className="setup-hint">Type a skill and press Enter or comma to add it as a tag.</p>
            <div className="skill-tag-input-box">
              {skills.map((skill) => (
                <span key={skill} className="skill-tag-chip">
                  {skill}
                  <button
                    type="button"
                    className="skill-tag-remove"
                    onClick={() => removeSkillTag(skill)}
                  >
                    ×
                  </button>
                </span>
              ))}
              <input
                className="skill-tag-inline-input"
                value={skillInput}
                onChange={(event) => setSkillInput(event.target.value)}
                onKeyDown={handleSkillInputKeyDown}
                onBlur={handleSkillBlur}
                placeholder={skills.length ? "Add more..." : "e.g. React, Python, Public Speaking"}
                autoComplete="off"
                spellCheck={false}
              />
            </div>
          </div>

          <div className="setup-field">
            <label className="setup-label">
              Upload Resume (PDF) - Auto-fills skills, experience, and role
            </label>
            <div className="resume-upload-area">
              <input
                type="file"
                accept="application/pdf"
                id="resume-upload"
                style={{ display: "none" }}
                onChange={handleResumeUpload}
                disabled={resumeParsing}
              />
              <label
                htmlFor="resume-upload"
                className={`resume-upload-btn ${resumeParsing ? "loading" : ""} ${resumeParsed ? "success" : ""}`}
              >
                {resumeParsing
                  ? "Reading resume..."
                  : resumeParsed
                    ? `✓ Resume parsed - ${resumeFile?.name}`
                    : "Choose PDF resume"}
              </label>
              {resumeParseError && (
                <p className="setup-hint" style={{ color: "var(--red)", marginTop: "6px" }}>
                  {resumeParseError}
                </p>
              )}
              {resumeParsed && (
                <p className="setup-hint" style={{ color: "var(--green)", marginTop: "6px" }}>
                  Skills, experience, and role have been pre-filled from your resume. Review and adjust below.
                </p>
              )}
            </div>
          </div>

          <div className="setup-field" style={{ maxWidth: "280px" }}>
            <label className="setup-label">Experience</label>
            <input
              className="setup-input"
              name="experience"
              value={form.experience}
              onChange={updateField}
              placeholder="e.g. 2 years, Fresher, 5+ years"
              autoComplete="off"
            />
          </div>

          <div className="setup-action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleSuggestRoles}
              disabled={loadingRoles || !skills.length}
            >
              {loadingRoles ? "⏳ Analysing skills..." : "🔍 Suggest Job Roles"}
            </button>
            {loadingRoles && (
              <span className="setup-hint" style={{ margin: 0 }}>
                Gemini is analysing your skills...
              </span>
            )}
          </div>

          {roleSuggestions.length > 0 && (
            <div className="role-suggestion-area">
              <p className="setup-hint">Click a role to select it:</p>
              <div className="role-pill-grid">
                {roleSuggestions.map((role) => (
                  <button
                    key={role}
                    type="button"
                    className={`role-pill ${form.role === role ? "role-pill-active" : ""}`}
                    onClick={() => setForm((prev) => ({ ...prev, role }))}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="setup-field">
            <label className="setup-label">Job Role</label>
            <input
              className="setup-input"
              name="role"
              value={form.role}
              onChange={updateField}
              placeholder="Select from suggestions above or type a custom role"
              autoComplete="off"
            />
          </div>

          <div className="setup-action-row">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleCreateJD}
              disabled={loadingJD || !skills.length || !form.role.trim()}
            >
              {loadingJD ? "⏳ Generating JD..." : "📄 Create Job Description"}
            </button>
          </div>

          {showJDSummary && jdObject && (
            <div className="jd-card">
              <div className="jd-card-header">
                <h3 className="jd-card-title">{jdObject.jobTitle || form.role}</h3>
                <span className="jd-source-badge">
                  {jdObject.jdSource === "fallback" ? "Generated (Fallback)" : "AI Generated"}
                </span>
              </div>

              {jdObject.companyOverview && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">About the Company</h4>
                  <p className="jd-section-text">{jdObject.companyOverview}</p>
                </div>
              )}

              {(jdObject.jobSummary || jdObject.purpose) && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Job Summary</h4>
                  <p className="jd-section-text">{jdObject.jobSummary || jdObject.purpose}</p>
                </div>
              )}

              {jdObject.responsibilities?.length > 0 && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Key Responsibilities</h4>
                  <ul className="jd-bullet-list">
                    {jdObject.responsibilities.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {(jdObject.minimumRequirements || jdObject.requirements)?.length > 0 && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Minimum Requirements</h4>
                  <ul className="jd-bullet-list">
                    {(jdObject.minimumRequirements || jdObject.requirements).map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {jdObject.preferredQualifications?.length > 0 && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Preferred Qualifications</h4>
                  <ul className="jd-bullet-list">
                    {jdObject.preferredQualifications.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {jdObject.workingConditions && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Working Conditions</h4>
                  <p className="jd-section-text">{jdObject.workingConditions}</p>
                </div>
              )}

              {jdObject.salaryAndBenefits && (
                <div className="jd-section">
                  <h4 className="jd-section-heading">Salary and Benefits</h4>
                  <p className="jd-section-text">{jdObject.salaryAndBenefits}</p>
                </div>
              )}

              {jdObject.callToAction && (
                <div className="jd-section jd-section--cta">
                  <h4 className="jd-section-heading">How to Apply</h4>
                  <p className="jd-section-text">{jdObject.callToAction}</p>
                </div>
              )}

              {industryData?.industry && (
                <div className="jd-meta-row">
                  <span className="jd-meta-chip">{industryData.industry}</span>
                  {skillClusters.map((cluster) => (
                    <span key={cluster.cluster} className="jd-meta-chip">
                      {cluster.cluster}: {cluster.skills.join(", ")}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="setup-field">
            <label className="setup-label">Interview Duration</label>
            <div className="duration-option-row">
              {DURATION_OPTIONS.map((min) => (
                <label
                  key={min}
                  className={`duration-chip ${Number(form.durationMinutes) === min ? "duration-chip-active" : ""}`}
                >
                  <input
                    type="radio"
                    name="durationMinutes"
                    value={min}
                    checked={Number(form.durationMinutes) === min}
                    onChange={updateField}
                    style={{ display: "none" }}
                  />
                  {min} min
                </label>
              ))}
            </div>
          </div>

          <div className="setup-field">
            <label className="setup-label">Interviewer Persona</label>
            <p className="setup-hint">Choose how your AI interviewer will behave.</p>
            <div className="persona-grid">
              {Object.values(INTERVIEWER_PERSONAS).map((persona) => (
                <button
                  key={persona.id}
                  type="button"
                  className={`persona-card ${form.persona === persona.id ? "persona-card--active" : ""}`}
                  onClick={() => setForm((prev) => ({ ...prev, persona: persona.id }))}
                >
                  <span className="persona-label">{persona.label}</span>
                  <span className="persona-desc">{persona.description}</span>
                </button>
              ))}
            </div>
          </div>

          <details className="admin-accordion">
            <summary className="admin-accordion-toggle">
              ⚙️ Admin Questions ({dedupedAdminQuestions.length} added)
            </summary>
            <div className="admin-accordion-body">
              <div className="admin-input-row">
                <input
                  className="setup-input"
                  value={adminQuestionText}
                  onChange={(event) => setAdminQuestionText(event.target.value)}
                  placeholder="Enter a custom question..."
                />
                <select
                  className="setup-select"
                  value={adminQuestionType}
                  onChange={(event) => setAdminQuestionType(event.target.value)}
                >
                  {ADMIN_TYPES.map((type) => (
                    <option key={type} value={type}>{type.toUpperCase()}</option>
                  ))}
                </select>
                <button type="button" className="btn btn-secondary" onClick={handleAddAdminQuestion}>
                  + Add
                </button>
              </div>
              {dedupedAdminQuestions.length > 0 && (
                <div className="admin-question-list">
                  {dedupedAdminQuestions.map((question, idx) => (
                    <div key={idx} className="admin-question-item">
                      <span className="admin-q-type-badge">{question.type}</span>
                      <span className="admin-q-text">{question.text}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </details>

          {error && <div className="setup-error">{error}</div>}

          <div className="setup-footer-row">
            <button type="button" className="btn btn-ghost" onClick={onBack}>← Back</button>
            <button type="submit" className="btn btn-primary btn-large">
              Continue to Device Check →
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
