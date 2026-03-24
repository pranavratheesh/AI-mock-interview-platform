import { useCallback, useEffect, useRef, useState } from "react";
import useCamera from "../hooks/useCamera";
import useInterviewEngine, { INTERVIEW_PHASE } from "../hooks/useInterviewEngine";
import useMalpracticeDetection from "../hooks/useMalpracticeDetection";
import CodingWorkspace from "./CodingWorkspace";
import {
  buildInterviewReportText,
  downloadPdfReport,
  downloadTextReport
} from "../services/reportService";
import logger from "../utils/logger";
import "../styles/Interview.css";

const phaseLabel = {
  [INTERVIEW_PHASE.IDLE]: "Idle",
  [INTERVIEW_PHASE.GREETING]: "Greeting",
  [INTERVIEW_PHASE.LISTENING_NAME]: "Listening for Name",
  [INTERVIEW_PHASE.INTRO_QUESTION]: "Intro Question",
  [INTERVIEW_PHASE.QUESTION]: "Question",
  [INTERVIEW_PHASE.LISTENING]: "Listening",
  [INTERVIEW_PHASE.THINKING]: "Thinking",
  [INTERVIEW_PHASE.NEXT_QUESTION]: "Next Question",
  [INTERVIEW_PHASE.INTERVIEW_COMPLETE]: "Interview Complete",
  [INTERVIEW_PHASE.FEEDBACK]: "Feedback Ready"
};

const domainLabel = {
  it: "IT / Technology",
  creative: "Creative / Content",
  communication: "Communication",
  business: "Business / Sales",
  non_it: "Non-IT / General",
  general: "General Professional"
};

const formatTime = (seconds = 0) => {
  const mins = Math.floor(seconds / 60)
    .toString()
    .padStart(2, "0");
  const secs = Math.max(0, seconds % 60)
    .toString()
    .padStart(2, "0");
  return `${mins}:${secs}`;
};

export default function Interview({ jobSetup, deviceStatus, onRestart, onBackToDevice }) {
  const [selectedMcqOption, setSelectedMcqOption] = useState(null);
  const [mcqSubmitted, setMcqSubmitted] = useState(false);
  const [malpracticeAlerts, setMalpracticeAlerts] = useState([]);
  const [isPaused, setIsPaused] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [practicalAnswer, setPracticalAnswer] = useState("");
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const sharedStreamRef = useRef(null);

  const {
    videoRef,
    isActive: cameraActive,
    error: cameraError,
    retryCamera,
    stopCamera
  } = useCamera({ autoStart: true });

  const handleInterviewFinished = useCallback(() => {
    stopCamera();
  }, [stopCamera]);

  const interview = useInterviewEngine({
    setup: jobSetup,
    durationSec: Number(jobSetup?.durationSec || 900),
    onInterviewFinished: handleInterviewFinished
  });

  const malpractice = useMalpracticeDetection({
    isActive: interview.isInterviewActive,
    onAlert: (alert) => setMalpracticeAlerts((prev) => [...prev.slice(-4), alert])
  });

  const topError =
    interview.latestError ||
    interview.recognitionError ||
    interview.speechError ||
    cameraError ||
    "";

  const showStart = interview.phase === INTERVIEW_PHASE.IDLE;
  const interviewInactive = !interview.isInterviewActive;
  const controlsDisabled = interviewInactive || isPaused;
  const reportReady = interview.phase === INTERVIEW_PHASE.FEEDBACK && interview.feedback;
  const isCodingTurn = interview.isInterviewActive && interview.currentQuestionType === "coding";
  const showCodingEditor = isCodingTurn && interview.domainType === "it";
  const showPracticalWorkspace =
    interview.isInterviewActive &&
    interview.domainType !== "it" &&
    ["skill", "logical", "coding"].includes(interview.currentQuestionType);

  const reportText = buildInterviewReportText({
    candidateName: interview.candidateName,
    setup: jobSetup,
    durationMinutes: jobSetup?.durationMinutes,
    startedAt: interview.startedAt,
    endedAt: interview.endedAt,
    history: interview.history,
    feedback: interview.feedback
  });

  const handleDownloadText = () => {
    const filename = `interview-report-${new Date().toISOString().replace(/[:.]/g, "-")}.txt`;
    downloadTextReport(filename, reportText);
  };

  const handleDownloadPdf = () => {
    const filename = `interview-report-${new Date().toISOString().replace(/[:.]/g, "-")}.pdf`;
    downloadPdfReport(filename, reportText);
  };

  useEffect(() => {
    setSelectedMcqOption(null);
    setMcqSubmitted(false);
  }, [interview.currentQuestion]);

  useEffect(() => {
    if (!interview.isInterviewActive) {
      setIsPaused(false);
    }
  }, [interview.isInterviewActive]);

  useEffect(
    () => () => {
      if (sharedStreamRef.current) {
        sharedStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
      }
    },
    []
  );

  const handleTogglePause = () => {
    setIsPaused((prev) => {
      if (!prev) {
        interview.speakAgain?.();
      }
      return !prev;
    });
  };

  const handleRecordScreen = async () => {
    if (isRecording) {
      mediaRecorderRef.current?.stop();
      setIsRecording(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true
      });
      const recorder = new MediaRecorder(stream);
      recordedChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: "video/webm" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `interview-recording-${Date.now()}.webm`;
        anchor.click();
        URL.revokeObjectURL(url);
        stream.getTracks().forEach((track) => track.stop());
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setIsRecording(true);
    } catch (error) {
      console.warn("Screen recording not available:", error?.message);
    }
  };

  const handleShareScreen = async () => {
    if (isSharing) {
      if (sharedStreamRef.current) {
        sharedStreamRef.current.getTracks().forEach((track) => track.stop());
        sharedStreamRef.current = null;
      }
      setIsSharing(false);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      sharedStreamRef.current = stream;
      setIsSharing(true);
      const [track] = stream.getVideoTracks();
      if (track) {
        track.onended = () => {
          setIsSharing(false);
          sharedStreamRef.current = null;
        };
      }
    } catch (error) {
      console.warn("Screen sharing not available:", error?.message);
    }
  };

  const handlePracticalSubmit = () => {
    const text = practicalAnswer.trim();
    if (!text) return;
    if (typeof interview.submitDirectAnswer === "function") {
      interview.submitDirectAnswer(text, "practical-submit");
    } else {
      interview.submitAnswer("manual-submit");
    }
    setPracticalAnswer("");
  };

  const malpracticeReport = malpractice.getMalpracticeReport();

  return (
    <div className="panel panel-large meet-panel">
      <div className="interview-headline">
        <h2>AI Interview Session</h2>
        <p className="muted small">
          {jobSetup?.fullName} ({jobSetup?.email}) | Role: {jobSetup?.role} |
          Domain: {domainLabel[interview.domainType] || interview.domainType}
        </p>
      </div>

      {!deviceStatus?.cameraReady || !deviceStatus?.micReady ? (
        <p className="alert alert-warning">
          Device checks changed after setup. You can retry camera or return to setup.
        </p>
      ) : null}

      <div className="meet-layout">
        <section className="video-main-card">
          <h3>AI Interviewer Video</h3>
          <div className="ai-avatar-stage">
            <div className={`ai-avatar ${interview.isSpeaking ? "speaking" : ""}`}>AI</div>
            <p className="muted small">{interview.isSpeaking ? "AI Speaking" : "AI Waiting"}</p>
          </div>
        </section>

        <section className="video-side-card">
          <h3>Candidate Video</h3>
          <video ref={videoRef} autoPlay muted playsInline />
          {!cameraActive && (
            <p className="alert alert-error">{cameraError || "Camera stream is not active."}</p>
          )}
        </section>
      </div>

      <section className="status-bar">
        <p>
          <strong>State:</strong> {phaseLabel[interview.phase] || "Loading"}
        </p>
        <p>
          <strong>Time Remaining:</strong> {formatTime(interview.timeLeftSec)}
        </p>
        <p>
          <strong>Question Type:</strong> {String(interview.currentQuestionType).toUpperCase()}
        </p>
        <p>
          <strong>Questions Asked:</strong> {interview.history.length}
        </p>
      </section>

      <section className="qa-card">
        <h3>Current Question</h3>
        <div className="question-text">
          {interview.currentQuestion ? (
            <>
              <span className="question-badge">
                [{(interview.currentQuestionType || "technical").toUpperCase()}]
              </span>
              {interview.currentQuestionType === "mcq" &&
              Array.isArray(interview.currentQuestionOptions) &&
              interview.currentQuestionOptions.length >= 2 ? (
                <div className="mcq-block">
                  <p className="mcq-stem">{interview.currentQuestion}</p>

                  <div className="mcq-options">
                    {interview.currentQuestionOptions.map((optionText, idx) => {
                      const isSelected = selectedMcqOption === idx;
                      return (
                        <label
                          key={idx}
                          className={`mcq-option-row ${isSelected ? "mcq-option-row--selected" : ""} ${mcqSubmitted ? "mcq-option-row--locked" : ""}`}
                        >
                          <span className="mcq-option-text">{optionText}</span>
                          <input
                            type="radio"
                            name="mcq-answer"
                            value={idx}
                            checked={isSelected}
                            disabled={mcqSubmitted}
                            onChange={() => {
                              if (!mcqSubmitted) {
                                setSelectedMcqOption(idx);
                              }
                            }}
                            className="mcq-radio"
                          />
                        </label>
                      );
                    })}
                  </div>

                  {selectedMcqOption !== null && !mcqSubmitted && (
                    <button
                      type="button"
                      className="btn btn-primary mcq-submit-btn"
                      onClick={() => {
                        setMcqSubmitted(true);
                        const selectedText = interview.currentQuestionOptions[selectedMcqOption];
                        const letters = ["A", "B", "C", "D"];
                        const selectedAnswer = `I choose option ${letters[selectedMcqOption] || selectedMcqOption + 1}: ${selectedText}`;
                        if (typeof interview.submitDirectAnswer === "function") {
                          interview.submitDirectAnswer(selectedAnswer, "mcq-select");
                        } else {
                          interview.submitAnswer("manual-submit");
                        }
                        setTimeout(() => {
                          setSelectedMcqOption(null);
                          setMcqSubmitted(false);
                        }, 2000);
                      }}
                    >
                      Submit Answer
                    </button>
                  )}
                </div>
              ) : (
                <p className="current-question-text">{interview.currentQuestion}</p>
              )}
            </>
          ) : (
            <span className="muted">Click "Start Interview" to begin.</span>
          )}
        </div>
        <h4>Your Response</h4>
        <div className="transcript-text">
          {interview.liveTranscript || (
            <span className="muted">Listening transcript will appear here...</span>
          )}
        </div>
      </section>

      {showCodingEditor && (
        <CodingWorkspace
          question={interview.currentQuestion}
          onSubmit={interview.submitCodeAnswer}
          requireApproachFirst={true}
          onApproachSubmit={(approachText) => {
            logger.info("CodingWorkspace", "approach submitted", {
              length: approachText?.length || 0
            });
          }}
          defaultLanguage={
            (jobSetup?.skillsList || [])
              .map((skill) => String(skill || "").toLowerCase().trim())
              .find((skill) =>
                [
                  "python",
                  "java",
                  "javascript",
                  "c++",
                  "typescript",
                  "go",
                  "ruby",
                  "php",
                  "rust",
                  "swift",
                  "kotlin",
                  "c#",
                  "csharp",
                  "perl"
                ].includes(skill)
              ) || "javascript"
          }
        />
      )}

      {showPracticalWorkspace && (
        <section className="practical-workspace">
          <h3>Practical Response Area</h3>
          <p className="muted small">
            Write your detailed response below. This will be submitted as your answer.
          </p>
          <textarea
            className="practical-textarea"
            value={practicalAnswer}
            onChange={(event) => setPracticalAnswer(event.target.value)}
            placeholder="Write your response here - use examples, structure your thoughts clearly..."
            rows={8}
          />
          <div className="row" style={{ marginTop: "12px" }}>
            <span className="muted small">
              {practicalAnswer.split(/\s+/).filter(Boolean).length} words
            </span>
            <button
              type="button"
              className="btn btn-primary"
              onClick={handlePracticalSubmit}
              disabled={!practicalAnswer.trim()}
            >
              Submit Written Answer
            </button>
          </div>
        </section>
      )}

      {malpracticeAlerts.length > 0 && (
        <div className="malpractice-banner">
          <div className="malpractice-latest">
            Warning: {malpracticeAlerts[malpracticeAlerts.length - 1]?.message}
          </div>
          <div className="malpractice-counts">
            Tab switches: {malpractice.tabSwitchCount} | Copy/Paste: {malpractice.copyPasteCount} |
            {" "}Window blur: {malpractice.windowBlurCount}
          </div>
        </div>
      )}

      <div className="controls-row">
        {showStart ? (
          <button className="btn btn-primary" type="button" onClick={interview.startInterview}>
            Start Interview
          </button>
        ) : null}
        <button className="btn btn-secondary" type="button" disabled>
          Mic {interview.isListening ? "On" : "Off"}
        </button>
        <button className="btn btn-secondary" type="button" onClick={retryCamera}>
          Camera
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={controlsDisabled}
          onClick={interview.repeatQuestion}
        >
          Repeat Question
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={controlsDisabled}
          onClick={interview.speakAgain}
        >
          Speak Again
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={controlsDisabled}
          onClick={interview.skipQuestion}
        >
          Skip Question
        </button>
        <button
          className="btn btn-secondary"
          type="button"
          disabled={controlsDisabled || showCodingEditor || showPracticalWorkspace}
          onClick={() => interview.submitAnswer("manual-submit")}
        >
          Submit Answer
        </button>
        <button
          className={`btn ${isPaused ? "btn-primary" : "btn-secondary"}`}
          type="button"
          disabled={interviewInactive}
          onClick={handleTogglePause}
        >
          {isPaused ? "Resume" : "Pause"}
        </button>
        <button
          className={`btn ${isRecording ? "btn-danger" : "btn-secondary"}`}
          type="button"
          onClick={handleRecordScreen}
        >
          {isRecording ? "Stop Recording" : "Record"}
        </button>
        <button
          className={`btn ${isSharing ? "btn-danger" : "btn-secondary"}`}
          type="button"
          onClick={handleShareScreen}
        >
          {isSharing ? "Stop Sharing" : "Share Screen"}
        </button>
        <button
          className="btn btn-danger"
          type="button"
          disabled={interviewInactive}
          onClick={interview.stopInterview}
        >
          End Interview
        </button>
      </div>

      <div className="row wrap">
        <button className="btn btn-ghost" type="button" onClick={onBackToDevice}>
          Back to Device Setup
        </button>
        <button className="btn btn-ghost" type="button" onClick={onRestart}>
          Restart Flow
        </button>
      </div>

      <div className="indicator-wrap">
        <div className={`indicator ${interview.isSpeaking ? "active" : ""}`}>
          <span className="dot" />
          <span>AI is speaking...</span>
          <span className="wave" />
        </div>
        <div className={`indicator ${interview.isListening ? "active" : ""}`}>
          <span className="dot" />
          <span>Listening to your answer...</span>
          <span className="wave" />
        </div>
      </div>

      {topError ? <p className="alert alert-error">{topError}</p> : null}

      {reportReady && (
        <section className="history-card">
          <h3>Interview Feedback Report</h3>

          <div className="feedback-score-row">
            <span className="score-badge">
              {interview.feedback?.overall?.score ?? interview.feedback?.score ?? 0}/100
            </span>
            <span
              className="feedback-recommendation"
              style={{
                color: ["Strongly Recommended", "Recommended"].includes(
                  interview.feedback?.hiringRecommendation
                )
                  ? "var(--green)"
                  : "var(--yellow)"
              }}
            >
              {interview.feedback?.hiringRecommendation || "Needs Development"}
            </span>
          </div>

          <p style={{ color: "var(--text-secondary)", fontSize: "14px", marginBottom: "20px" }}>
            {interview.feedback?.overall?.comment || interview.feedback?.summary}
          </p>

          {interview.feedback?.communication && (
            <div className="feedback-sections-grid">
              {[
                { key: "communication", label: "Communication Skills" },
                { key: "knowledge", label: "Knowledge & Expertise" },
                { key: "problemSolving", label: "Problem Solving" },
                { key: "culturalFit", label: "Cultural Fit" },
                { key: "motivation", label: "Motivation & Enthusiasm" },
                { key: "coding", label: "Coding / Practical Skills" }
              ].map(({ key, label }) => {
                const section = interview.feedback[key];
                if (!section) return null;
                const score = section.score ?? 0;
                const color = score >= 70 ? "var(--green)" : score >= 45 ? "var(--yellow)" : "var(--red)";
                return (
                  <div key={key} className="feedback-section-card">
                    <div className="feedback-section-header">
                      <span className="feedback-section-label">{label}</span>
                      <span className="feedback-section-score" style={{ color }}>
                        {score}/100
                      </span>
                    </div>
                    <div className="feedback-section-bar">
                      <div
                        className="feedback-section-fill"
                        style={{ width: `${score}%`, background: color }}
                      />
                    </div>
                    <p className="feedback-section-comment">{section.comment}</p>
                  </div>
                );
              })}
            </div>
          )}

          {interview.feedback?.areasForImprovement && (
            <div className="feedback-improvement-box">
              <h4>Areas for Improvement</h4>
              <p>{interview.feedback.areasForImprovement}</p>
            </div>
          )}

          {interview.feedback?.strengths?.length > 0 && (
            <>
              <h4>Strengths</h4>
              <ul className="plain-list">
                {interview.feedback.strengths.map((item) => (
                  <li key={item}>
                    <span className="ok">OK</span> {item}
                  </li>
                ))}
              </ul>
            </>
          )}

          {interview.feedback?.candidateCode?.length > 0 && (
            <div className="feedback-code-section">
              <h4>Code Submissions</h4>
              {interview.feedback.candidateCode.map((item, index) => (
                <div key={index} className="feedback-code-block">
                  <p className="feedback-code-question">{item.question}</p>
                  <pre className="feedback-code-content">{item.code}</pre>
                </div>
              ))}
            </div>
          )}

          <h4>Interview Transcript</h4>
          <div className="transcript-section">
            {interview.history.length === 0 ? (
              <p className="muted">No conversation recorded.</p>
            ) : (
              interview.history.map((turn, index) => (
                <div key={index} className="transcript-exchange">
                  <div className="transcript-question">
                    <strong>Q{index + 1} [{(turn.questionType || "technical").toUpperCase()}]</strong>
                    <p>{turn.question}</p>
                  </div>
                  <div className="transcript-answer">
                    <div className="transcript-answer-header">
                      <strong>Your Answer</strong>
                      {turn.answerScore !== null && turn.answerScore !== undefined && (
                        <span
                          className="answer-score-badge"
                          style={{
                            background: turn.answerScore >= 7
                              ? "rgba(34,197,94,0.12)"
                              : turn.answerScore >= 4
                                ? "rgba(234,179,8,0.12)"
                                : "rgba(239,68,68,0.12)",
                            color: turn.answerScore >= 7
                              ? "var(--green)"
                              : turn.answerScore >= 4
                                ? "var(--yellow)"
                                : "var(--red)"
                          }}
                        >
                          {turn.answerScore}/10
                        </span>
                      )}
                    </div>
                    <p>{turn.answer || "(No response)"}</p>
                    {turn.aiResponse && (
                      <p className="ai-feedback-inline">
                        <em>AI: {turn.aiResponse}</em>
                      </p>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="malpractice-report-card">
            <h4>Integrity Report</h4>
            <p>
              Risk Level:{" "}
              <strong
                style={{
                  color:
                    malpracticeReport.riskLevel === "HIGH"
                      ? "var(--red)"
                      : malpracticeReport.riskLevel === "MEDIUM"
                        ? "var(--yellow)"
                        : "var(--green)"
                }}
              >
                {malpracticeReport.riskLevel}
              </strong>
            </p>
            <p>
              Tab switches: {malpractice.tabSwitchCount} | Copy/paste events: {malpractice.copyPasteCount}
            </p>
          </div>

          <div className="row wrap" style={{ marginTop: "20px" }}>
            <button className="btn btn-primary" type="button" onClick={handleDownloadText}>
              Download Report (TXT)
            </button>
            <button className="btn btn-secondary" type="button" onClick={handleDownloadPdf}>
              Download Report (PDF)
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
