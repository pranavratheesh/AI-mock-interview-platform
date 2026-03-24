# 🎯 Skill-Driven Question Generation - Abstract & Core Concept

## Executive Summary

The **Skill-Driven Question Generation System** transforms interview assessment from **role-based generic questioning** to **skill-centric adaptive questioning** by analyzing candidate skills, detecting professional context, and generating contextually appropriate interview questions that are 70% skill-focused and 30% role-specific.

---

## Core Problem Statement

**Legacy System** (Role-Based):
```
Input: Skills = ["Writing", "Content", "SEO"]
       ↓
Role Detection: Generic "Professional"
       ↓
Output: "What is MongoDB indexing?" ❌ IRRELEVANT
```

**New System** (Skill-Driven):
```
Input: Skills = ["Writing", "Content", "SEO"]
       ↓
Skill Analysis: Writing (content category), SEO (analytics category)
Industry Detection: "Content & Media" industry, "creative" type
       ↓
Output: "How do you approach SEO strategy for content?" ✅ RELEVANT
```

---

## System Architecture (The 10-Layer Pipeline)

```
┌─────────────────────────────────────────┐
│ 1. SKILL NORMALIZATION                 │
│ Raw input → Categorize into 10 types   │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 2. INDUSTRY DETECTION                  │
│ Skills → Auto-detect industry + type   │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 3. JOB ROLE GENERATION                 │
│ Skills + Industry → Generate roles     │
├─ Via Gemini API (with fallback)        │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 4. STRUCTURAL JD CREATION              │
│ Purpose + Responsibilities              │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 5. SKILL-BASED QUESTION GENERATION     │
│ 70% Skills + 30% Role (Gemini)         │
├─ Question Type: MCQ, Coding, Logical   │
├─ IT Blocking (if non-IT candidate)    │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 6. QUESTION HISTORY TRACKING           │
│ Set-based deduplication (O(1))          │
├─ Prevent repetition in same interview  │
└─────────────────┬───────────────────────┘
                  ↓
┌─────────────────────────────────────────┐
│ 7. SKILL-BASED FOLLOW-UPS              │
│ Context-aware, industry-aligned        │
└─────────────────────────────────────────┘
```

---

## Key Innovation: 70/30 Split Formula

### Question Generation Prompt Template

```
Generate a [QUESTION_TYPE] question that:

70% focuses on these SKILLS: [skill1, skill2, skill3]
30% focuses on this ROLE: [job_title]

For [INDUSTRY_TYPE] industry type.

CONSTRAINT: Do NOT include [IT_BLOCKED_TOPICS]
```

### Example Outputs

**For Content Writer** (70% skills, 30% role):
```
❌ Old: "Explain databases and indexing strategy"
✅ New: "How do you structure content for different audience segments?" 
        (70% writing skill + 30% strategic role context)
```

**For Full Stack Developer** (70% skills, 30% role):
```
❌ Old: "Tell me about your experience"
✅ New: "Write a React component that fetches data and handles loading states"
        (70% React/Frontend skills + 30% real job task)
```

---

## Core Components Explained

### 1. Skill Normalization
**What it does**: Converts raw skill input into categorized, queryable format

**Example**:
```javascript
Input:  ["Python", "React", "Writing"]

Process: 
  "Python" → category: "programming"
  "React" → category: "frontend"
  "Writing" → category: "content"

Output: [
  { skill: "Python", category: "programming" },
  { skill: "React", category: "frontend" },
  { skill: "Writing", category: "content" }
]
```

### 2. Industry Detection
**What it does**: Automatically determines what industry candidate works in

**Logic**:
- Count matching skills against industry keywords
- Calculate confidence score (0.0-1.0)
- Determine type: "it" | "creative" | "business" | "general"

**Example**:
```javascript
Input:  [Python, React, Docker]

Output: {
  industry: "Web Development",
  type: "it",
  confidence: 0.92
}

Decision: Questions CAN include IT topics ✅
```

### 3. IT Keyword Blocking
**What it does**: Prevents irrelevant IT topics for non-IT candidates

**Blocked Keywords** (if industry type ≠ "it"):
```
mongodb, database, sql, api, rest, json, http,
algorithm, data structure, variable, function, 
loop, array, object, class, git, linux, etc.
```

**Example**:
```javascript
Input: Skills = ["Writing", "Content"]
       Question = "Explain MongoDB indexing"
       
CHECK: industryType = "creative" (NOT "it")
CHECK: "mongodb" in IT_KEYWORDS = true

RESULT: ❌ Question REJECTED
        Regenerate with appropriate topic
```

### 4. Question History Prevention
**What it does**: Never asks same question twice in one interview

**Implementation**:
```javascript
// Initialize
const history = new Set();

// After asking question
history.add("How do you structure content?");

// Before asking new question
if (history.has(nextQuestion)) {
  // Regenerate
}
```

---

## Data Flow Through Interview

```
STEP 1: User enters skills in InterviewSetup
        ↓
        normalizeSkills() → Categorized skills
        ↓
        
STEP 2: Analyze phase runs
        ↓
        detectIndustry() → Industry + Type
        generateJobRoles() → Role suggestions
        generateJD() → Job description
        ↓
        
STEP 3: Interview starts
        ↓
        useInterviewEngine receives:
          - normalizedSkills
          - industryType
          - jdConfig
        ↓
        
STEP 4: Question loop begins
        ↓
        generateSkillBasedQuestion({
          normalizedSkills,
          jobTitle,
          industryType,
          questionType,
          previousQuestions: history.getAll()  ← Prevents repetition
        })
        ↓
        
STEP 5: Question asked to candidate
        ↓
        
STEP 6: generateSkillBasedFollowUp runs
        ↓
        Context-aware follow-up (skill-focused)
        ↓
        
STEP 7: Loop to Step 4 (next question)
        ↓
        IF history.has(nextQuestion) → regenerate
```

---

## Technical Entry Points

### In `geminiService.js`:
```javascript
// Bridge functions that route to advancedJdEngine
export const generateSkillBasedQuestion = async ({
  skillsList,           // Array of normalized skills
  jobTitle,            // Role being interviewed for
  industryType,        // "it" | "creative" | "business" | "general"
  questionType,        // "mcq" | "coding" | "logical" | "skill"
  previousQuestions,   // Set of already-asked questions
  jdConfig             // Full JD configuration
}) => {
  // Calls advancedJdEngine.generateSkillQuestions()
}

export const generateSkillBasedFollowUp = async ({
  skillsList,
  lastQuestion,
  candidateAnswer,
  jobTitle,
  industryType
}) => {
  // Calls advancedJdEngine.generateFollowUp()
}
```

### In `advancedJdEngine.js`:
```javascript
// Core function that generates questions
export const generateSkillQuestions = async ({
  normalizedSkills,
  jobTitle,
  industry,
  questionType,
  previousQuestions,
  industryType
}) => {
  // 1. Validate industry type
  // 2. Build 70/30 prompt
  // 3. Call Gemini API
  // 4. Block IT keywords if needed
  // 5. Regenerate if blocked
  // 6. Return with source
}
```

### In `useInterviewEngine.js`:
```javascript
// Receives JD config from setup
const [jdConfig, setJdConfig] = useState(null);
const [industryType, setIndustryType] = useState('general');
const [questionHistory] = useState(() => createQuestionHistory());

// Routes questions through skill-based system
const getNextQuestion = async () => {
  if (jdConfig && normalizedSkills.length > 0) {
    // Use skill-based generation
    const q = await generateSkillBasedQuestion({
      skillsList: normalizedSkills,
      jobTitle: setup.role,
      industryType: industryType,
      questionType: selectedType,
      previousQuestions: Array.from(questionHistory.getAll())
    });
    questionHistory.add(q.question); // Track to prevent repetition
  } else {
    // Fallback to legacy system
    const q = await generateNextQuestion({ setup, history });
  }
}
```

---

## Key Differences: Before vs After

| Aspect | Legacy System | New System |
|--------|--------------|-----------|
| **Question Focus** | Generic role | 70% skill-specific |
| **Content Writer Gets** | IT questions | Content + SEO questions |
| **Role Determination** | Hardcoded 5 options | Dynamic from skills |
| **Follow-ups** | Generic | Skill-context aware |
| **Repetition** | Possible | Prevented |
| **Industry Logic** | Inferred from role | Detected from skills |
| **Adaptation** | Fixed per role | Unique per skill combo |

---

## Example Interview Flow

### Scenario: Content Writer with ["Writing", "Content Strategy", "SEO"]

```
SETUP PHASE:
  Input: ["Writing", "Content Strategy", "SEO"]
  ↓
  normalizeSkills() → [
    { skill: "Writing", category: "content" },
    { skill: "Content Strategy", category: "business" },
    { skill: "SEO", category: "analytics" }
  ]
  ↓
  detectIndustry() → {
    industry: "Content & Media",
    type: "creative",
    confidence: 0.96
  }
  ↓
  suggestedRoles: ["Content Writer", "SEO Specialist", "Content Strategist"]

INTERVIEW PHASE - Question 1:
  generateSkillBasedQuestion({
    normalizedSkills: [Writing, Content Strategy, SEO],
    jobTitle: "Content Writer",
    industryType: "creative",
    questionType: "skill",
    previousQuestions: []
  })
  ↓
  PROMPT: "70% about writing/content skills, 30% about content strategist role"
  BLOCK: No IT topics (mongodb, apis, algorithms, etc.)
  ↓
  OUTPUT: "How do you approach creating a content strategy for a new blog?"
  ✅ Relevant to skills + role

INTERVIEW PHASE - Question 2:
  generateSkillBasedFollowUp({
    lastQuestion: "How do you approach creating a content strategy...",
    candidateAnswer: "I start by understanding the target audience...",
    industryType: "creative"
  })
  ↓
  OUTPUT: "Can you tell me more about how you research your target audience?"
  ✅ Builds on their answer + maintains skill context

INTERVIEW PHASE - Question 3:
  generateSkillBasedQuestion({
    ...,
    previousQuestions: [
      "How do you approach creating a content strategy...",
      "Can you tell me more about how you research..."
    ]
  })
  ↓
  OUTPUT: "What tools and processes do you use for SEO keyword research?"
  ✅ Different question (not in history), still skill-focused
```

---

## Critical Design Decisions

### Decision 1: 70/30 Split
**Why**: Balance between skill validation and role alignment
- 70% ensures questions match candidate's actual skills
- 30% provides role context and job relevance
- Result: Interview feels both fair and purposeful

### Decision 2: IT Keyword Blocking
**Why**: Prevent irrelevant technical questions
- Content writers don't code → No coding questions
- System detects industry type FIRST
- Only IT industry type allows IT topics
- Prevents: "Explain REST APIs to a content writer" ❌

### Decision 3: Set-Based History
**Why**: O(1) lookup prevents repetition efficiently
- Normalized Set for case-insensitive matching
- Maximum history: ~100 questions
- Perfect for typical 30-45 min interview

### Decision 4: Fallback Chain
**Why**: Interview never breaks
- Gemini API fails? Use local fallback bank
- JD config missing? Use legacy system
- Network error? Continue with what's available
- Result: Resilient system

---

## Quick Reference for Referring to Claude

### When You Need to Explain It:

**Short Version** (1 sentence):
"The system generates interview questions that are 70% focused on candidate skills and 30% role-specific, with automatic IT topic blocking for non-IT candidates."

**Medium Version** (1 paragraph):
"We replaced hardcoded role-based questions with a skill-driven system that: (1) normalizes raw skills into categories, (2) detects industry automatically, (3) generates questions 70% skill-focused and 30% role-specific via Gemini API, (4) blocks IT topics for non-IT candidates, (5) prevents repetition with Set-based history, and (6) maintains fallbacks for API failures."

**Long Version** (Full abstract above):
Use the complete abstract for detailed discussion.

### When Discussing Implementation:

**File Structure**:
- Core engine: `src/services/advancedJdEngine.js` (10 layers, 650 lines)
- Bridges: `src/services/geminiService.js` (2 functions connecting to engine)
- Integration: `src/hooks/useInterviewEngine.js` (receives JD config, routes questions)
- Setup: `src/components/InterviewSetup.jsx` (triggers analysis)

**Key Functions**:
1. `normalizeSkills(rawSkills)` - Categorize
2. `detectIndustry(normalizedSkills)` - Detect industry + type
3. `generateSkillQuestions(config)` - Generate question (with 70/30 split)
4. `generateFollowUp(config)` - Context-aware follow-ups
5. `createQuestionHistory()` - Prevent repetition

**Data Flow**:
Raw Skills → Normalize → Detect Industry → Pass to Interview → Route through Skill-Based Questions → Track History → Prevent Repetition → Ask Smart Follow-ups

---

## Use Cases for This Abstract

1. **Explaining to non-technical stakeholders**: Use "Short Version"
2. **Technical design review**: Use "Medium Version" + "System Architecture"
3. **Code review discussion**: Use "Technical Entry Points" section
4. **Onboarding new developers**: Use "Core Components Explained"
5. **Future enhancement planning**: Use "Data Flow" section
6. **Bug fixing**: Use "Critical Design Decisions" for context

---

**This abstract can be copied and pasted when discussing the system with Claude or other team members.**

