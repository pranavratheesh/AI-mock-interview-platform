# 🤖 AI Interview Web Application

A modern, feature-rich AI interview platform built with React, Vite, and Google Gemini API. Practice realistic interviews with a human-like AI recruiter complete with adaptive questioning, real-time feedback, and detailed transcript reports.

---

## ✨ Features

### Core Interview Features
- **🎯 Smart Duration Control**: Choose 15, 30, 45, or 60-minute interviews
- **🤝 Human-like Greeting**: Natural conversation flow with context-aware follow-ups
- **🚫 Question Memory**: No question repetition - built-in deduplication system
- **🎓 Skill-Based Roles**: AI generates job roles based on your skills
- **💻 Coding Questions**: Build code in a Monaco Editor (Python, JavaScript, Java)
- **📊 Question Variety**: Different question types based on domain (IT vs Non-IT)
- **🎙️ Natural Speech**: Friendly, human-like voice synthesis with proper pacing
- **👥 Adaptive Follow-ups**: Contextual follow-up questions based on your answers

### User Interface
- **📽️ Meet-Style Layout**: Video interview interface similar to Google Meet/Zoom
- **📝 Real-time Transcript**: Live caption display as you speak
- **🎯 Speaking Indicators**: Visual feedback showing when AI speaks or is listening
- **🏠 Modern Homepage**: Professional landing page with feature showcase

### Reporting & Analytics
- **📋 Interview Transcript**: Complete Q&A recording with AI responses
- **⭐ Smart Scoring**: AI-powered scoring (0-100) with feedback
- **💡 Strengths & Areas to Improve**: Detailed performance analysis
- **📥 Download Reports**: Export as PDF or TXT format
- **📌 Interview Summary**: Candidate info, role, skills, and metrics

### Admin Features
- **❓ Manual Questions**: Add custom questions to interview
- **🏷️ Question Types**: Assign types (MCQ, Coding, Technical, Logical, Skill)
- **📌 Question Mixing**: Custom questions mixed with AI-generated ones

---

## 🛠️ Tech Stack

| Technology | Purpose |
|-----------|---------|
| React 18 | UI Framework |
| Vite 5 | Build Tool |
| Web Speech API | Speech Recognition & Synthesis |
| MediaDevices API | Camera Access |
| Google Gemini 1.5 Flash | AI Question Generation |
| Monaco Editor | Code Editing |
| jsPDF | PDF Generation |
| LocalStorage | Interview Memory |

---

## 🚀 Getting Started

### Prerequisites
- Node.js 14+ 
- npm or yarn
- Google Gemini API Key ([Get one here](https://aistudio.google.com/app/apikey))

### Installation

```bash
# Clone the repository
git clone <repository-url>
cd interview-react

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Add your Gemini API key to .env
VITE_GEMINI_API_KEY=your_key_here
VITE_GEMINI_MODEL=gemini-1.5-flash
```

### Development

```bash
# Start dev server (http://localhost:5173)
npm run dev

# Build for production
npm run build

# Preview production build
npm run preview
```

---

## 📖 How to Use

### Step 1: Setup Your Profile
1. Click "Start Interview" on homepage
2. Enter your full name and email
3. Add skills as tags (press ENTER or comma to add)
4. Generate job roles from your skills
5. Select your desired role
6. (Optional) Add experience level
7. Choose interview duration
8. (Optional) Add custom admin questions
9. Click "Continue to Device Check"

### Step 2: Device Verification
1. Allow camera and microphone access
2. Verify camera shows your video
3. Check status indicators for both devices
4. Fix any errors if needed
5. Click "Continue to Interview"

### Step 3: Interview
1. Click "Start Interview" to begin
2. Answer the AI's questions naturally
3. Use buttons to control interview:
   - **Mic**: Monitor microphone (indicator only)
   - **Camera**: Adjust camera settings
   - **Repeat Question**: Hear the question again
   - **Speak Again**: Hear the AI speak again
   - **Skip Question**: Skip to next question
   - **Submit Answer**: Manually submit your response
   - **End Interview**: Stop early

### Step 4: Review Feedback
1. View your interview score (0-100)
2. Read strengths and improvement areas
3. Review complete transcript of Q&A
4. Download report as PDF or TXT
5. Share report if needed

---

## 🎯 Interview Domains

### IT Domain
Triggered by skills like: Python, JavaScript, React, Node, Java, etc.

**Question Cycle:**
1. MCQ (Multiple Choice)
2. Coding (Practical programming)
3. Technical (Oral technical questions)

### Non-IT Domain
Triggered by skills like: Writing, Communication, Management, Marketing, etc.

**Question Cycle:**
1. MCQ (Multiple Choice)
2. Logical (Logical reasoning)
3. Skill-Based (Scenario questions)

---

## 📊 Understanding Your Score

### Score Calculation
- **Turns Completed**: 35 points max (6 points per turn)
- **Words Spoken**: 30 points max (1 point per 10 words)
- **Clarity & Detail**: 35 points max (clarity metrics)

### Score Ranges
| Score | Performance |
|-------|------------|
| 80-100 | Excellent - Strong candidate |
| 60-79 | Good - Potential candidate |
| 40-59 | Average - Needs improvement |
| < 40 | Poor - Requires more practice |

---

## 💡 Tips for Success

### Before Interview
- ✅ Test microphone and camera first
- ✅ Choose a quiet, well-lit location
- ✅ Add relevant skills - more specific is better
- ✅ Allow 45+ minutes for full interview
- ✅ Have water nearby

### During Interview
- 🎤 Speak clearly and naturally
- ⏸️ Take your time answering
- 💭 Provide specific examples
- 🎯 Be concise but thorough
- 📈 Mention measurable achievements
- 🏗️ Discuss your approach and methodology
- 🤝 Show problem-solving ability

### For Better Scores
1. **Speak More**: Longer, detailed responses score higher
2. **Be Specific**: Use examples and metrics
3. **Show Understanding**: Explain your thinking
4. **Ask Clarifications**: If unclear, ask for clarification
5. **Stay Engaged**: Answer all questions fully
6. **Practice**: Multiple interviews improve performance

---

## 🔧 Troubleshooting

### Microphone Issues
- Check browser permissions (settings → privacy)
- Try a different browser (Chrome works best)
- Restart browser if not detected
- Check if mic is being used by another app

### Camera Issues
- Ensure camera is not in use elsewhere
- Check browser permissions
- Try "Retry Camera" button
- Restart device if needed

### Network Issues
- Check internet connection speed
- Ensure Gemini API key is valid
- Check API quota limits
- Refresh page and try again

### Audio Issues
- Unmute system volume
- Check browser volume settings
- Ensure speakers are working
- Try different audio output

### Question Repetition
- Clear browser cache to reset memory
- Each new interview gets fresh random seed
- Questions only repeat across sessions after memory fills

---

## 📈 Analytics & Insights

### Interview Metrics
- **Total Questions**: Number of questions asked
- **Average Response**: Average word count per answer
- **Topics Covered**: Skills mentioned during interview
- **Interview Duration**: Actual time spent
- **Question Distribution**: Mix of MCQ, Coding, Technical

### Performance Areas
- **Strengths**: Recognition of your capabilities
- **Areas to Improve**: Specific recommendations
- **Suggested Topics**: For skill development
- **Hiring Recommendation**: Next steps

---

## 🔒 Privacy & Security

- **Local Storage**: Question memory stored locally only
- **No Cloud Storage**: Interview data not uploaded
- **Clear Cache**: Clear data with "Clear Browser Data"
- **API Key**: Store securely in .env (never commit)
- **HTTPS**: Use HTTPS in production
- **Permissions**: All device access requires user consent

---

## 🎨 Customization

### Styling
- Color scheme defined in CSS variables (`:root`)
- Main colors:
  - `--bg`: Dark navy (#0d1330)
  - `--primary`: Purple (#7f7cff)
  - `--ok`: Green (#5ee7a2)
  - `--bad`: Red (#ff6b6b)

### Question Bank
- Default questions in `geminiService.js`
- Add custom questions via Admin panel
- Fallback questions prevent blank responses

### Duration Options
- Modify `DURATION_OPTIONS` in `InterviewSetup.jsx`
- Timer logic in `useInterviewEngine.js`

---

## 📚 Project Structure

```
src/
├── components/
│   ├── App.jsx                 # Main app routing
│   ├── Interview.jsx           # Interview interface
│   ├── InterviewSetup.jsx      # Setup form
│   ├── DeviceSetup.jsx         # Device verification
│   └── CodingWorkspace.jsx     # Code editor
├── hooks/
│   ├── useInterviewEngine.js   # Interview logic
│   ├── useCamera.js            # Camera handling
│   ├── useSpeechRecognition.js # Speech input
│   └── useSpeechSynthesis.js   # Speech output
├── services/
│   ├── geminiService.js        # AI questions
│   ├── feedbackService.js      # Scoring & feedback
│   ├── reportService.js        # Reports
│   ├── storageService.js       # Local storage
│   └── questionBankService.js  # Question management
├── utils/
│   └── logger.js               # Logging
├── index.css                   # Global styles
└── main.jsx                    # Entry point
```

---

## 🤝 Contributing

Improvements and suggestions welcome! Areas for enhancement:
- [ ] More question types
- [ ] Video recording playback
- [ ] Interview comparison
- [ ] Team analytics
- [ ] More languages
- [ ] Mobile app version

---

## 📄 License

MIT License - Feel free to use for personal or commercial projects

---

## 🆘 Support

### Documentation Files
- [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) - Complete feature list
- [TESTING_GUIDE.md](./TESTING_GUIDE.md) - Testing checklist
- [README.md](./README.md) - This file

### Common Questions

**Q: How many questions will I get?**
A: Each interview includes 4-6 questions based on duration and your answers.

**Q: Can I retake questions?**
A: Click "Repeat Question" or "Skip Question" during interview for different questions.

**Q: Will my score improve over time?**
A: Yes! Each interview learns from your responses and provides better feedback.

**Q: Can I export my interview?**
A: Yes! Download as PDF or TXT from the feedback page.

**Q: Is this data private?**
A: All data stays on your device - nothing uploaded to cloud.

---

## 🎉 Ready to Interview?

Start your AI interview journey today and get instant, personalized feedback!

[**Start Interview**](http://localhost:5173) 🚀

---

**Version**: 1.0.0  
**Last Updated**: March 2026  
**Status**: ✅ Production Ready
