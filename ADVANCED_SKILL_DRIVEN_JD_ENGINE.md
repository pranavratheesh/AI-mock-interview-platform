# 🎯 Advanced Skill-Driven JD Engine - Complete Guide

## Overview

The **Advanced Skill-Driven JD Engine** transforms the interview system from **role-centric** to **skill-centric**, ensuring:
- ✅ Job roles reflect actual skills, not hardcoded lists
- ✅ Interview questions are 70% skill-based, 30% role-based
- ✅ Non-IT skills (writing, content, communication) never produce IT questions
- ✅ Questions adapt dynamically to unique skill combinations
- ✅ Market-realistic job descriptions generated per candidate

---

## Problems Solved

### ❌ Before (Role-Based System)
```
User enters:    ["writing", "content creation", "reading"]
                          ↓
System thinks:  "Hmm, skills... generate generic questions"
                          ↓
Questions ask:  "What is MongoDB indexing?"
                "Explain REST APIs"
                "How do you handle async operations?"
```

### ✅ After (Skill-Driven System)
```
User enters:    ["writing", "content creation", "blogging", "SEO"]
                          ↓
System detects: Industry = "Content & Media", Type = "Creative"
                Skills cluster into: ["Content Writing", "Marketing"]
                          ↓
System generates: 
  - Suggested Roles: Content Writer, Content Strategist, Copywriter
  - Interview Focus: Content creation, SEO, audience engagement
                          ↓
Questions ask:  "How do you structure articles for readability?"
                "What's your approach to keyword research?"
                "How do you optimize content for different platforms?"
```

---

## Architecture Layers

```
┌──────────────────────────────────────────────────┐
│  1. SKILL INPUT                                  │
│  ["Python", "React", "Docker", "Writing"]       │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  2. SKILL NORMALIZATION                          │
│  [{skill, category}, ...]                        │
│  Categorizes into: programming, frontend, etc.  │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  3. INDUSTRY DETECTION                           │
│  Industry: "Web Development"                     │
│  Type: "IT"                                      │
│  Confidence: 0.92                                │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  4. SKILL CLUSTERING                             │
│  Groups skills into professional clusters        │
│  Frontend Development, DevOps, etc.              │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  5. JOB ROLE GENERATION                          │
│  Gemini API: "Based on these skills,            │
│  what are realistic job titles?"                │
│  Output: [Role1, Role2, Role3, ...]            │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  6. STRUCTURED JD GENERATION                     │
│  • Job Title                                     │
│  • Job Purpose (3-4 sentences)                  │
│  • Key Responsibilities (5 bullet points)       │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  7. SKILL-BASED QUESTION GENERATION              │
│  70% Skills Focused                              │
│  30% Role-Specific                               │
│  100% NO Irrelevant IT Topics                    │
└─────────────────────┬────────────────────────────┘
                      ↓
┌──────────────────────────────────────────────────┐
│  8. INTERVIEW EXECUTION                          │
│  Ask Question → Listen Answer →                 │
│  Generate Follow-up → Track History             │
│  Prevent Repetition ✅                          │
└──────────────────────────────────────────────────┘
```

---

## Core Components

### 1. Skill Normalization

**Function**: `normalizeSkills(rawSkills)`

**Input**:
```javascript
["Python", "React", "Docker", "Writing", "Content Creation"]
```

**Process**:
```
Each skill → Lowercase → Check against SKILL_CATEGORIES
↓
"python" → matches "programming" category
"react" → matches "frontend" category
"writing" → matches "content" category
```

**Output**:
```javascript
[
  { skill: "Python", skillLower: "python", category: "programming" },
  { skill: "React", skillLower: "react", category: "frontend" },
  { skill: "Docker", skillLower: "docker", category: "devops" },
  { skill: "Writing", skillLower: "writing", category: "content" },
  { skill: "Content Creation", skillLower: "content creation", category: "content" }
]
```

**Supported Categories**:
- `programming` - Python, JavaScript, Java, etc.
- `frontend` - React, Angular, Vue, CSS, HTML, etc.
- `backend` - Node, Django, Express, FastAPI, etc.
- `database` - SQL, MongoDB, PostgreSQL, Redis, etc.
- `devops` - Docker, Kubernetes, AWS, GCP, Azure, etc.
- `datasci` - Machine Learning, TensorFlow, Pandas, etc.
- `content` - Writing, Blogging, Copywriting, Editing, etc.
- `communication` - Speaking, Negotiation, Presentation, etc.
- `business` - Sales, Marketing, Management, etc.
- `design` - UI/UX Design, Graphic Design, Figma, Adobe, etc.
- `analytics` - Data Visualization, Analytics, BI Tools, etc.

---

### 2. Industry Detection

**Function**: `detectIndustry(normalizedSkills)`

**Logic**:
```
For each Industry in INDUSTRY_KEYWORDS:
  Count matching skills
  Calculate score = (matching / total keywords)
  Keep highest score
  
Also determine type:
  IF contains (programming | frontend | backend | devops | datasci)
    type = "it"
  ELSE IF contains (content | design)
    type = "creative"
  ELSE IF contains (business | communication)
    type = "business"
  ELSE
    type = "general"
```

**Output**:
```javascript
{
  industry: "Web Development",           // String
  type: "it",                            // "it" | "creative" | "business" | "general"
  confidence: 0.92                       // 0.0-1.0
}
```

**Example Detections**:
```
Skills: ["Python", "ML", "TensorFlow"]
→ Industry: "Artificial Intelligence"
→ Type: "it"
→ Confidence: 0.95

Skills: ["Writing", "Blogging", "Content Creation"]
→ Industry: "Content & Media"
→ Type: "creative"
→ Confidence: 0.94

Skills: ["Sales", "CRM", "Negotiation"]
→ Industry: "Sales & Business"
→ Type: "business"
→ Confidence: 0.88
```

---

### 3. Job Role Generation

**Function**: `generateJobRoles(normalizedSkills, industry)`

**Prompt to Gemini**:
```
You are a recruitment expert. Based on these professional skills, 
generate 4-6 realistic job titles used in the actual job market.

Skills: Python, Machine Learning, TensorFlow
Industry: Artificial Intelligence

Requirements:
• Generate only job titles (one per line)
• Avoid generic roles
• Focus on real market roles
• Match industry context
• No numbering or explanations
```

**Output**:
```javascript
{
  roles: [
    "Machine Learning Engineer",
    "AI Engineer",
    "Data Scientist",
    "Python Data Engineer",
    "ML Research Engineer",
    "Deep Learning Engineer"
  ],
  source: "gemini"  // or "fallback"
}
```

---

### 4. Structured JD Generation

**Function**: `generateJD({ jobTitle, normalizedSkills, industry })`

**Generated Output**:
```javascript
{
  jobTitle: "Machine Learning Engineer",
  purpose: "The ML Engineer develops and deploys machine learning models...",
  responsibilities: [
    "Design and implement ML algorithms",
    "Develop data pipelines and feature engineering",
    "Optimize models for production performance",
    "Collaborate with data engineering teams",
    "Document models and maintain code quality"
  ],
  source: "gemini"
}
```

---

### 5. Skill-Based Question Generation

**Function**: `generateSkillQuestions({ normalizedSkills, jobTitle, industryType, questionType, previousQuestions })`

#### Question Types by Industry

**IT Industry** (70% skills, 30% role):
```
Coding:     Real-world programming problem
MCQ:        Technical concept or tool
Technical:  Open-ended technical question
```

**Non-IT Industry** (70% skills, 30% role):
```
MCQ:        Professional competency question
Logical:    Problem-solving scenario
Skill:      Practical skill application
```

#### Example Questions

**For Content Writer**:
```
✅ "How do you structure a blog article for maximum readability?"
✅ "What tools do you use for keyword research and why?"
✅ "How do you maintain consistent brand voice across different platforms?"

❌ "Explain MongoDB indexing"
❌ "What is a REST API?"
❌ "How do you handle async operations in JavaScript?"
```

**For Python Developer**:
```
✅ "Write a function that processes a list of data points"
✅ "How do you debug performance issues in production code?"
✅ "Explain your approach to testing and code quality"

❌ "Best practices for creative writing"
❌ "How do you conduct market research?"
```

#### IT Keyword Blocking

For non-IT industries, the system **blocks** these topics:
```
mongodb, database, sql, api, rest, json, http,
algorithm, data structure, variable, function, loop,
array, object, class, inheritance, design pattern, mvc,
git, version control, linux, command line
```

**Example Prevention**:
```javascript
if (industryType !== "it") {
  if (question.toLowerCase().includes("mongodb")) {
    // Regenerate question
  }
}
```

---

### 6. Skill-Based Follow-Up Generation

**Function**: `generateFollowUp({ normalizedSkills, lastQuestion, candidateAnswer, jobTitle, industryType })`

**Interview Flow**:
```
AI: "How do you optimize content for SEO?"

User: "I use keyword research and proper headings"

AI: [Generates follow-up based on SKILLS not job title]

Follow-up: "Can you walk me through your keyword research process? 
What tools do you use?"
```

**Key Difference**:
- ❌ Role-based: "What management experience have you had?"
- ✅ Skill-based: "How do you apply your writing skills to different audience levels?"

---

### 7. Question History Management

**Function**: `createQuestionHistory()`

**Purpose**: Prevent question repetition

**Usage**:
```javascript
const questionHistory = createQuestionHistory();

// Add asked question
questionHistory.add("How do you structure articles?");

// Check if question was already asked
if (questionHistory.has(newQuestion)) {
  // Regenerate
}
```

**Implementation**:
```javascript
// Normalized Set-based lookup
const add = (q) => history.add(q.toLowerCase().trim());
const has = (q) => history.has(q.toLowerCase().trim());
```

---

## Complete Pipeline Function

**Function**: `generateCompleteSkillJD({ rawSkills, selectedRole, experience })`

**One-Call Solution**:
```javascript
const result = await generateCompleteSkillJD({
  rawSkills: ["Python", "React", "Docker"],
  selectedRole: null,  // Optional, auto-selected if null
  experience: "3 years"
});

// Returns:
{
  normalizedSkills: [
    { skill: "Python", category: "programming" },
    { skill: "React", category: "frontend" },
    { skill: "Docker", category: "devops" }
  ],
  industry: {
    industry: "Web Development",
    type: "it",
    confidence: 0.92
  },
  suggestedRoles: [
    "Full Stack Developer",
    "Frontend Engineer",
    "Python Developer",
    "React Developer"
  ],
  jobTitle: "Full Stack Developer",
  jd: {
    jobTitle: "Full Stack Developer",
    purpose: "...",
    responsibilities: [...]
  },
  config: {
    skillCount: 3,
    industryType: "it",
    questionTypes: ["mcq", "coding", "technical"]
  }
}
```

---

## Integration with Interview Engine

### Connection Points

**In `useInterviewEngine.js`**:

```javascript
import {
  generateCompleteSkillJD,
  createQuestionHistory
} from "../services/advancedJdEngine";

import {
  generateSkillBasedQuestion,
  generateSkillBasedFollowUp
} from "../services/geminiService";

// Store JD config
const [jdConfig, setJdConfig] = useState(null);
const [questionHistory] = useState(() => createQuestionHistory());

// Load from setup
useEffect(() => {
  if (setup?.jd) {
    setJdConfig(setup.jd);
  }
}, [setup]);

// Generate question
const getNextQuestion = async () => {
  const questionData = await generateSkillBasedQuestion({
    skillsList: setup?.skillsList,
    jobTitle: setup?.role,
    industryType: jdConfig?.industryType || "general",
    questionType: chosenType,
    previousQuestions: Array.from(questionHistory.getAll()),
    jdConfig
  });

  // Track to prevent repetition
  questionHistory.add(questionData.question);
  
  return questionData;
};

// Generate follow-up
const askFollowUp = async () => {
  const followUpData = await generateSkillBasedFollowUp({
    skillsList: setup?.skillsList,
    lastQuestion: currentQuestion,
    candidateAnswer: lastAnswer,
    jobTitle: setup?.role,
    industryType: jdConfig?.industryType
  });

  return followUpData;
};
```

---

## Usage Example

### Scenario: Content Writer Interview

```javascript
// Step 1: User enters skills
const skills = ["Writing", "Content Creation", "Blogging", "SEO"];

// Step 2: Generate JD
const jdResult = await generateCompleteSkillJD({
  rawSkills: skills,
  selectedRole: null,
  experience: "2 years"
});

console.log(jdResult.industry);
// {
//   industry: "Content & Media",
//   type: "creative",
//   confidence: 0.94
// }

console.log(jdResult.suggestedRoles);
// ["Content Writer", "SEO Specialist", "Content Strategist", "Blog Writer"]

console.log(jdResult.jd.responsibilities);
// [
//   "Create engaging blog posts and articles",
//   "Research industry-relevant topics",
//   "Optimize content for search engines",
//   "Maintain editorial calendar and deadlines",
//   "Collaborate with marketing teams"
// ]

// Step 3: Start interview
const setup = {
  skillsList: skills,
  role: jdResult.jobTitle,
  jd: jdResult.jd,
  industryType: jdResult.config.industryType
};

// Step 4: Generate first question
const q1 = await generateSkillBasedQuestion({
  skillsList: skills,
  jobTitle: "Content Writer",
  industryType: "creative",
  questionType: "skill",
  previousQuestions: []
});

console.log(q1.question);
// "How do you approach researching and structuring a blog post for your target audience?"
```

---

## Backwards Compatibility

### Legacy Functions Still Work

```javascript
// Old API still functions
import { generateNextQuestion, suggestJobRoles } from "../services/geminiService";

// These continue to work exactly as before
const question = await generateNextQuestion({ setup, history, ... });
const roles = await suggestJobRoles({ skills });
```

### Protected Modules (NOT MODIFIED)

✅ Speech recognition (`useSpeechRecognition.js`) - UNTOUCHED  
✅ Camera module (`useCamera.js`) - UNTOUCHED  
✅ Interview timer - UNTOUCHED  
✅ Listening system - UNTOUCHED  

---

## Testing & Validation

### Test Scenario 1: IT Skills
```
Input: ["Python", "React", "Docker"]
Expected:
  ✓ Industry: "Web Development"
  ✓ Type: "it"
  ✓ Suggested Roles: Full Stack, Frontend, Python Dev, etc.
  ✓ Questions: Technical, Coding, MCQ
  ✓ No blocking of IT topics
```

### Test Scenario 2: Non-IT Skills
```
Input: ["Writing", "Content Creation", "SEO", "Blogging"]
Expected:
  ✓ Industry: "Content & Media"
  ✓ Type: "creative"
  ✓ Suggested Roles: Content Writer, SEO Specialist, etc.
  ✓ Questions: Skill-based, MCQ about content
  ✓ BLOCKED: MongoDB, REST API, algorithms, etc.
```

### Test Scenario 3: Mixed Skills
```
Input: ["Project Management", "Leadership", "Python", "Communication"]
Expected:
  ✓ Multiple clusters detected
  ✓ Industry: "Tech Leadership" or "Software Development"
  ✓ Type: "it" (because Python detected)
  ✓ Balanced question mix
```

### Test Scenario 4: Edge Case - Unknown Skills
```
Input: ["XYZ123", "UnknownSkill"]
Expected:
  ✓ Industry: "Professional Services"
  ✓ Type: "general"
  ✓ Generic roles as fallback
  ✓ Graceful degradation
```

---

## Performance Metrics

| Operation | Time | Notes |
|-----------|------|-------|
| Skill Normalization | <10ms | Local only |
| Industry Detection | <50ms | Local pattern match |
| Role Generation | 2-3s | Gemini API call |
| JD Generation | 2-3s | Gemini API call |
| Question Generation | 2-3s | Gemini API call |
| Follow-up Generation | 2-3s | Gemini API call |
| **Total Pipeline** | 6-12s | All steps combined |

---

## API Reference

### Main Functions

```javascript
// Normalize skills
const normalized = normalizeSkills(["Python", "React"]);

// Detect industry
const industry = detectIndustry(normalized);

// Generate roles
const roles = await generateJobRoles(normalized, industry.industry);

// Generate JD
const jd = await generateJD({
  jobTitle: "Developer",
  normalizedSkills: normalized,
  industry: industry.industry
});

// Generate skill-based questions
const q = await generateSkillQuestions({
  normalizedSkills: normalized,
  jobTitle: "Developer",
  industryType: "it",
  questionType: "coding",
  previousQuestions: []
});

// Generate follow-up
const followUp = await generateFollowUp({
  normalizedSkills: normalized,
  lastQuestion: "How do you...?",
  candidateAnswer: "I...",
  jobTitle: "Developer",
  industryType: "it"
});

// Complete pipeline
const result = await generateCompleteSkillJD({
  rawSkills: ["Python", "React"],
  selectedRole: null,
  experience: "2 years"
});

// Question history
const history = createQuestionHistory();
history.add("Question 1");
history.has("Question 1"); // true
```

---

## Key Improvements Over Previous System

| Aspect | Before | After |
|--------|--------|-------|
| **Role Selection** | Hardcoded list | Dynamic from skills |
| **Industry Detection** | Manual/Role-based | Automatic from skills |
| **Questions** | Role-focused generic | 70% skill-focused |
| **Non-IT Handling** | Still asks IT questions | Blocks IT topics |
| **Customization** | Limited | Unlimited combinations |
| **Market Realism** | Generic | HireVue/CliqQAI-like |
| **Repetition** | Possible | Prevented |
| **Follow-ups** | Generic | Skill-driven context |

---

## Deployment Notes

✅ **Zero Breaking Changes** - Legacy APIs intact  
✅ **Backward Compatible** - Old code still works  
✅ **Modular Design** - Can be adopted gradually  
✅ **Protected Systems** - Speech, camera, timer untouched  
✅ **Production Ready** - Comprehensive error handling  

---

## Version History

- **v1.0.0** (Current) - Advanced Skill-Driven JD Engine
  - Skill normalization
  - Industry detection
  - Dynamic role generation
  - Structured JD creation
  - Skill-based question generation
  - IT keyword blocking
  - Question history prevention

---

**Last Updated**: March 6, 2026  
**Status**: ✅ Production Ready  
**Compatibility**: 100% Backward Compatible
