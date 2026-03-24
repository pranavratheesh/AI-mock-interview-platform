const wordsInText = (text = "") =>
  String(text)
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;

export const generateInterviewFeedback = ({ history = [], setup, candidateName }) => {
  const answers = history.map((turn) => String(turn.answer || "").trim()).filter(Boolean);
  const totalWordCount = answers.reduce((sum, a) => sum + wordsInText(a), 0);
  const averageWords = answers.length ? Math.round(totalWordCount / answers.length) : 0;

  const NEGATIVE_PHRASES = [
    "i don't know",
    "i dont know",
    "i have no idea",
    "not sure",
    "no idea",
    "i cannot",
    "i can't",
    "i skip",
    "pass",
    "i don't understand",
    "i'm not familiar",
    "i am not familiar",
    "never heard",
    "no experience with"
  ];
  const POSITIVE_INDICATORS = [
    "for example",
    "in my experience",
    "i have worked",
    "i used",
    "i built",
    "we implemented",
    "the approach",
    "i would",
    "my solution",
    "the result was",
    "i achieved",
    "i solved",
    "i created",
    "in my previous"
  ];

  const joinedAnswers = answers.join(" ").toLowerCase();
  const negativeCount = NEGATIVE_PHRASES.filter((p) => joinedAnswers.includes(p)).length;
  const positiveCount = POSITIVE_INDICATORS.filter((p) => joinedAnswers.includes(p)).length;

  const negativeRate = answers.length ? negativeCount / answers.length : 1;
  const positiveRate = answers.length ? Math.min(positiveCount / answers.length, 1) : 0;

  const base = {
    candidateName: candidateName || "Candidate",
    role: setup?.role || "Not selected",
    skills: setup?.skills || "",
    totalWordCount,
    averageWords,
    turns: history.length
  };

  if (totalWordCount < 40 || history.length < 2 || negativeRate > 0.7) {
    const score = negativeRate > 0.7
      ? Math.max(15, Math.round(25 - (negativeRate * 15)))
      : 30;

    return {
      ...base,
      caseType: "silent",
      score,
      summary: negativeRate > 0.7
        ? "The candidate was unable to answer most questions confidently. Significant preparation in the listed skills is recommended before attempting a real interview."
        : "The candidate did not provide enough responses. Practice speaking and explaining answers clearly.",
      strengths: ["Showed up and attempted the interview session."],
      improvementAreas: [
        "Prepare specific examples for each of your listed skills.",
        "Practice the STAR method: Situation, Task, Action, Result.",
        "Study the basics of each skill you've listed before the interview.",
        "Build confidence by practising mock answers out loud."
      ],
      suggestedTopics: setup?.skillsList?.length
        ? setup.skillsList.map((s) => `${s} fundamentals and practical examples`)
        : ["Core skill review", "Interview preparation techniques"],
      hiringRecommendation: "Not recommended at this stage. Needs preparation."
    };
  }

  const turnsScore = Math.min(25, history.length * 4);
  const wordsScore = Math.min(20, Math.floor(totalWordCount / 15));
  const clarityScore = Math.min(20, averageWords * 1.5);
  const positiveBonus = Math.round(positiveRate * 20);
  const negativePenalty = Math.round(negativeRate * 30);

  const rawScore = turnsScore + wordsScore + clarityScore + positiveBonus - negativePenalty;
  const score = Math.max(20, Math.min(100, rawScore));

  const deriveStrengths = () => {
    const strengths = [];
    const skillsList = setup?.skillsList || [];

    skillsList.forEach((skill) => {
      const skillLower = skill.toLowerCase();
      if (joinedAnswers.includes(skillLower)) {
        strengths.push(`Demonstrated awareness and experience with ${skill}.`);
      }
    });

    if (positiveRate > 0.4) strengths.push("Provided concrete examples to support answers.");
    if (averageWords > 40) strengths.push("Gave detailed, well-explained responses.");
    if (history.length >= 5) strengths.push("Maintained engagement across the full interview.");
    if (!strengths.length) strengths.push("Participated in the interview session.");

    return strengths.slice(0, 4);
  };

  const deriveImprovements = () => {
    const areas = [];
    if (negativeRate > 0.2) areas.push("Reduce 'I don't know' responses - prepare examples for each listed skill.");
    if (averageWords < 30) areas.push("Provide longer, more detailed answers with specific examples.");
    if (positiveRate < 0.3) areas.push("Use the STAR format: Situation, Task, Action, Result in answers.");
    if (areas.length < 2) areas.push("Continue refining concise communication for high-pressure scenarios.");
    return areas.slice(0, 3);
  };

  const getRecommendation = () => {
    if (score >= 75) return "Strongly recommended for next hiring round.";
    if (score >= 55) return "Potential candidate - recommended for further evaluation.";
    if (score >= 35) return "Needs development - consider re-interview after preparation.";
    return "Not recommended at this stage.";
  };

  const caseType = score >= 70 ? "strong" : "average";

  return {
    ...base,
    caseType,
    score,
    summary: score >= 70
      ? "The candidate demonstrated solid knowledge and gave detailed, relevant responses."
      : "The candidate showed partial knowledge. Responses were present but lacked depth or specific examples.",
    strengths: deriveStrengths(),
    improvementAreas: deriveImprovements(),
    suggestedTopics: setup?.skillsList?.length
      ? setup.skillsList.slice(0, 3).map((s) => `Advanced ${s} concepts and project examples`)
      : ["Core skill mastery", "STAR format answer practice"],
    skillHighlights: setup?.skillsList || [],
    hiringRecommendation: getRecommendation()
  };
};

export const buildTranscriptSection = (history = []) => {
  if (!history.length) {
    return "No transcript available.";
  }

  return history
    .map(
      (turn, index) =>
        `Q${index + 1}: ${turn.question}
A${index + 1}: ${turn.answer}
AI: ${turn.aiResponse || "Thank you for sharing that."}`
    )
    .join("\n\n");
};

export const buildDetailedTranscript = (history = []) => {
  if (!history.length) {
    return [];
  }

  return history.map((turn, index) => ({
    questionNumber: index + 1,
    question: turn.question || "",
    questionType: turn.questionType || "technical",
    answer: turn.answer || "",
    aiResponse: turn.aiResponse || "Thank you for sharing that."
  }));
};

export const formatTranscriptForDisplay = (history = []) => {
  if (!history.length) {
    return "No transcript available.";
  }

  return history
    .map((turn, index) => {
      const type = (turn.questionType || "technical").toUpperCase();
      return `═══════════════════════════════════
Question ${index + 1} [${type}]
═══════════════════════════════════
${turn.question || ""}

Your Answer:
${turn.answer || "(No response)"}

Interviewer Response:
${turn.aiResponse || "Thank you for sharing that."}

`;
    })
    .join("\n");
};
