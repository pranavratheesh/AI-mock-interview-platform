# 🚀 Quick Reference Guide - AI Interview App

## Installation (30 seconds)

```bash
npm install
cp .env.example .env
# Add VITE_GEMINI_API_KEY to .env
npm run dev
```

Navigate to http://localhost:5173

---

## 20 Features at a Glance

| # | Feature | Status | Key File |
|---|---------|--------|----------|
| 1 | Duration Selector (15/30/45/60 min) | ✅ | InterviewSetup.jsx |
| 2 | Human-like Greeting Flow | ✅ | useInterviewEngine.js |
| 3 | Question Memory (No Repeats) | ✅ | storageService.js |
| 4 | Skill-Based Role Generation | ✅ | geminiService.js |
| 5 | Skill Tag Input UI | ✅ | InterviewSetup.jsx |
| 6 | Name & Email Validation | ✅ | InterviewSetup.jsx |
| 7 | Intelligent Question Flow | ✅ | useInterviewEngine.js |
| 8 | Adaptive Follow-ups | ✅ | geminiService.js |
| 9 | Question Types (MCQ/Coding/Tech) | ✅ | useInterviewEngine.js |
| 10 | Coding Editor (Monaco) | ✅ | CodingWorkspace.jsx |
| 11 | Natural Voice Synthesis | ✅ | useSpeechSynthesis.js |
| 12 | Polite AI Responses (20+ variations) | ✅ | geminiService.js |
| 13 | Interview Transcript Recording | ✅ | useInterviewEngine.js |
| 14 | Transcript in Feedback | ✅ | Interview.jsx |
| 15 | Download PDF/TXT Reports | ✅ | reportService.js |
| 16 | Admin Manual Questions | ✅ | InterviewSetup.jsx |
| 17 | Meet-style UI | ✅ | Interview.jsx |
| 18 | Modern Homepage | ✅ | App.jsx |
| 19 | Speaking Indicators | ✅ | Interview.jsx |
| 20 | Performance Optimization | ✅ | Multiple |

---

## User Flow Diagram

```
Home Page
  ↓
Interview Setup (Skills, Duration)
  ↓
Device Check (Camera, Mic)
  ↓
Interview Session
  ├── Greeting ("Hello! What's your name?")
  ├── Introduction Question
  ├── Q&A Loop (4-6 turns)
  │   ├── Question (type: MCQ/Coding/Technical)
  │   ├── Candidate Answer
  │   ├── AI Polite Acknowledgement
  │   └── [Repeat Q&A]
  ├── Exit Interview
  ↓
Feedback & Report
  ├── Score (0-100)
  ├── Strengths
  ├── Areas to Improve
  ├── Complete Transcript
  └── Download (PDF/TXT)
```

---

## Key Components

### Setup Phase
1. **InterviewSetup.jsx**
   - Collect: Name, Email, Skills, Role, Duration
   - Features: Skill tags, role suggestions, admin questions
   - Validation: Email format, required fields

2. **DeviceSetup.jsx**
   - Test camera and microphone
   - Show status and error messages
   - Permission handling

### Interview Phase
1. **Interview.jsx** (Main Container)
   - UI Layout: Video, Status, Question, Controls
   - Speaking indicators
   - Transcript display

2. **useInterviewEngine.js** (Interview Logic)
   - State machine (phases)
   - Question/Answer cycle
   - Timer management
   - Transcript building

3. **CodingWorkspace.jsx** (Code Editor)
   - Monaco Editor integration
   - Language selection
   - Code execution

### Services
1. **geminiService.js**
   - AI question generation
   - Role suggestions
   - Polite acknowledgements
   - Follow-up questions

2. **feedbackService.js**
   - Score calculation
   - Strengths/improvements
   - Transcript formatting

3. **storageService.js**
   - Question memory persistence
   - Admin questions storage
   - LocalStorage management

---

## Important Constants

### Duration Options
```javascript
const DURATION_OPTIONS = [15, 30, 45, 60]; // minutes
```

### Question Types
```javascript
// IT Domain
const IT_TYPES = ["mcq", "coding", "technical"];

// Non-IT Domain
const NON_IT_TYPES = ["mcq", "logical", "skill"];
```

### Polite Acknowledgements (20+ variations)
```
"That's a good answer. Thank you for sharing that."
"Well articulated. I like how you broke that down."
"You've clearly thought about this deeply."
"That shows good problem-solving skills."
// ... and 16 more
```

---

## API Integration Points

### Gemini API Calls
1. **generateNextQuestion()** - Main question generation
2. **generateFollowUp()** - Context-aware follow-ups
3. **generatePoliteAcknowledgement()** - AI responses
4. **suggestJobRoles()** - Role recommendations
5. **inferDomainType()** - Determine IT vs Non-IT

### Environment Variables
```env
VITE_GEMINI_API_KEY=your_key_here
VITE_GEMINI_MODEL=gemini-1.5-flash
```

---

## Styling System

### Color Scheme
```css
:root {
  --bg: #0d1330;                    /* Dark navy */
  --primary: #7f7cff;               /* Purple */
  --secondary: #24326e;             /* Dark blue */
  --ok: #5ee7a2;                    /* Green */
  --bad: #ff6b6b;                   /* Red */
  --text: #f2f5ff;                  /* Light text */
  --muted: #b6bee0;                 /* Muted text */
}
```

### Responsive Breakpoints
- **Desktop**: Default (> 960px)
- **Tablet**: 960px and below
- **Mobile**: 640px and below

---

## Testing Checklist

### Must-Test Features
- [ ] Full interview flow (end-to-end)
- [ ] Question variety (no repeats)
- [ ] Split-second timer accuracy
- [ ] Microphone capture
- [ ] Camera display
- [ ] Transcript recording
- [ ] PDF download
- [ ] Speech synthesis
- [ ] Role suggestion
- [ ] Custom admin questions

### Edge Cases
- [ ] Rapid button clicks
- [ ] No microphone input
- [ ] Slow network (question generation)
- [ ] Browser refresh during interview
- [ ] Multiple interviews in session
- [ ] Safari/Firefox compatibility

---

## Performance Tips

### Optimization Done
✅ LocalStorage throttling (max 300 questions)
✅ Memoized question lists
✅ Async question generation (non-blocking)
✅ Lazy loading of components
✅ CSS animations are GPU-accelerated

### For Faster Load
- Use CDN for jsPDF library
- Minify CSS/JS in production
- Enable gzip compression
- Cache API responses where possible

---

## Troubleshooting Quick Fixes

| Problem | Solution |
|---------|----------|
| Questions repeating | `localStorage.clear()` |
| API rate limit | Add retry delay (900ms) |
| Speech not working | Chrome/Edge, check permissions |
| Camera not showing | Allow permissions, refresh |
| PDF not generating | Check jsPDF import |
| Slow questions | Check network, verify API key |
| Transcript empty | Ensure questions were answered |
| Scoring off | Check word count calculation |

---

## Code Examples

### Add a Skill
```javascript
// In InterviewSetup.jsx
const handleAddSkill = (skillName) => {
  setSkills(prev => [...prev, skillName]);
};
```

### Submit Interview Answer
```javascript
// In Interview.jsx
interview.submitAnswer("manual-submit");
```

### Download Report
```javascript
// In Interview.jsx
const handleDownloadText = () => {
  const filename = `interview-report-${Date.now()}.txt`;
  downloadTextReport(filename, reportText);
};
```

### Generate Questions
```javascript
// In geminiService.js
const questions = await generateNextQuestion({
  setup,        // User info
  history,      // Previous Q&A
  lastAnswer,   // Latest response
  questionType: "coding",
  domainType: "it"
});
```

---

## File Size Reference

| File | Size | Type |
|------|------|------|
| App.jsx | ~5KB | Component |
| Interview.jsx | ~12KB | Component |
| useInterviewEngine.js | ~30KB | Hook |
| geminiService.js | ~15KB | Service |
| index.css | ~35KB | Styles |
| CodingWorkspace.jsx | ~4KB | Component |

**Total Bundle**: ~150-180KB (production build)

---

## Deployment Checklist

Before production:
- [ ] Replace .env.example with real .env
- [ ] Update API endpoints if needed
- [ ] Enable HTTPS
- [ ] Test all features
- [ ] Check performance with DevTools
- [ ] Verify mobile responsiveness
- [ ] Set up error logging
- [ ] Configure CORS if needed
- [ ] Enable analytics (optional)
- [ ] Set up CI/CD pipeline

---

## Resources

- [React Documentation](https://react.dev)
- [Vite Guide](https://vitejs.dev)
- [Gemini API Docs](https://ai.google.dev)
- [Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API)
- [Monaco Editor](https://microsoft.github.io/monaco-editor/)

---

## Support & Debugging

### Enable Debug Logging
```javascript
// In logger.js or console
logger.info("Component", "action", {details});
logger.warn("Component", "warning", {details});
logger.error("Component", "error", {details});
```

### Check Interview State
```javascript
// In browser console
// Access from Interview component context
console.log(interview.phase);
console.log(interview.history);
console.log(interview.currentQuestion);
```

### Verify LocalStorage
```javascript
// In browser console
localStorage.getItem("interview.question.memory.v1")
localStorage.getItem("interview.admin.custom.questions.v2")
```

---

## Version Info

- **Version**: 1.0.0
- **React**: 18.3.1
- **Vite**: 5.4.14
- **Node**: 14+
- **Status**: ✅ Production Ready

---

**Last Updated**: March 2026  
**Maintained By**: Future Mug Team  
**License**: MIT
