# 📚 Advanced JD Engine - Quick Reference & Troubleshooting

## Quick Reference

### One-Liner: Generate Complete JD from Skills

```javascript
import { generateCompleteSkillJD } from '../services/advancedJdEngine.js';

const config = await generateCompleteSkillJD({
  rawSkills: ['Python', 'React', 'Docker'],
  selectedRole: null,  // Auto-select from skills
  experience: '3 years'
});

// Use config in Interview:
// config.normalizedSkills, config.industryType, config.suggestedRoles
```

---

### Common Integration Patterns

#### Pattern 1: Setup → Interview Flow

```javascript
// InterviewSetup.jsx
const handleConfirm = () => {
  const jdResult = await generateCompleteSkillJD({
    rawSkills: skills.split(','),
    selectedRole: role,
    experience
  });

  // Pass to interview
  onConfirm({
    ...existingSetup,
    normalizedSkills: jdResult.normalizedSkills,
    industryType: jdResult.config.industryType
  });
};

// useInterviewEngine.js receives and uses it
```

#### Pattern 2: Check Industry Type in Question Generation

```javascript
// Inside useInterviewEngine.js getNextQuestion()
const questionType = 
  industryType === 'it' 
    ? ['mcq', 'coding', 'technical'][Math.random() * 3]
    : ['mcq', 'logical', 'skill'][Math.random() * 3];

const question = await generateSkillBasedQuestion({
  skillsList: normalizedSkills,
  jobTitle: setup.role,
  industryType: industryType,      // ← This controls question type
  questionType: questionType,
  previousQuestions: [...questionHistory.getAll()]
});
```

#### Pattern 3: Prevent Question Repetition

```javascript
// Initialize once
const [questionHistory] = useState(() => createQuestionHistory());

// After getting question
questionHistory.add(newQuestion.question);

// Check before showing duplicate
if (questionHistory.has(potentialDuplicate)) {
  // Regenerate
}
```

#### Pattern 4: Fallback to Legacy System

```javascript
let questionData;
try {
  // Try new skill-based system
  if (jdConfig && normalizedSkills.length > 0) {
    questionData = await generateSkillBasedQuestion({...});
  } else {
    throw new Error('JD config missing');
  }
} catch (error) {
  // Fallback to legacy
  logger.warn('Falling back to legacy question generation');
  questionData = await generateNextQuestion({setup, history: questions});
}
```

---

## Troubleshooting

### ❌ Problem: "normalizeSkills is not a function"

**Cause**: Missing import  
**Fix**:
```javascript
// Add to imports
import {
  normalizeSkills,
  generateCompleteSkillJD,
  createQuestionHistory
} from '../services/advancedJdEngine.js';
```

---

### ❌ Problem: "industryType is undefined"

**Cause**: Setup doesn't have industryType field  
**Fix**:
```javascript
// In InterviewSetup handleConfirm:
onConfirm({
  ...setup,
  industryType: jdConfig?.config?.industryType || 'general'  // ← Add this
});
```

---

### ❌ Problem: Non-IT candidate still gets IT questions

**Cause**: Skill-based generation not active  
**Fix**: Check if `jdConfig` is set:
```javascript
// In useInterviewEngine getNextQuestion:
console.log('JD Config:', jdConfig);
console.log('Normalized Skills:', normalizedSkills);

// Should see data logged, not null/undefined
// If null, InterviewSetup didn't pass it properly
```

---

### ❌ Problem: "generateSkillBasedQuestion is not a function"

**Cause**: Import from wrong file  
**Fix**:
```javascript
// WRONG:
import { generateSkillBasedQuestion } from '../services/advancedJdEngine.js';

// RIGHT:
import { generateSkillBasedQuestion } from '../services/geminiService.js';
// (it bridges to advancedJdEngine internally)
```

---

### ❌ Problem: Blank suggested roles

**Cause**: Gemini API failed, fallback triggered  
**Fix**: Check API key in `geminiService.js`:
```javascript
// In geminiService.js
const GEMINI_API_KEY = process.env.VITE_GEMINI_API_KEY;
if (!GEMINI_API_KEY) {
  console.error('Missing GEMINI_API_KEY');
  // Falls back to hardcoded roles
}
```

---

### ❌ Problem: Question repetition happening

**Cause**: questionHistory not being used  
**Fix**: Ensure it's added after question generation:
```javascript
// WRONG:
const q = await getNextQuestion();
// Forgot to track!

// RIGHT:
const q = await getNextQuestion();
questionHistory.add(q.question);  // ← Must add this line
```

---

### ❌ Problem: "Cannot read property 'getAll' of undefined"

**Cause**: questionHistory not initialized  
**Fix**:
```javascript
// Must initialize at hook level
const [questionHistory] = useState(() => createQuestionHistory());

// Then use it
const prevQuestions = Array.from(questionHistory.getAll());
```

---

## Common Scenarios & Solutions

### Scenario 1: User enters invalid skills

```javascript
const skills = ['XYZ123', 'UnknownSkill'];
const result = await generateCompleteSkillJD({ rawSkills: skills });

// Result:
// ✓ normalizedSkills: [] (both unknown)
// ✓ industryType: "general" (fallback)
// ✓ suggestedRoles: ["Professional", "Consultant"] (generic fallback)
// ✓ Interview still works (uses generic questions)
```

### Scenario 2: Mixed IT + Non-IT skills

```javascript
const skills = ['Python', 'Leadership', 'Communication'];
const result = await generateCompleteSkillJD({ rawSkills: skills });

// Result:
// ✓ industryType: "it" (because Python detected)
// ✓ suggestedRoles: Mix of tech leads, engineering managers
// ✓ Questions: Technical + Leadership mix
```

### Scenario 3: Exactly non-IT skills

```javascript
const skills = ['Writing', 'Editing', 'Content Strategy', 'SEO'];
const result = await generateCompleteSkillJD({ rawSkills: skills });

// Result:
// ✓ industryType: "creative" (NOT "it")
// ✓ suggestedRoles: Content Writer, Copywriter, Editor
// ✓ Questions: Content-focused ONLY
// ✓ IT topics: BLOCKED
```

---

## API Reference Quick Lookup

### normalizeSkills()
```javascript
Input:  ['Python', 'React', 'Writing']
Output: [
  { skill: 'Python', skillLower: 'python', category: 'programming' },
  { skill: 'React', skillLower: 'react', category: 'frontend' },
  { skill: 'Writing', skillLower: 'writing', category: 'content' }
]
Time:   <10ms (local)
```

### detectIndustry()
```javascript
Input:  normalized skills array
Output: { 
  industry: 'Web Development',
  type: 'it',
  confidence: 0.92
}
Time:   <50ms (local)
```

### generateJobRoles()
```javascript
Input:  (normalizedSkills, industry)
Output: {
  roles: ['Role1', 'Role2', ...],
  source: 'gemini' | 'fallback'
}
Time:   2-3s (Gemini API)
```

### generateJD()
```javascript
Input:  { jobTitle, normalizedSkills, industry }
Output: {
  jobTitle: 'Full Stack Developer',
  purpose: '...',
  responsibilities: [...]
}
Time:   2-3s (Gemini API)
```

### generateSkillQuestions()
```javascript
Input:  {
  normalizedSkills,
  jobTitle,
  industryType,
  questionType: 'mcq' | 'coding' | 'logical',
  previousQuestions: Set<string>
}
Output: {
  question: '...',
  format: 'mcq',
  explanation: '...'
}
Time:   2-3s (Gemini API)
Blocks: IT keywords if industryType !== 'it'
```

### generateFollowUp()
```javascript
Input:  {
  normalizedSkills,
  lastQuestion,
  candidateAnswer,
  jobTitle,
  industryType
}
Output: {
  followUp: '...',
  explanation: '...'
}
Time:   2-3s (Gemini API)
```

### generateCompleteSkillJD()
```javascript
Input:  {
  rawSkills: ['Python', 'React'],
  selectedRole: null,
  experience: '2 years'
}
Output: {
  normalizedSkills: [...],
  industry: {...},
  suggestedRoles: [...],
  jobTitle: 'Full Stack Developer',
  jd: {...},
  config: {
    skillCount: 2,
    industryType: 'it',
    questionTypes: ['mcq', 'coding', 'technical']
  }
}
Time:   6-12s (combined Gemini calls)
```

### createQuestionHistory()
```javascript
Usage:
  const history = createQuestionHistory();
  history.add(question);           // Track question
  history.has(question);           // Check if asked
  history.getAll();                // Get Set of all
  
Time:   O(1) for add/has
```

---

## Data Flow Cheat Sheet

```
Raw Skills Input
      ↓
normalizeSkills()
  → Normalized array
      ↓
detectIndustry()
  → Industry type (it/creative/business/general)
      ↓
generateJobRoles() [Gemini]
  → Suggested roles list
      ↓
generateJD() [Gemini]
  → Job description object
      ↓
generateSkillQuestions() [Gemini] ← IT blocking here
  → Question text
      ↓
createQuestionHistory()
  → Set of asked questions
      ↓
generateFollowUp() [Gemini]
  → Context-aware follow-up
```

---

## Performance Tips

### 1. Cache JD Results

In InterviewSetup:
```javascript
const jdCache = useRef(new Map());

const getCachedJD = async (skills) => {
  const key = skills.sort().join('|');
  if (jdCache.current.has(key)) {
    return jdCache.current.get(key);
  }
  
  const result = await generateCompleteSkillJD({ rawSkills: skills });
  jdCache.current.set(key, result);
  return result;
};
```

### 2. Lazy Load Role Suggestions

```javascript
// Show normalized skills immediately
const normalized = normalizeSkills(skills);
setNormalizedSkills(normalized);

// Load roles in background (don't block UI)
setTimeout(async () => {
  const roles = await generateJobRoles(normalized);
  setSuggestedRoles(roles);
}, 0);
```

### 3. Progressive Question History

```javascript
// Don't pass ALL previous questions to every call
// Only last 5-10 relevant ones
const recentQuestions = Array.from(questionHistory.getAll())
  .slice(-10);  // ← Limit to 10 most recent

const question = await generateSkillBasedQuestion({
  previousQuestions: recentQuestions
});
```

---

## Validation Checklist

Before deploying:

- [ ] normalizeSkills handles empty array
- [ ] detectIndustry doesn't crash on unknown skills
- [ ] generateJobRoles has Gemini API fallback
- [ ] generateJD handles null industry gracefully
- [ ] generateSkillQuestions blocks IT keywords for non-IT
- [ ] questionHistory prevents duplicates
- [ ] generateFollowUp uses correct industry context
- [ ] Interview flow doesn't break without JD config
- [ ] All console.log removed (or convert to logger)
- [ ] Error handling in place for API failures

---

## Testing Commands

### Test in Browser Console

```javascript
// After InterviewSetup loads
const { generateCompleteSkillJD } = window.advancedJdEngine;

// Test with content writer skills
generateCompleteSkillJD({
  rawSkills: ['writing', 'content creation', 'seo'],
  selectedRole: null,
  experience: '2 years'
}).then(result => {
  console.log('Industry:', result.industry);
  console.log('Roles:', result.suggestedRoles);
  console.log('Question types:', result.config.questionTypes);
});

// Verify IT blocking
generateSkillQuestions({
  normalizedSkills: [{skill: 'writing', category: 'content'}],
  jobTitle: 'Content Writer',
  industryType: 'creative',
  questionType: 'skill',
  previousQuestions: new Set()
}).then(q => console.log('Question:', q.question));
```

---

## Version Compatibility

| Component | Version | Status |
|-----------|---------|--------|
| React | 18.3.1 | ✅ Compatible |
| Vite | 5.4.14 | ✅ Compatible |
| Gemini API | 1.5-Flash | ✅ Compatible |
| Web Speech API | Standard | ✅ Untouched |
| MediaDevices API | Standard | ✅ Untouched |

---

## Support & Debugging

### Enable Debug Mode

Add to top of any component:
```javascript
const DEBUG = true;

if (DEBUG) {
  console.log = (...args) => {
    console.error('[DEBUG]', ...args);
  };
}
```

### Check Integration Status

```javascript
// Verify all imports work
import { generateCompleteSkillJD } from '../services/advancedJdEngine.js';
import { generateSkillBasedQuestion } from '../services/geminiService.js';

console.log('✓ generateCompleteSkillJD:', typeof generateCompleteSkillJD);
console.log('✓ generateSkillBasedQuestion:', typeof generateSkillBasedQuestion);

// Both should show "function"
```

### Verify JD Config Flow

```javascript
// In Interview.jsx render:
{setup?.normalizedSkills && (
  <div>
    <p>Skills: {setup.normalizedSkills.length}</p>
    <p>Industry: {setup.industryType}</p>
    <p>Role: {setup.role}</p>
  </div>
)}
```

---

**Last Updated**: March 6, 2026  
**Status**: ✅ Production Ready  
**Compatibility**: 100% Backward Compatible

