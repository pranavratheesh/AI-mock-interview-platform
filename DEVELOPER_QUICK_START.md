# 📖 Developer's Quick Start - AI Interview App

## ⚡ 5-Minute Setup

```bash
# 1. Install dependencies (1 min)
npm install

# 2. Configure API (1 min)
cp .env.example .env
# Edit .env and add your GEMINI API key

# 3. Start dev server (1 min)
npm run dev

# 4. Open browser (1 min)
# Navigate to http://localhost:5173

# 5. Done! Ready to develop (1 min)
```

---

## 🗂️ Project Structure (Quick Map)

```
src/
├── components/              # UI Components
│   ├── App.jsx             # Main app & routing
│   ├── Interview.jsx       # Interview interface (MAIN)
│   ├── InterviewSetup.jsx  # Setup form
│   ├── DeviceSetup.jsx     # Device check
│   └── CodingWorkspace.jsx # Monaco editor
│
├── hooks/                   # Custom React Hooks
│   ├── useInterviewEngine.js    # Interview logic (IMPORTANT)
│   ├── useCamera.js             # Camera handling
│   ├── useSpeechRecognition.js  # Voice input
│   └── useSpeechSynthesis.js    # Voice output
│
├── services/                # Business Logic
│   ├── geminiService.js          # AI questions (CRITICAL)
│   ├── feedbackService.js        # Scoring & feedback
│   ├── reportService.js          # PDF/TXT export
│   ├── storageService.js         # LocalStorage
│   └── questionBankService.js    # Question management
│
├── utils/
│   └── logger.js            # Logging utility
│
├── index.css                # Global styles
└── main.jsx                 # Entry point
```

---

## 🎯 Key Files to Know

### Interview Engine (The Brain)
🧠 **`src/hooks/useInterviewEngine.js`** (818 lines)
- Interview state machine
- Question generation flow
- Transcript building
- Timer management
- **Key**: Handles entire interview logic

### UI/UX Layer
🎨 **`src/components/Interview.jsx`** (300+ lines)
- Interview interface layout
- Video display
- Question/answer display
- Controls and feedback
- **Key**: What users see

### AI Integration
🤖 **`src/services/geminiService.js`** (450+ lines)
- Question generation
- Follow-up questions
- Polite acknowledgements
- Role suggestions
- **Key**: Calls Gemini API

### Styling
🎨 **`src/index.css`** (800+ lines)
- Global color scheme
- Component styles
- Responsive design
- Animations
- **Key**: Dark navy + purple theme

---

## 💡 How Features Connect

```
START INTERVIEW
  ↓
useInterviewEngine.js (setPhase: GREETING)
  ↓
useSpeechSynthesis.js (Speak: "Hello...")
  ↓
useSpeechRecognition.js (Listen for name)
  ↓
Interview.jsx (Display: "Listening...")
  ↓
interviewEngine.processCandidateAnswer()
  ↓
geminiService.generateNextQuestion()
  ↓
Build transcript & feedback
  ↓
reportService.downloadPdfReport()
  ↓
User downloads report ✅
```

---

## 🔑 Important Constants

### Duration Options
```javascript
// src/components/InterviewSetup.jsx
const DURATION_OPTIONS = [15, 30, 45, 60]; // minutes
```

### Question Types
```javascript
// src/hooks/useInterviewEngine.js
const QUESTION_TYPE_CYCLE = {
  it: ["mcq", "coding", "technical"],
  non_it: ["mcq", "logical", "skill"]
};
```

### Polite Responses
```javascript
// src/services/geminiService.js
const POLITE_ACKS = [
  "That's a good answer. Thank you for sharing that.",
  // ... 19 more variations
];
```

### Phase States
```javascript
// src/hooks/useInterviewEngine.js
export const INTERVIEW_PHASE = {
  IDLE: "idle",
  GREETING: "greeting",
  LISTENING_NAME: "listening_name",
  INTRO_QUESTION: "intro_question",
  QUESTION: "question",
  LISTENING: "listening",
  THINKING: "thinking",
  NEXT_QUESTION: "next_question",
  INTERVIEW_COMPLETE: "interview_complete",
  FEEDBACK: "feedback"
};
```

---

## 🎯 Common Tasks

### Add a New Polite Response
```javascript
// src/services/geminiService.js - Line ~25
const POLITE_ACKS = [
  // ... existing responses
  "Your new response here." // Add here
];
```

### Add to Question Bank
```javascript
// src/services/geminiService.js - Line ~59
const FALLBACK_QUESTION_BANK = {
  it: {
    mcq: [
      "Your new MCQ question here?"
    ],
  }
};
```

### Modify Theme Color
```css
/* src/index.css - Line ~6 */
:root {
  --primary: #7f7cff; /* Change this color */
}
```

### Adjust Interview Duration
```javascript
// src/App.jsx - Line ~19
durationMinutes: 15, // Change default here
```

---

## 🐛 Debugging Tips

### Enable Debug Logging
```javascript
// Browser console
localStorage.setItem("DEBUG", "true");
```

### Check Interview State
```javascript
// Browser console during interview
// Open Interview.jsx in DevTools
// Variables in useInterviewEngine hook are accessible
console.log(interview.phase);      // Current phase
console.log(interview.history);    // All Q&A
console.log(interview.timeLeftSec); // Timer
```

### LocalStorage Content
```javascript
// Browser console
localStorage.getItem("interview.question.memory.v1");
localStorage.getItem("interview.admin.custom.questions.v2");
localStorage.clear(); // Reset everything
```

### API Logs
```javascript
// Browser console - Network tab
// Look for generativelanguage.googleapis.com calls
// Check response JSON
```

---

## 📊 Performance Monitoring

### Key Metrics
```javascript
// Measure interview load time
console.time("interview-start");
// ... interview initialization
console.timeEnd("interview-start");

// Measure question generation
console.time("question-gen");
// ... geminiService call
console.timeEnd("question-gen");
```

### Browser DevTools
1. **Network Tab**: Monitor API calls
2. **Performance Tab**: Check 60 FPS
3. **Console Tab**: Monitor errors
4. **Memory Tab**: Check for leaks
5. **Application Tab**: Check localStorage

---

## 🚀 Deployment

### Build for Production
```bash
npm run build  # Creates /dist folder
npm run preview # Test production build locally
```

### Deploy to Vercel (Recommended)
```bash
npm install -g vercel
vercel        # Follow prompts
```

### Deploy to Netlify
```bash
npm install -g netlify-cli
netlify deploy
```

### Manual Deploy
```bash
# Copy dist/ folder to your hosting
# Set environment variables
# Enable HTTPS
# Done!
```

---

## 📝 Code Examples

### Call Gemini API
```javascript
// In geminiService.js
const result = await safeGenerate({
  prompt: "Your prompt here",
  fallbackText: "Fallback if API fails",
  context: "For logging"
});
```

### Add to Interview History
```javascript
// In useInterviewEngine.js
const updatedHistory = [...history, {
  question: "Question text",
  questionType: "mcq",
  answer: "Candidate's answer",
  aiResponse: "AI's acknowledgement"
}];
setHistory(updatedHistory);
```

### Download File
```javascript
// In reportService.js
const handleDownload = () => {
  const content = "Your content";
  const blob = new Blob([content], {type: "text/plain"});
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "filename.txt";
  link.click();
};
```

---

## ❌ Common Mistakes to Avoid

1. **DON'T modify speech recognition code**
   - The speaking system works perfectly
   - Don't touch useSpeechRecognition.js

2. **DON'T hardcode API key**
   - Always use .env file
   - Never commit .env to git

3. **DON'T add questions to fallback bank without context**
   - Make sure they're realistic
   - Test with both IT and Non-IT skills

4. **DON'T modify interview phases without understanding flow**
   - The state machine is carefully designed
   - Changes can break interview flow

5. **DON'T ignore error cases**
   - Always have fallbacks
   - Always provide user feedback

---

## ✅ Before You Deploy

```bash
# 1. Run tests
npm run test  # If test script exists

# 2. Build production
npm run build

# 3. Check for errors
# - Open dist/index.html locally
# - Test full interview flow
# - Check console for errors

# 4. Verify environment
# - .env configured correctly
# - API key valid
# - HTTPS working

# 5. Performance check
# - Chrome DevTools > Performance
# - Check for 60 FPS
# - No memory leaks

# 6. Final checks
# - All 20 features working
# - No console errors
# - Responsive on mobile
# - Quick page loads
```

---

## 📞 Common Issues & Fixes

| Issue | Cause | Fix |
|-------|-------|-----|
| Questions repeating | Old localStorage data | `localStorage.clear()` |
| API rate limit | Too many requests | Wait or get higher quota |
| Speech not working | Permission denied | Allow microphone in browser |
| Camera black | Permission denied | Allow camera in browser |
| Slow questions | Network issue | Check internet connection |
| Styling broken | CSS not loaded | Hard refresh (Ctrl+Shift+R) |
| Build errors | Node version | Update Node.js to 14+ |

---

## 🎓 Architecture Overview

```
┌─────────────────────────────────────────────────┐
│              USER INTERFACE (React)             │
│  App.jsx → Interview.jsx → DeviceSetup.jsx    │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────────────────────────────────────┐
│             CUSTOM HOOKS (Logic)                │
│  useInterviewEngine.js (Main Interview Logic)   │
│  useCamera.js, useSpeechRecognition.js, etc     │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────────────────────────────────────┐
│          SERVICES (Business Logic)              │
│  geminiService.js (AI), feedbackService.js, etc │
└─────────────────┬───────────────────────────────┘
                  │
┌─────────────────────────────────────────────────┐
│       EXTERNAL APIS & STORAGE                   │
│  Gemini API | Web Speech API | LocalStorage     │
└─────────────────────────────────────────────────┘
```

---

## 🎉 You're All Set!

Everything is ready. Pick a file to explore:

1. **Want to understand interview flow?**
   → Read: `src/hooks/useInterviewEngine.js`

2. **Want to add new questions?**
   → Edit: `src/services/geminiService.js`

3. **Want to customize UI?**
   → Edit: `src/index.css` or component files

4. **Want to deploy?**
   → Follow: "Deployment" section above

5. **Want to debug?**
   → Use: DevTools + logger.js console

---

## 📚 Documentation Files

- 📖 [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) - Complete feature list
- 🧪 [TESTING_GUIDE.md](./TESTING_GUIDE.md) - Testing procedures
- 👤 [README_FEATURES.md](./README_FEATURES.md) - User guide
- ⚙️ [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) - Developer reference
- ✅ [FINAL_CHECKLIST.md](./FINAL_CHECKLIST.md) - Verification checklist
- 📊 [PROJECT_COMPLETION_REPORT.md](./PROJECT_COMPLETION_REPORT.md) - Project status

---

Happy coding! 🚀

**Version**: 1.0.0  
**Status**: ✅ Production Ready  
**Last Updated**: March 6, 2026
