# 🚀 JD Engine - Integration Guide

## Quick Start

### Step 0: Verify Files Are Created

```bash
# Check these files exist:
✓ src/services/jdGenerationService.js  (New)
✓ src/components/InterviewSetup.jsx    (Updated)
✓ src/index.css                        (Updated)
```

### Step 1: Basic Usage in InterviewSetup.jsx

```javascript
import { generateCompleteJD } from "../services/jdGenerationService";

const handleSuggestRoles = async () => {
  setLoadingJD(true);
  
  try {
    const result = await generateCompleteJD({
      skills,
      role: form.role || null,
      experience: form.experience || "Not specified"
    });

    setIndustryData(result.industry);
    setSkillClusters(result.clusters);
    setRoleSuggestions(result.suggestedRoles);
    setJdObject(result.jd);
  } catch (error) {
    setError(`JD generation failed: ${error.message}`);
  } finally {
    setLoadingJD(false);
  }
};
```

### Step 2: Display Results to User

```jsx
{/* Show Industry Detection */}
<div className="industry-card">
  <span className="industry-name">{industryData.industry}</span>
  <span className="confidence-badge">
    {Math.round(industryData.confidence * 100)}% confidence
  </span>
</div>

{/* Show Skill Clusters */}
<div className="clusters-list">
  {skillClusters.map(cluster => (
    <div className="cluster-item">
      <strong>{cluster.cluster}</strong>
      <p className="cluster-skills">{cluster.skills.join(", ")}</p>
    </div>
  ))}
</div>

{/* Show Role Suggestions */}
<div className="role-pill-wrap">
  {roleSuggestions.map(role => (
    <button
      className={form.role === role ? "pill pill-active" : "pill"}
      onClick={() => setForm(prev => ({ ...prev, role }))}
    >
      {role}
    </button>
  ))}
</div>
```

### Step 3: Pass JD to Interview Engine

```javascript
// In handleSubmit()
onNext?.({
  fullName: form.fullName,
  email: form.email,
  skills: skills.join(", "),
  skillsList: skills,
  role: form.role,
  experience: form.experience,
  jd: jdObject,              // ← Pass JD object
  industry: industryData,    // ← Pass industry data
  clusters: skillClusters    // ← Pass clusters
  // ... other fields
});
```

---

## Component API Reference

### Main Function: `generateCompleteJD()`

```javascript
// Import
import { generateCompleteJD } from "../services/jdGenerationService";

// Usage
const result = await generateCompleteJD({
  skills: ["Python", "React", "Docker"],    // Required: String array
  role: "Full Stack Developer",             // Optional: String or null
  experience: "3 years"                      // Optional: String
});

// Return value structure
{
  jd: {
    industry: "Software Development",
    industryType: "it",
    industryConfidence: 0.92,
    cluster: "Full Stack Development",
    skills: ["Python", "React", "Docker"],
    role: "Full Stack Developer",
    experienceLevel: "Mid-Level",
    interviewFocus: [
      "Python proficiency and practical application",
      "React proficiency and practical application",
      // ... more focus areas
    ],
    clusters: [ /* array of clusters */ ]
  },
  
  industry: {
    industry: "Software Development",
    confidence: 0.92,
    type: "it"
  },
  
  clusters: [
    {
      cluster: "Backend Development",
      skills: ["Python"],
      count: 1
    },
    {
      cluster: "Frontend Development",
      skills: ["React"],
      count: 1
    },
    // ... more clusters
  ],
  
  suggestedRoles: [
    "Full Stack Developer",
    "Python Developer",
    "Frontend Engineer",
    // ... more roles
  ],
  
  rolesSource: "gemini"  // "gemini" or "fallback"
}
```

---

## Using Individual Components

### Industry Detection Only

```javascript
import { detectIndustry } from "../services/jdGenerationService";

const industry = await detectIndustry(["Python", "Django"]);
// Returns: { industry, confidence, type }
```

### Skill Clustering Only

```javascript
import { clusterSkills } from "../services/jdGenerationService";

const clusters = await clusterSkills(["React", "Python", "Docker"]);
// Returns: Array of { cluster, skills, count }
```

### Role Generation Only

```javascript
import { generateJobRoles } from "../services/jdGenerationService";

const roles = await generateJobRoles(
  ["Python", "Machine Learning"],
  "Artificial Intelligence"
);
// Returns: { roles: [...], source: "gemini"|"fallback", cached }
```

---

## Error Handling

### TRY/CATCH Pattern

```javascript
try {
  const result = await generateCompleteJD({ skills, role, experience });
  // Process result
} catch (error) {
  // Handle error
  console.error("JD Generation failed:", error.message);
  // Fallback: Use default values
  setIndustryData({ industry: "General", confidence: 0.5 });
  setRoleSuggestions(["Professional", "Specialist"]);
}
```

### Specific Error Scenarios

```javascript
// Scenario 1: Empty skills array
if (!skills || skills.length === 0) {
  setError("Please add at least one skill");
  return;
}

// Scenario 2: Gemini API key missing
// → Fallback to local role mappings (automatic)

// Scenario 3: Timeout or network error
// → Logs warning and uses fallback (automatic)
```

---

## Loading States & UI Patterns

### Show Loading Indicator

```jsx
{loadingJD ? (
  <div className="loading-spinner">
    <p>Analyzing skills and generating roles...</p>
  </div>
) : (
  <div>
    {/* Show results */}
  </div>
)}
```

### Disable Button During Loading

```jsx
<button
  onClick={handleSuggestRoles}
  disabled={loadingJD}
>
  {loadingJD ? "Analyzing..." : "Analyze Skills & Generate Roles"}
</button>
```

### Show Error Messages

```jsx
{error && (
  <p className="alert alert-error">
    {error}
  </p>
)}
```

---

## Conditional Rendering

### Show Only When Data Exists

```jsx
{/* Only show industry card if data exists */}
{industryData && (
  <div className="industry-card">
    <span className="industry-name">{industryData.industry}</span>
    <span className="confidence-badge">
      {Math.round(industryData.confidence * 100)}% confidence
    </span>
  </div>
)}

{/* Only show clusters if they exist */}
{skillClusters.length > 0 && (
  <div className="clusters-list">
    {skillClusters.map((cluster, idx) => (
      <div key={idx} className="cluster-item">
        <strong>{cluster.cluster}</strong>
        <p className="cluster-skills">{cluster.skills.join(", ")}</p>
      </div>
    ))}
  </div>
)}

{/* Only show roles if they exist */}
{roleSuggestions.length > 0 && (
  <div className="role-pill-wrap">
    {roleSuggestions.map(role => (
      <button key={role} className="pill">
        {role}
      </button>
    ))}
  </div>
)}
```

---

## State Management

### Initialize State

```javascript
const [industryData, setIndustryData] = useState(null);
const [skillClusters, setSkillClusters] = useState([]);
const [roleSuggestions, setRoleSuggestions] = useState([]);
const [jdObject, setJdObject] = useState(null);
const [loadingJD, setLoadingJD] = useState(false);
const [error, setError] = useState("");
```

### Update State After JD Generation

```javascript
setIndustryData(result.industry);
setSkillClusters(result.clusters);
setRoleSuggestions(result.suggestedRoles);
setJdObject(result.jd);
```

### Reset State on Skills Change

```javascript
const handleSkillsChange = () => {
  setIndustryData(null);
  setSkillClusters([]);
  setRoleSuggestions([]);
  setJdObject(null);
  setShowJDSummary(false);
};
```

---

## CSS Classes Reference

### Container

```css
.jd-summary-section {
  /* Main JD summary container */
  /* Background: gradient purple/blue */
  /* Padding: 1.2rem */
}
```

### Industry Card

```css
.industry-card {
  /* Industry detection display */
  /* Border: 1px solid rgba(127, 124, 255, 0.15) */
}

.industry-name {
  /* Large, bright industry name */
  /* Color: var(--primary) */
  /* Font-size: 1.3rem */
}

.confidence-badge {
  /* Confidence score display */
  /* Background: green-ish gradient */
  /* Color: #5ee7a2 */
  /* Border-radius: 20px */
}
```

### Clusters

```css
.clusters-list {
  /* Flex column, gap 0.8rem */
}

.cluster-item {
  /* Individual cluster display */
  /* Border-left: 3px solid var(--primary) */
  /* Background: rgba(127, 124, 255, 0.05) */
}

.cluster-skills {
  /* Skills list in cluster */
  /* Color: var(--muted) */
  /* Font-size: 0.9rem */
}
```

### Roles

```css
.role-pill-wrap {
  /* Container for role pills */
  /* Flex wrap */
}

.pill {
  /* Individual role button */
  /* Rounded, pill-shaped */
}

.pill-active {
  /* Selected role */
  /* Background: var(--primary) */
  /* Color: white */
}
```

---

## Testing Examples

### Test 1: Frontend Developer

```javascript
// User enters: React, JavaScript, CSS, HTML, Tailwind
const result = await generateCompleteJD({
  skills: ["React", "JavaScript", "CSS", "HTML", "Tailwind"],
  role: null,
  experience: "2 years"
});

// Expected:
// - industry: "Web Development" (confidence > 0.9)
// - cluster: "Frontend Development"
// - roles: ["Frontend Engineer", "React Developer", ...]
```

### Test 2: Data Scientist

```javascript
// User enters: Python, Machine Learning, TensorFlow, Pandas
const result = await generateCompleteJD({
  skills: ["Python", "Machine Learning", "TensorFlow", "Pandas"],
  role: null,
  experience: "3-5 years"
});

// Expected:
// - industry: "Artificial Intelligence" (confidence > 0.95)
// - cluster: "Data Science"
// - experienceLevel: "Mid-Level"
// - roles: ["Data Scientist", "ML Engineer", "AI Engineer", ...]
```

### Test 3: Sales Professional

```javascript
// User enters: Sales, CRM, Negotiation, Communication
const result = await generateCompleteJD({
  skills: ["Sales", "CRM", "Negotiation", "Communication"],
  role: null,
  experience: "5+ years"
});

// Expected:
// - industry: "Sales" (confidence > 0.85)
// - cluster: "Sales & Business"
// - experienceLevel: "Senior"
// - roles: ["Sales Executive", "Account Manager", ...]
```

---

## Debugging Checklist

- [ ] `.env` file has `VITE_GEMINI_API_KEY` set
- [ ] `jdGenerationService.js` imported correctly in `InterviewSetup.jsx`
- [ ] State variables initialized (industryData, skillClusters, etc.)
- [ ] `handleSuggestRoles()` function calls `generateCompleteJD()`
- [ ] CSS classes exist in `index.css` (.jd-summary-section, etc.)
- [ ] Error states handled with try/catch
- [ ] Loading states shown during API calls
- [ ] Results displayed conditionally ({industryData && ...})
- [ ] JD object passed to next step in handleSubmit()
- [ ] No console errors related to missing imports

---

## Performance Optimization

### Memoize Expensive Operations

```javascript
import { useMemo } from 'react';

// Memoize clustered data
const memoizedClusters = useMemo(
  () => skillClusters,
  [skillClusters]
);

// Memoize role suggestions
const memoizedRoles = useMemo(
  () => roleSuggestions,
  [roleSuggestions]
);
```

### Debounce Frequent Calls

```javascript
import { useCallback } from 'react';

const debouncedSuggestRoles = useCallback(async () => {
  // Add 500ms delay before calling
  setTimeout(() => handleSuggestRoles(), 500);
}, []);
```

### Use Caching

```javascript
// First call for ["React", "Python"]
const result1 = await generateJobRoles(["React", "Python"], "Web");
// Time: ~3s (Gemini API)

// Second call with same skills (different order)
const result2 = await generateJobRoles(["Python", "React"], "Web");
// Time: <100ms (Cache hit)
```

---

## Troubleshooting

### Problem: JD generation is very slow

**Cause**: First-ever call or Gemini API latency  
**Solution**: Wait 3-8 seconds, then results are cached for future calls

### Problem: Empty role suggestions

**Cause**: Unknown skills or Gemini API key missing  
**Solution**: Check `.env` for VITE_GEMINI_API_KEY, check browser console for errors

### Problem: Industry confidence very low (< 0.5)

**Cause**: Ambiguous or rare skill combination  
**Solution**: Normal behavior, user can manually select industry or clarify skills

### Problem: CSS not applying (cards look plain)

**Cause**: CSS not linked or classes misspelled  
**Solution**: Check src/index.css for `.jd-summary-section`, `.industry-card`, `.cluster-item`

### Problem: Error "generateCompleteJD is not a function"

**Cause**: Import statement wrong or file not found  
**Solution**: Check `src/services/jdGenerationService.js` exists and import path is correct

---

## Production Checklist

- [ ] JD system works with Gemini API
- [ ] Fallback system works when API unavailable
- [ ] Caching system improves performance
- [ ] UI displays correctly on mobile/tablet
- [ ] Error handling doesn't break interview flow
- [ ] JD data passes correctly to interview engine
- [ ] No console errors or warnings
- [ ] Load times acceptable (<8s)
- [ ] All CSS classes properly scoped
- [ ] Protected modules untouched (speech, camera)

---

## Next Steps

1. **Test** the JD system with sample skill combinations
2. **Integrate** with Interview.jsx to use JD during questions
3. **Monitor** performance and cache hits via logger
4. **Collect** user feedback on suggested roles
5. **Refine** LOCAL_ROLE_MAPPINGS based on usage patterns
6. **Consider** v2 features (persistent cache, salary estimation, etc.)

---

**Version**: 1.0.0  
**Status**: ✅ Ready to Use  
**Date**: March 6, 2026
