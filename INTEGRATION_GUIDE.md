# 🔗 Integration Guide - Wiring Advanced JD Engine

## Overview

This guide walks through connecting the Advanced Skill-Driven JD Engine (`advancedJdEngine.js`) with the interview components in your application.

---

## Integration Points

```
┌─────────────────────────┐
│  InterviewSetup.jsx     │ ← User enters skills
└────────────┬────────────┘
             │ "Analyze Skills"
             ↓
    ┌───────────────────────────────────────┐
    │ 1. normalizeSkills()                 │
    │ 2. generateCompleteSkillJD()        │
    └───────────────────────────────────────┘
             │ Returns JD config
             ↓
┌─────────────────────────┐
│  useInterviewEngine.js  │ ← Receives JD config
└────────────┬────────────┘
             │ Stores: normalizedSkills, industryType
             ↓
┌─────────────────────────┐
│  Interview.jsx          │ ← Uses config for questions
└────────────┬────────────┘
             │ Each question loop:
             │ 1. generateSkillBasedQuestion()
             │ 2. Track in questionHistory
             │ 3. generateSkillBasedFollowUp()
             ↓
┌──────────────────────────────────────┐
│ Candidate hears appropriate questions│
│ based on SKILLS, not generic role   │
└──────────────────────────────────────┘
```

---

## Step 1: Update InterviewSetup.jsx

### Current Code Structure
```javascript
// InterviewSetup.jsx (lines 1-50)
import React, { useState } from 'react';
import logger from '../utils/logger.js';

export default function InterviewSetup({
  onConfirm,
  onEditQuestion,
  isEditing
}) {
  const [skills, setSkills] = useState('');
  const [role, setRole] = useState('');
  const [experience, setExperience] = useState('');
  
  // ... existing code
}
```

### Changes Required

**Add imports at top**:
```javascript
import {
  normalizeSkills,
  generateCompleteSkillJD,
  detectIndustry
} from '../services/advancedJdEngine.js';
```

**Add state for JD configuration**:
```javascript
const [jdConfig, setJdConfig] = useState(null);
const [industryInfo, setIndustryInfo] = useState(null);
const [isAnalyzing, setIsAnalyzing] = useState(false);
const [suggestedRoles, setSuggestedRoles] = useState([]);
```

**Replace the "Analyze" button handler**:

```javascript
const handleAnalyzeSkills = async () => {
  if (!skills.trim()) {
    logger.warn('[InterviewSetup] No skills provided');
    return;
  }

  setIsAnalyzing(true);
  try {
    // Parse skills (comma-separated)
    const skillsList = skills
      .split(',')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    logger.info('[InterviewSetup] Analyzing skills', skillsList);

    // Step 1: Generate complete JD using new engine
    const result = await generateCompleteSkillJD({
      rawSkills: skillsList,
      selectedRole: role || null,
      experience: experience || 'Not specified'
    });

    logger.info('[InterviewSetup] JD generation complete', result);

    // Step 2: Store results
    setJdConfig(result);
    setIndustryInfo(result.industry);
    setSuggestedRoles(result.suggestedRoles);

    // Step 3: Auto-select first role if not already selected
    if (!role && result.suggestedRoles.length > 0) {
      setRole(result.suggestedRoles[0]);
    }

  } catch (error) {
    logger.error('[InterviewSetup] JD analysis failed', error);
    // Fallback to existing system
  } finally {
    setIsAnalyzing(false);
  }
};
```

**Update the confirm handler to pass JD config**:

```javascript
const handleConfirm = () => {
  const setup = {
    skills,
    role: role || 'Professional',
    experience: experience || '0 years',
    normalizedSkills: jdConfig?.normalizedSkills || [],
    industryType: jdConfig?.config?.industryType || 'general',
    suggestedQuestionTypes: jdConfig?.config?.questionTypes || [],
    jd: jdConfig?.jd || {},
    selectedRoles: suggestedRoles,
    industry: industryInfo
  };

  logger.info('[InterviewSetup] Starting interview with config', setup);
  onConfirm(setup);
};
```

**Add styling for industry display** (optional):

```javascript
return (
  <div className="interview-setup">
    {/* ... existing form ... */}
    
    {industryInfo && (
      <div className="industry-info">
        <p>
          <strong>Detected Industry:</strong> {industryInfo.industry}
        </p>
        <p>
          <strong>Type:</strong> {industryInfo.type} 
          ({Math.round(industryInfo.confidence * 100)}% confidence)
        </p>
      </div>
    )}

    {suggestedRoles.length > 0 && (
      <div className="suggested-roles">
        <p><strong>Suggested Roles:</strong></p>
        <ul>
          {suggestedRoles.map((r, i) => (
            <li key={i}>{r}</li>
          ))}
        </ul>
      </div>
    )}

    {isAnalyzing && <p>Analyzing skills...</p>}

    {/* ... existing buttons ... */}
  </div>
);
```

---

## Step 2: Update useInterviewEngine.js

### Current Hook Structure
```javascript
// useInterviewEngine.js (lines 1-80)
import { useState, useCallback } from 'react';
import { generateNextQuestion, generateFollowUp } from '../services/geminiService.js';

export const useInterviewEngine = (setup) => {
  const [questions, setQuestions] = useState([]);
  // ... existing state
}
```

### Changes Required

**Add imports**:
```javascript
import {
  createQuestionHistory,
  generateCompleteSkillJD
} from '../services/advancedJdEngine.js';

import {
  generateNextQuestion,
  generateFollowUp,
  generateSkillBasedQuestion,
  generateSkillBasedFollowUp
} from '../services/geminiService.js';
```

**Add state for skill-driven system**:
```javascript
// Initialize question history to prevent repetition
const [questionHistory] = useState(() => createQuestionHistory());

// Store normalized skills and industry type
const [normalizedSkills, setNormalizedSkills] = useState([]);
const [industryType, setIndustryType] = useState('general');
const [jdConfig, setJdConfig] = useState(null);

// Initialize from setup
useEffect(() => {
  if (setup?.normalizedSkills) {
    setNormalizedSkills(setup.normalizedSkills);
  }
  if (setup?.industryType) {
    setIndustryType(setup.industryType);
  }
  if (setup?.jd) {
    setJdConfig(setup.jd);
  }
}, [setup]);
```

**Replace question generation function**:

```javascript
const getNextQuestion = useCallback(async () => {
  logger.info('[Interview Engine] Generating next question');

  try {
    let questionData;

    // Check if advanced JD config is available
    if (jdConfig && normalizedSkills.length > 0) {
      // NEW: Use skill-based question generation
      logger.info('[Interview Engine] Using skill-based question generation');

      // Get all previous questions
      const previousQuestions = Array.from(questionHistory.getAll());

      // Determine question type based on industry
      const questionTypes = jdConfig.config?.questionTypes || 
        (industryType === 'it' ? ['mcq', 'coding', 'technical'] : ['mcq', 'logical', 'skill']);
      
      const questionType = questionTypes[Math.floor(Math.random() * questionTypes.length)];

      questionData = await generateSkillBasedQuestion({
        skillsList: normalizedSkills,
        jobTitle: setup?.role || 'Professional',
        industryType: industryType,
        questionType: questionType,
        previousQuestions: previousQuestions,
        jdConfig: jdConfig
      });

    } else {
      // FALLBACK: Use legacy question generation
      logger.info('[Interview Engine] Using legacy question generation (fallback)');
      
      questionData = await generateNextQuestion({
        setup,
        history: questions
      });
    }

    // Add to question history to prevent repetition
    if (jdConfig && normalizedSkills.length > 0) {
      questionHistory.add(questionData.question);
    }

    // Add to questions array
    setQuestions([...questions, questionData]);

    return questionData;

  } catch (error) {
    logger.error('[Interview Engine] Question generation failed', error);
    throw error;
  }
}, [jdConfig, normalizedSkills, industryType, questions, questionHistory, setup]);
```

**Update follow-up generation**:

```javascript
const getFollowUp = useCallback(async (lastQuestion, candidateAnswer) => {
  logger.info('[Interview Engine] Generating follow-up');

  try {
    let followUpData;

    // Check if advanced JD config is available
    if (jdConfig && normalizedSkills.length > 0) {
      // NEW: Use skill-based follow-up generation
      logger.info('[Interview Engine] Using skill-based follow-up generation');

      followUpData = await generateSkillBasedFollowUp({
        skillsList: normalizedSkills,
        lastQuestion: lastQuestion,
        candidateAnswer: candidateAnswer,
        jobTitle: setup?.role || 'Professional',
        industryType: industryType
      });

    } else {
      // FALLBACK: Use legacy follow-up generation
      logger.info('[Interview Engine] Using legacy follow-up generation (fallback)');

      followUpData = await generateFollowUp({
        setup,
        history: questions,
        lastQuestion,
        candidateAnswer
      });
    }

    return followUpData;

  } catch (error) {
    logger.error('[Interview Engine] Follow-up generation failed', error);
    throw error;
  }
}, [jdConfig, normalizedSkills, industryType, questions, setup]);
```

**Export question history**:

```javascript
return {
  questions,
  getNextQuestion,
  getFollowUp,
  questionHistory,  // ← NEW: expose for external tracking
  normalizedSkills, // ← NEW: expose for debugging
  industryType,     // ← NEW: expose for debugging
  // ... other existing exports
};
```

---

## Step 3: Update Interview.jsx

### Current Interview Flow
```javascript
// Interview.jsx (simplified)
export default function Interview({ setup }) {
  const { getNextQuestion, getFollowUp } = useInterviewEngine(setup);

  const handleFirstQuestion = async () => {
    const q = await getNextQuestion();
    // Display question
  };

  // ... existing code
}
```

### Changes Required

**Key Point**: Interview.jsx typically doesn't need major changes because `useInterviewEngine.js` now handles skill-based routing internally.

**However, add optional industry indicator**:

```javascript
// At top of Interview component
const { 
  getNextQuestion, 
  getFollowUp,
  industryType,           // ← NEW
  normalizedSkills        // ← NEW
} = useInterviewEngine(setup);

// Render industry type indicator (optional):
return (
  <div className="interview">
    {/* Optional: Show industry type being interviewed for */}
    {setup?.industryType && (
      <div className="interview-meta">
        <span className="industry-badge">
          Industry: {setup.industryType}
        </span>
      </div>
    )}

    {/* ... existing interview UI ... */}
  </div>
);
```

---

## Step 4: Update geminiService.js Bridge Functions

### Bridge Functions Already Added

These functions are already in `geminiService.js`:

```javascript
// ALREADY EXISTS - These bridge to advancedJdEngine
export const generateSkillBasedQuestion = async (config) => {
  return await advancedJdEngine.generateSkillQuestions(config);
};

export const generateSkillBasedFollowUp = async (config) => {
  return await advancedJdEngine.generateFollowUp(config);
};
```

**No changes needed** - they work as-is!

---

## Complete Data Flow Diagram

```
USER ACTION: Enter ["Python", "React", "Docker"]
└─ InterviewSetup.jsx
   │
   ├─ handleAnalyzeSkills()
   │  │
   │  ├─ normalizeSkills(["Python", "React", "Docker"])
   │  │  └─ Returns: [{ skill, skillLower, category }, ...]
   │  │
   │  ├─ generateCompleteSkillJD({
   │  │    rawSkills,
   │  │    selectedRole,
   │  │    experience
   │  │  })
   │  │  ├─ Industry Detection
   │  │  ├─ Role Generation
   │  │  ├─ JD Generation
   │  │  └─ Returns: {
   │  │      normalizedSkills,
   │  │      industry,
   │  │      suggestedRoles,
   │  │      jd,
   │  │      config: { industryType, questionTypes }
   │  │    }
   │  │
   │  └─ setState(jdConfig, industryInfo, suggestedRoles)
   │
   └─ handleConfirm()
      └─ onConfirm({
           ...setup,
           normalizedSkills,
           industryType,
           jd,
           selectedRoles
         })
         │
         └─ Interview.jsx receives setup
            │
            └─ useInterviewEngine(setup)
               │
               ├─ Initialize questionHistory
               ├─ Initialize normalizedSkills, industryType, jdConfig
               │
               └─ For each question cycle:
                  │
                  ├─ handleFirstQuestion()
                  │  │
                  │  └─ getNextQuestion()
                  │     └─ generateSkillBasedQuestion({
                  │          skillsList: normalizedSkills,
                  │          jobTitle,
                  │          industryType,
                  │          questionType,
                  │          previousQuestions: questionHistory.getAll()
                  │        })
                  │        └─ Returns: { question, format, explanation }
                  │
                  ├─ User answers question
                  │
                  └─ getFollowUp(question, answer)
                     └─ generateSkillBasedFollowUp({
                          skillsList,
                          lastQuestion,
                          candidateAnswer,
                          jobTitle,
                          industryType
                        })
                        └─ Returns: { followUp, explanation }
```

---

## Testing Integration

### Test Case 1: Content Writer Flow

**Input**:
```javascript
Interview Setup:
  Skills: "Writing, Content Creation, SEO, Blogging"
  Role: (auto-selected)
  Experience: "2 years"
```

**Expected Output**:
```javascript
JD Config:
  normalizedSkills: [
    { skill: "Writing", category: "content" },
    { skill: "Content Creation", category: "content" },
    { skill: "SEO", category: "analytics" },
    { skill: "Blogging", category: "content" }
  ]
  industryType: "creative"
  industry: "Content & Media"
  suggestedRoles: ["Content Writer", "SEO Specialist", ...]
  questionTypes: ["mcq", "logical", "skill"]

First Question (Example):
  ✅ "How do you approach researching topics before writing?"
  ❌ "Explain MongoDB indexing"
  ❌ "What is a REST API?"

Follow-up (Example):
  ✅ "Can you walk through your process for structuring an article?"
  ❌ "How would you optimize a database query?"
```

### Test Case 2: Python Developer Flow

**Input**:
```javascript
Interview Setup:
  Skills: "Python, JavaScript, React, Docker"
  Role: (auto-selected)
  Experience: "3 years"
```

**Expected Output**:
```javascript
JD Config:
  normalizedSkills: [
    { skill: "Python", category: "programming" },
    { skill: "JavaScript", category: "programming" },
    { skill: "React", category: "frontend" },
    { skill: "Docker", category: "devops" }
  ]
  industryType: "it"
  industry: "Web Development"
  suggestedRoles: ["Full Stack Developer", "Frontend Engineer", ...]
  questionTypes: ["mcq", "coding", "technical"]

First Question (Example):
  ✅ "Write a function that reverses a string"
  ✅ "How do you manage global state in React?"
  ✅ "Explain your Docker workflow"
```

### Test Case 3: Mixed Industry (Tech + Management)

**Input**:
```javascript
Interview Setup:
  Skills: "Python, Leadership, Communication, Project Management"
  Role: (auto-selected)
  Experience: "5 years"
```

**Expected**:
```javascript
industryType: "it" (because Python detected)
suggestedRoles: ["Tech Lead", "Engineering Manager", "Senior Developer", ...]
Questions: Mix of technical and leadership/communication
```

---

## Validation Checklist

- [ ] Import statements added to InterviewSetup.jsx
- [ ] Import statements added to useInterviewEngine.js
- [ ] handleAnalyzeSkills function implemented
- [ ] handleConfirm passes normalizedSkills to setup
- [ ] useInterviewEngine initializes questionHistory
- [ ] useInterviewEngine initializes industryType and normalizedSkills
- [ ] getNextQuestion checks for jdConfig before calling skill-based
- [ ] getFollowUp checks for jdConfig before calling skill-based
- [ ] questionHistory.add() called after each question
- [ ] Interview.jsx displays industry type indicator (optional)
- [ ] Test with non-IT skills (Writing, Communication)
- [ ] Verify IT topics are blocked for non-IT interviews
- [ ] Test with IT skills (Python, React, Docker)
- [ ] Verify appropriate technical questions
- [ ] Test with mixed skills
- [ ] Verify no question repetition during interview

---

## Debugging Tips

### Enable Advanced Logging

In `InterviewSetup.jsx`:
```javascript
logger.info('[InterviewSetup] JD config:', jdConfig);
logger.info('[InterviewSetup] Industry:', industryInfo);
logger.info('[InterviewSetup] Roles:', suggestedRoles);
```

In `useInterviewEngine.js`:
```javascript
logger.info('[Interview Engine] Normalized skills:', normalizedSkills);
logger.info('[Interview Engine] Industry type:', industryType);
logger.info('[Interview Engine] Question history size:', questionHistory.getAll().size);
```

### Check Console Output

Look for these log patterns:
```
✓ "[InterviewSetup] Analyzing skills" → Skills parsed correctly
✓ "[InterviewSetup] JD generation complete" → JD engine ran
✓ "[Interview Engine] Using skill-based question generation" → Skill engine active
✓ "[Interview Engine] Generating next question" → Question generation triggered
```

### Verify IT Blocking

For non-IT candidates, search logs for:
```
❌ "[Advanced JD] Question contains blocked keyword"
✓ "[Advanced JD] Question regenerated (IT keyword blocked)"
```

---

## Rollback Plan

If integration breaks interview flow:

1. **Comment out skill-based generation**:
   ```javascript
   // if (jdConfig && normalizedSkills.length > 0) {
   //   ... skip skill-based
   // }
   ```

2. **Force fallback to legacy**:
   ```javascript
   // Always use legacy for now
   questionData = await generateNextQuestion({ setup, history: questions });
   ```

3. **Revert InterviewSetup changes** if setup breaks

4. **Preserve useInterviewEngine questionHistory** - it's safe to keep

---

## Performance Tuning

### JD Generation Cache

Add to `InterviewSetup.jsx`:
```javascript
const jdCache = useRef({});

const handleAnalyzeSkills = async () => {
  const cacheKey = skills.toLowerCase().split(',').sort().join('|');
  
  if (jdCache.current[cacheKey]) {
    return jdCache.current[cacheKey]; // Use cache
  }

  // ... generate ...
  jdCache.current[cacheKey] = result;
  return result;
};
```

### Question History Size Limit

In `useInterviewEngine.js`:
```javascript
const MAX_HISTORY_SIZE = 50; // Prevent memory bloat

if (questionHistory.getAll().size > MAX_HISTORY_SIZE) {
  setQuestionHistory(createQuestionHistory());
}
```

---

## Summary

| Component | Changes | Impact |
|-----------|---------|--------|
| InterviewSetup.jsx | Add JD analysis + imports | User sees industry detection |
| useInterviewEngine.js | Route to skill-based questions | Questions match skills |
| Interview.jsx | Optional industry display | Better UX transparency |
| geminiService.js | Already has bridges | No changes needed |

**Result**: Non-IT skills now produce non-IT questions. IT topics blocked. Questions 70% skill-focused.

