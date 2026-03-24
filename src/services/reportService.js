import { jsPDF } from "jspdf";
import { buildTranscriptSection } from "./feedbackService";

const safeLine = (text = "") => String(text || "").trim();

export const buildInterviewReportText = ({
  candidateName,
  setup,
  durationMinutes,
  startedAt,
  endedAt,
  history = [],
  feedback
}) => {
  const transcript = buildTranscriptSection(history);

  const strengths = (feedback?.strengths || []).map((item) => `- ${item}`).join("\n");
  const improvementAreas = (feedback?.improvementAreas || [])
    .map((item) => `- ${item}`)
    .join("\n");
  const suggestedTopics = (feedback?.suggestedTopics || [])
    .map((item) => `- ${item}`)
    .join("\n");

  return `AI INTERVIEW REPORT
===================
Candidate Name: ${safeLine(candidateName) || "Candidate"}
Email: ${safeLine(setup?.email) || "Not provided"}
Selected Role: ${safeLine(setup?.role) || "Not selected"}
Skills: ${safeLine(setup?.skills) || "Not specified"}
Experience: ${safeLine(setup?.experience) || "Not specified"}
Duration: ${durationMinutes || 0} minutes
Interview Start: ${startedAt ? new Date(startedAt).toLocaleString() : "N/A"}
Interview End: ${endedAt ? new Date(endedAt).toLocaleString() : "N/A"}

Interview Score: ${feedback?.score ?? "N/A"} / 100
Feedback Summary: ${safeLine(feedback?.summary) || "N/A"}
Hiring Recommendation: ${safeLine(feedback?.hiringRecommendation) || "N/A"}

Strengths
---------
${strengths || "- N/A"}

Areas to Improve
----------------
${improvementAreas || "- N/A"}

Suggested Topics
----------------
${suggestedTopics || "- N/A"}

Transcript
----------
${transcript}
`;
};

export const downloadTextReport = (filename, content) => {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
};

export const downloadPdfReport = (filename, content) => {
  const doc = new jsPDF({
    orientation: "p",
    unit: "mm",
    format: "a4"
  });

  const lines = doc.splitTextToSize(content, 180);
  let cursorY = 12;
  const lineHeight = 5.4;

  lines.forEach((line) => {
    if (cursorY > 285) {
      doc.addPage();
      cursorY = 12;
    }
    doc.text(line, 12, cursorY);
    cursorY += lineHeight;
  });

  doc.save(filename);
};
