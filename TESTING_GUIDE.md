# AI Interview Web Application - Setup & Testing Guide

## 🚀 Quick Start

### Prerequisites
- Node.js (v14+)
- npm or yarn
- Gemini API Key

### Installation

```bash
# Install dependencies
npm install

# Set environment variables
# Create .env file (or use .env.example)
VITE_GEMINI_API_KEY=your_api_key_here
VITE_GEMINI_MODEL=gemini-1.5-flash

# Start development server
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 📋 Feature Testing Checklist

### 1. Interview Duration Selector
- [ ] Open Interview Setup page
- [ ] Verify 4 duration options appear (15, 30, 45, 60 minutes)
- [ ] Select different durations and verify form submits
- [ ] During interview, verify timer counts down and displays correctly
- [ ] Let timer run to zero and verify interview auto-ends

### 2. Human-like Greeting Flow
- [ ] Start interview and listen for greeting messages
- [ ] Verify AI says: "Hello! Welcome to your AI interview"
- [ ] Verify AI asks: "May I know your name?"
- [ ] Speak candidate name and verify it's captured
- [ ] Verify AI greets with name: "Nice to meet you [name]..."
- [ ] Verify intro question is asked about self

### 3. Question Repetition Prevention
- [ ] Complete multiple interview questions (at least 5)
- [ ] Verify no question is repeated during one interview
- [ ] Take another interview after first one
- [ ] Verify new random seed generates different questions
- [ ] Check localStorage to verify question memory is persisted

### 4. Skill-Based Role Generation
- [ ] Enter multiple skills: "Python", "Machine Learning", "Data Analysis"
- [ ] Click "Generate Roles from Skills"
- [ ] Verify 5 job role suggestions appear as pills
- [ ] Click on a role and verify it's selected
- [ ] Test with non-IT skills: "Writing", "Public Speaking"
- [ ] Verify appropriate non-IT roles are suggested

### 5. Skill Input UX
- [ ] Type "React" and press ENTER
- [ ] Verify skill appears as a tag with ✕ delete button
- [ ] Type "Node.js" and press comma
- [ ] Verify comma also creates a tag (and deletes comma)
- [ ] Click ✕ on a tag to delete it
- [ ] Verify duplicate skills are prevented

### 6. Name and Email Validation
- [ ] Try to submit form without name → Error message
- [ ] Try to submit form with invalid email → Error message
- [ ] Enter valid email and verify form accepts it
- [ ] Test email validation: "test@example.com" should work
- [ ] Test invalid emails: "test", "test@", "test@.com" should fail

### 7. Intelligent Question Flow
- [ ] Listen for question → candidate answers → AI acknowledges
- [ ] Verify acknowledgement uses polite language
- [ ] Verify acknowledgement doesn't ask a new question
- [ ] Verify next question is asked after acknowledgement
- [ ] Check full conversation flow in transcript after interview

### 8. Adaptive Follow-ups
- [ ] Answer a question mentioning "project built" or "implemented"
- [ ] Verify AI sometimes asks follow-up questions
- [ ] Example: "That's interesting. What algorithm did you use?"
- [ ] Verify follow-ups are contextual to answers given

### 9. Question Types
- [ ] Take IT interview with Python/JavaScript skills
- [ ] Verify questions cycle through: MCQ → Coding → Technical
- [ ] Check question type badge shows [MCQ], [CODING], [TECHNICAL]
- [ ] Take Non-IT interview with Writing/Speaking skills
- [ ] Verify questions cycle through: MCQ → Logical → Skill

### 10. Coding Interface
- [ ] Trigger a coding question in IT interview
- [ ] Verify Monaco Editor appears with code
- [ ] Try JavaScript → Python → Java language selection
- [ ] Click "Run" button and verify output
- [ ] Click "Submit Code" and verify answer is submitted

### 11. Natural Voice
- [ ] During interview, listen to AI speech
- [ ] Verify speech rate is natural (not too fast)
- [ ] Verify pitch is normal (not robotic)
- [ ] Verify voice is consistent throughout interview
- [ ] Test with speech disabled → should continue in text mode

### 12. Polite Responses
- [ ] Complete interview and check full transcript
- [ ] Verify each AI response is different and polite
- [ ] Examples should include: "Well articulated", "Good thinking", etc.
- [ ] Verify 15+ different polite responses in varied interviews
- [ ] Check fallback responses work when API is slow

### 13. Transcript Recording
- [ ] After interview, expand feedback section
- [ ] Verify all Q&A pairs are recorded
- [ ] Verify question types are shown
- [ ] Verify candidate answers are captured correctly
- [ ] Verify AI responses are included

### 14. Feedback Page Transcript
- [ ] Complete interview and reach feedback page
- [ ] View "Interview Transcript" section
- [ ] Verify Q&A exchanges are displayed
- [ ] Verify styling is clean and readable
- [ ] Scroll through all questions and answers

### 15. Download Transcript
- [ ] Click "Download Interview Report (TXT)"
- [ ] Verify file downloads with format: interview-report-[timestamp].txt
- [ ] Open file and verify content is complete
- [ ] Click "Download Interview Report (PDF)"
- [ ] Verify PDF opens and is properly formatted

### 16. Admin Manual Questions
- [ ] In InterviewSetup, add custom question
- [ ] Enter: "Explain REST API"
- [ ] Select type: "technical"
- [ ] Click "+Add Question"
- [ ] Verify question appears in list
- [ ] Complete interview and verify custom question appears
- [ ] Questions should appear alongside AI-generated ones

### 17. Meet-style UI
- [ ] Start interview and verify layout
- [ ] Check AI avatar on left, candidate video on right
- [ ] Verify status bar shows: State, Time, Question Type, Count
- [ ] Check current question displays prominently
- [ ] Check live transcript updates as you speak
- [ ] Verify control buttons: Mic, Camera, Repeat, Speak Again, Skip, Submit, End

### 18. Modern Homepage
- [ ] Visit homepage (initial app page)
- [ ] Verify hero section with headline and CTA
- [ ] Check features list is displayed
- [ ] Check "How It Works" section
- [ ] Scroll to feature cards grid (6 cards)
- [ ] Verify responsive design: Check on mobile/tablet/desktop
- [ ] Click "Start Your Interview" button

### 19. Speaking Indicators
- [ ] During interview, watch indicator section
- [ ] When AI speaks: "AI is speaking..." should show with animation
- [ ] When listening: "Listening to your answer..." should show
- [ ] Verify green dot animates when active
- [ ] Verify wave animation appears for active indicators

### 20. Performance & Stability
- [ ] Complete full 15-minute interview
- [ ] Verify no lag or freezing
- [ ] Check console for errors
- [ ] Verify all features work together smoothly
- [ ] Test rapid clicking on buttons → verify no crashes
- [ ] Test back/forward navigation → verify smooth transitions

---

## 🔍 Visual Testing

### Homepage
- [ ] Color scheme: Dark navy background with purple accents
- [ ] Typography: Large headlines, readable body text
- [ ] Spacing: Proper gaps between sections
- [ ] Hover effects: Buttons and cards have smooth transitions
- [ ] Responsive: Looks good on all screen sizes

### Interview Page
- [ ] Video sections clearly visible
- [ ] Status bar readable and informative
- [ ] Question display prominent
- [ ] Controls organized and accessible
- [ ] Color contrast sufficient for readability
- [ ] Animation smooth and not distracting

### Feedback Page
- [ ] Score display prominent
- [ ] Strengths/improvements clearly separated
- [ ] Transcript scrollable and readable
- [ ] Download buttons clearly visible
- [ ] All information accessible without horizontal scroll

---

## 🐛 Troubleshooting

### Common Issues

**Gemini API Error**
- Verify API key is correct in .env
- Check quota limits on Google Cloud
- Inspect network requests in DevTools

**Speech Recognition Not Working**
- Check browser permissions for microphone
- Try a different browser (Chrome recommended)
- Check console for speech recognition errors

**Camera Not Appearing**
- Ensure camera permission is granted
- Try refreshing the page
- Check if camera is already in use by another app

**Questions Repeating**
- Clear localStorage: `localStorage.clear()`
- Check question normalization is working
- Verify askedQuestionsRef is being updated

**Transcript Not Saving**
- Check if localStorage is full
- Verify buildTranscriptSection is being called
- Check browser's localStorage settings

---

## 📊 Performance Metrics

- Interview initialization: < 2 seconds
- Speech recognition startup: < 1 second
- Question generation: 1-3 seconds (network dependent)
- Transcript building: < 500ms
- PDF generation: 1-2 seconds
- Page responsiveness: 60 FPS average

---

## 🔐 Security & Privacy

- No personal data stored in cloud (questions stay local)
- LocalStorage permission required for memory persistence
- Camera/Mic permissions are user-controlled
- Interview data cleared on browser clear cache
- HTTPS recommended for production deployment

---

## 📝 Notes

- Fallback questions provide 30+ questions per domain
- Interview can be restarted multiple times
- Each new interview generates new random seed
- localStorage has ~50MB limit (supports 300 questions)
- Browser console shows detailed logging for debugging

---

## ✅ Quality Checklist

- [ ] All 20 features working correctly
- [ ] No console errors
- [ ] Mobile responsive
- [ ] Smooth animations and transitions
- [ ] Professional appearance
- [ ] Error messages clear and helpful
- [ ] Interview flow feels natural
- [ ] Transcript complete and readable
- [ ] Download functionality works
- [ ] Performance acceptable (< 3s per major action)
