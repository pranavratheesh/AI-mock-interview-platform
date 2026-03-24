# 🛠️ Implementation Code Snippets

This document contains exact code snippets to copy-paste into your components for integrating the Advanced Skill-Driven JD Engine.

---

## File 1: InterviewSetup.jsx

### Imports to Add (at top of file)

```javascript
import {
  normalizeSkills,
  generateCompleteSkillJD,
  detectIndustry
} from '../services/advancedJdEngine.js';
```

### State to Add (inside function component)

```javascript
const [jdConfig, setJdConfig] = useState(null);
const [industryInfo, setIndustryInfo] = useState(null);
const [isAnalyzing, setIsAnalyzing] = useState(false);
const [suggestedRoles, setSuggestedRoles] = useState([]);
```

### Handler Function to Add or Replace

Replace your existing "Analyze" button handler with this:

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
    // Fallback to existing system - interview will still work
  } finally {
    setIsAnalyzing(false);
  }
};
```

### Update Confirm Handler

Replace your existing confirm handler with this:

```javascript
const handleConfirm = () => {
  const setup = {
    skills,
    role: role || 'Professional',
    experience: experience || '0 years',
    // NEW FIELDS FROM ADVANCED JD ENGINE:
    normalizedSkills: jdConfig?.normalizedSkills || [],
    industryType: jdConfig?.config?.industryType || 'general',
    suggestedQuestionTypes: jdConfig?.config?.questionTypes || [],
    jd: jdConfig?.jd || {},
    selectedRoles: suggestedRoles,
    industry: industryInfo,
    // EXISTING FIELDS (keep as-is):
    // ... any other fields you were passing before
  };

  logger.info('[InterviewSetup] Starting interview with config', setup);
  onConfirm(setup);
};
```

### Optional: Add Visual Feedback (JSX to add in render)

Add this after your form fields but before the buttons:

```javascript
{industryInfo && (
  <div className="industry-info" style={{
    margin: '1rem 0',
    padding: '1rem',
    backgroundColor: '#f0f4f8',
    borderRadius: '8px',
    border: '1px solid #cbd5e0'
  }}>
    <p style={{ margin: '0.5rem 0' }}>
      <strong>Detected Industry:</strong> {industryInfo.industry}
    </p>
    <p style={{ margin: '0.5rem 0' }}>
      <strong>Category:</strong> {industryInfo.type.toUpperCase()}
      <span style={{ marginLeft: '0.5rem', color: '#666' }}>
        ({Math.round(industryInfo.confidence * 100)}% match)
      </span>
    </p>
  </div>
)}

{suggestedRoles.length > 0 && (
  <div className="suggested-roles" style={{
    margin: '1rem 0',
    padding: '1rem',
    backgroundColor: '#f0fdf4',
    borderRadius: '8px',
    border: '1px solid #dcfce7'
  }}>
    <p style={{ margin: '0.5rem 0', fontWeight: 'bold' }}>
      Suggested Job Roles:
    </p>
    <ul style={{ margin: '0.5rem 0', paddingLeft: '1.5rem' }}>
      {suggestedRoles.map((r, i) => (
        <li key={i} style={{ margin: '0.25rem 0' }}>{r}</li>
      ))}
    </ul>
  </div>
)}

{isAnalyzing && (
  <p style={{ margin: '1rem 0', color: '#666', fontStyle: 'italic' }}>
    🔄 Analyzing skills and generating industry insights...
  </p>
)}
```

---

## File 2: useInterviewEngine.js

### Imports to Add (at top)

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

### State to Add

Insert these inside your `useInterviewEngine` function:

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
    logger.info('[Interview Engine] Initialized with normalized skills', setup.normalizedSkills);
  }
  if (setup?.industryType) {
    setIndustryType(setup.industryType);
    logger.info('[Interview Engine] Industry type set to:', setup.industryType);
  }
  if (setup?.jd) {
    setJdConfig(setup.jd);
    logger.info('[Interview Engine] JD config loaded');
  }
}, [setup]);
```

### Replace getNextQuestion Function

This is the key function for skill-based question generation:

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
      const defaultQuestionTypes = 
        industryType === 'it' 
          ? ['mcq', 'coding', 'technical'] 
          : ['mcq', 'logical', 'skill'];
      
      const questionTypes = jdConfig.config?.questionTypes || defaultQuestionTypes;
      
      const questionType = questionTypes[Math.floor(Math.random() * questionTypes.length)];

      logger.info('[Interview Engine] Selected question type:', questionType);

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
      logger.info('[Interview Engine] Question added to history. Total asked:', questionHistory.getAll().size);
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

### Replace getFollowUp Function

Add or replace this function:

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

### Update Return Statement

Add these to your hook's return object:

```javascript
return {
  questions,
  getNextQuestion,
  getFollowUp,
  questionHistory,          // ← NEW: expose for external tracking
  normalizedSkills,         // ← NEW: expose for debugging
  industryType,             // ← NEW: expose for debugging
  // ... keep all your other existing exports
};
```

---

## File 3: Interview.jsx

### Minimal Changes Required

In most cases, Interview.jsx needs **no changes** because the routing to skill-based questions happens inside `useInterviewEngine.js`.

### However, to Display Industry Info (Optional Enhancement)

Add this to your Interview component's JSX:

```javascript
// At the top of your Interview component function:
const { 
  getNextQuestion, 
  getFollowUp,
  industryType,           // ← NEW
  normalizedSkills        // ← NEW
} = useInterviewEngine(setup);

// In your render/JSX, add industry indicator (optional):
return (
  <div className="interview-container">
    {/* Optional: Show what you're being interviewed FOR */}
    {setup?.industryType && (
      <div className="interview-meta" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '0.5rem 1rem',
        backgroundColor: '#f5f5f5',
        borderRadius: '4px',
        marginBottom: '1rem',
        fontSize: '0.9rem'
      }}>
        <span>
          📋 Role: <strong>{setup?.role || 'Professional'}</strong>
        </span>
        <span>
          🏢 Industry: <strong>{setup?.industryType?.toUpperCase() || 'General'}</strong>
        </span>
        <span>
          💼 Skills: <strong>{normalizedSkills?.length || 0}</strong>
        </span>
      </div>
    )}

    {/* ... rest of your interview UI ... */}
  </div>
);
```

### No Changes to Question Loop

Your existing question-asking logic stays exactly the same:

```javascript
// This still works EXACTLY as before:
const handleFirstQuestion = async () => {
  const q = await getNextQuestion();
  speak(q.question);
  // ... show question UI, etc.
};

// And this still works as before:
const handleFollowUp = async () => {
  const followUp = await getFollowUp(currentQuestion, userAnswer);
  speak(followUp.followUp);
};
```

---

## File 4: geminiService.js

### ⚠️ NO CHANGES NEEDED

The bridge functions are already in place:

```javascript
// These functions already exist in geminiService.js
// No modifications required

export const generateSkillBasedQuestion = async ({
  skillsList,
  jobTitle,
  industryType,
  questionType,
  previousQuestions,
  jdConfig
}) => {
  return await advancedJdEngine.generateSkillQuestions({
    normalizedSkills: skillsList,
    jobTitle,
    industryType,
    questionType,
    previousQuestions,
    jdConfig
  });
};

export const generateSkillBasedFollowUp = async ({
  skillsList,
  lastQuestion,
  candidateAnswer,
  jobTitle,
  industryType
}) => {
  return await advancedJdEngine.generateFollowUp({
    normalizedSkills: skillsList,
    lastQuestion,
    candidateAnswer,
    jobTitle,
    industryType
  });
};
```

---

## Complete Integration Checklist

Copy this checklist and verify each step:

**InterviewSetup.jsx**:
- [ ] ✅ Import `normalizeSkills`, `generateCompleteSkillJD`, `detectIndustry`
- [ ] ✅ Add state: `jdConfig`, `industryInfo`, `isAnalyzing`, `suggestedRoles`
- [ ] ✅ Add `useEffect` to initialize from setup
- [ ] ✅ Implement `handleAnalyzeSkills` function
- [ ] ✅ Update `handleConfirm` to pass `normalizedSkills`, `industryType`, `jd`
- [ ] ✅ Add visual indicators (industry, roles) if desired

**useInterviewEngine.js**:
- [ ] ✅ Import skill-based functions and `createQuestionHistory`
- [ ] ✅ Add `questionHistory` state
- [ ] ✅ Add `normalizedSkills`, `industryType`, `jdConfig` states
- [ ] ✅ Add `useEffect` to initialize from setup
- [ ] ✅ Replace `getNextQuestion` with skill-aware version
- [ ] ✅ Replace `getFollowUp` with skill-aware version
- [ ] ✅ Export new states in return

**Interview.jsx**:
- [ ] ✅ No critical changes (optional: add industry display)

**geminiService.js**:
- [ ] ✅ Verify bridge functions exist (no changes needed)

---

## Testing Your Integration

### Step 1: Test Imports

In your browser console after starting the app:

```javascript
// Should not throw errors
import { normalizeSkills } from './services/advancedJdEngine.js';
import { generateSkillBasedQuestion } from './services/geminiService.js';

console.log('✅ Imports work!');
```

### Step 2: Test Non-IT Skills

In InterviewSetup:
1. Enter skills: `Writing, Content Creation, SEO, Blogging`
2. Click "Analyze Skills"
3. Verify:
   - [ ] Industry shows "Content & Media"
   - [ ] Type shows "creative"
   - [ ] Suggested roles include "Content Writer", not "Developer"
   - [ ] Confidence ≥ 80%

### Step 3: Test Question Generation

In Interview:
1. Start interview with the setup above
2. Get first question
3. Verify:
   - [ ] Question is about content/writing, NOT about "MongoDB" or "APIs"
   - [ ] Follow-up questions match the content domain
   - [ ] No coding questions asked

### Step 4: Test IT Skills

In InterviewSetup:
1. Enter skills: `Python, React, Docker`
2. Click "Analyze Skills"
3. Verify:
   - [ ] Industry shows "Web Development" or similar
   - [ ] Type shows "it"
   - [ ] Suggested roles include "Developer", "Engineer"

### Step 5: Test Question Generation (IT)

In Interview:
1. Start interview with IT skills setup
2. Get first question
3. Verify:
   - [ ] Question is technical (coding, architecture, etc.)
   - [ ] Can ask about "APIs", "Docker", "React", etc.

---

## Common Copy-Paste Locations

### Find handleAnalyzeSkills in InterviewSetup.jsx

Search for:
```javascript
// Old implementation
const handleAnalyzeSkills = () => {
  // ...
}
```

Replace with the new version from **File 1** above.

### Find useInterviewEngine hook

Search for:
```javascript
export const useInterviewEngine = (setup) => {
  const [questions, setQuestions] = useState([]);
  // ...
  const getNextQuestion = useCallback(async () => {
```

Insert new state after `setQuestions`, and replace `getNextQuestion` function.

### Find Interview.jsx return statement

Search for:
```javascript
const { getNextQuestion, getFollowUp } = useInterviewEngine(setup);
```

Update destructuring to include `industryType, normalizedSkills`.

---

## Troubleshooting 

If you get errors, check:

1. **"normalizeSkills is not imported"** → Add import to InterviewSetup
2. **"generateSkillBasedQuestion is not found"** → Check import source is `geminiService.js`, not `advancedJdEngine.js`
3. **"setup?.normalizedSkills is undefined"** → Check InterviewSetup is passing it in `onConfirm`
4. **"jdConfig is null"** → Check that you clicked "Analyze" in setup before confirming

---

**Status**: ✅ Ready to Copy-Paste  
**Compatibility**: 100% Backward Compatible  
**Time to Integrate**: ~15-20 minutes

