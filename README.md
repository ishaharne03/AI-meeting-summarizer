# AI Meeting Summarizer

<div align="center">

![AI Meeting Summarizer](https://img.shields.io/badge/AI-Meeting%20Summarizer-blue?style=for-the-badge&logo=robot)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![Google Gemini](https://img.shields.io/badge/Google-Gemini%20AI-orange?style=for-the-badge&logo=google)
![Firebase](https://img.shields.io/badge/Firebase-Authentication-yellow?style=for-the-badge&logo=firebase)
![License](https://img.shields.io/badge/License-ISC-red?style=for-the-badge)

**Transform your meeting recordings into actionable insights with the power of AI**

[Features](#features) • [Demo](#demo) • [Installation](#installation) • [Usage](#usage) • [Tech Stack](#tech-stack)

</div>

---

## Overview

AI Meeting Summarizer is an intelligent web application that leverages **Google Gemini AI** to automatically analyze meeting recordings and extract valuable insights. Upload your audio or video files and instantly receive comprehensive summaries, action items, key decisions, and participant analysis - all powered by cutting-edge artificial intelligence.

### Why AI Meeting Summarizer?

- **Save Time**: Turn hours of meeting recordings into concise, actionable summaries in minutes
- **Never Miss Important Details**: AI extracts key points, decisions, and action items automatically
- **Smart Email Distribution**: Automatically send action items to assigned team members
- **Track Progress**: Built-in analytics dashboard to monitor meeting history and trends
- **Universal Format Support**: Works with virtually any audio/video format (MP3, MP4, M4A, WAV, MOV, AVI, WebM)

---

## Features

### Core Capabilities

- **AI-Powered Analysis** using Google Gemini
  - Automatic transcription and summarization
  - Key points extraction
  - Action item identification with assignees
  - Decision tracking
  - Participant analysis and speaking time estimation

- **Multi-Format Support**
  - Audio: MP3, MP4, M4A, WAV, WebM, OGG, AAC, FLAC, AIFF
  - Video: MP4, MOV, AVI, WebM, FLV, WMV, 3GPP
  - File size support up to 100MB

- **Smart Email System**
  - Send meeting summaries to all participants
  - Automatically distribute action items to assignees
  - Schedule reminder emails for pending tasks
  - Professional HTML email templates

- **User Management & Analytics**
  - Secure Google Firebase authentication
  - Personal meeting history
  - Usage statistics and insights
  - Session tracking

- **Modern Dashboard Interface**
  - Intuitive drag-and-drop file upload
  - Real-time analysis progress
  - Clean, responsive design
  - Dark mode optimized UI

### Advanced Features

- **Action Item Management**: Track who's responsible for what
- **Meeting History**: Access all past analyses with search and filter
- **Participant Email Matching**: Intelligent mapping of participants to email addresses
- **Export Options**: Copy summaries and action items easily
- **Firestore Integration**: Secure cloud storage for all meeting data

---

## Demo

### Upload Interface
Upload your meeting recording through an intuitive drag-and-drop interface or file browser.

### Analysis Results
Get comprehensive insights including:
- Executive summary
- Key discussion points
- Action items with assignees and deadlines
- Important decisions made
- Participant engagement metrics

### Email Distribution
Automatically send personalized emails to team members with their assigned action items.

---

## Tech Stack

### Frontend
- **HTML5/CSS3** - Modern, responsive UI
- **JavaScript (ES6+)** - Client-side logic
- **Font Awesome** - Icon library
- **Google Fonts (Inter)** - Typography

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web application framework
- **Multer** - File upload handling

### AI & Services
- **Google Gemini AI (@google/generative-ai)** - Meeting analysis and summarization
- **Firebase Admin SDK** - Authentication and Firestore database
- **Nodemailer** - Email delivery system

### Additional Tools
- **FFmpeg (fluent-ffmpeg)** - Audio/video processing
- **CORS** - Cross-origin resource sharing
- **dotenv** - Environment variable management

---

## Installation

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **Google Cloud Project** with Gemini API access
- **Firebase Project** with Authentication and Firestore enabled
- **Email Service** (Gmail/SMTP) for notifications

### Setup Steps

1. **Clone the repository**
   ```bash
   git clone https://github.com/ishaharne03/AI-meeting-summarizer.git
   cd AI-meeting-summarizer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure Firebase**
   - Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   - Enable Google Authentication
   - Enable Firestore Database
   - Download your Firebase Admin SDK credentials
   - Save as `ai-meeting-summarizer-firebase-admin-key.json` in project root

4. **Set up environment variables**

   Create a `.env` file in the root directory:
   ```env
   # Server Configuration
   PORT=3000

   # Google Gemini AI
   GEMINI_API_KEY=your_gemini_api_key_here

   # Email Configuration (for Nodemailer)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_USER=your_email@gmail.com
   EMAIL_PASSWORD=your_app_specific_password
   EMAIL_FROM=AI Meeting Summarizer <your_email@gmail.com>

   # Firebase (if needed beyond admin SDK file)
   FIREBASE_PROJECT_ID=your_project_id
   ```

5. **Update Firebase configuration**

   Edit `public/js/app.js` with your Firebase web app config:
   ```javascript
   const firebaseConfig = {
     apiKey: "your_api_key",
     authDomain: "your_auth_domain",
     projectId: "your_project_id",
     storageBucket: "your_storage_bucket",
     messagingSenderId: "your_messaging_sender_id",
     appId: "your_app_id"
   };
   ```

6. **Install FFmpeg** (required for audio processing)
   - **macOS**: `brew install ffmpeg`
   - **Ubuntu/Debian**: `sudo apt-get install ffmpeg`
   - **Windows**: Download from [ffmpeg.org](https://ffmpeg.org/download.html)

7. **Start the application**
   ```bash
   npm start
   ```

8. **Access the application**

   Open your browser and navigate to:
   ```
   http://localhost:3000
   ```

---

## Usage

### 1. Sign In
- Click "Sign in with Google" to authenticate
- Grant necessary permissions for email access

### 2. Upload Meeting Recording
- Drag and drop your audio/video file, or click to browse
- Supported formats: MP3, MP4, M4A, WAV, MOV, AVI, WebM, and more
- Maximum file size: 100MB

### 3. AI Analysis
- Wait for the AI to process your recording
- Processing time depends on file size (typically 30-120 seconds)

### 4. Review Results
- **Summary**: Overview of the meeting
- **Key Points**: Important discussion topics
- **Action Items**: Tasks with assignees and deadlines
- **Decisions**: Key decisions made during the meeting

### 5. Send Notifications
- Enter participant email addresses
- Choose to send full summary or specific action items
- System automatically matches assignees to emails

### 6. Track History
- View all past meeting analyses
- Search and filter by date or name
- Delete outdated meetings

---

## API Endpoints

### Authentication Required Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/analyze-meeting` | Upload and analyze meeting recording |
| GET | `/api/meetings` | Get user's meeting history |
| GET | `/api/meetings/:id` | Get specific meeting details |
| DELETE | `/api/meetings/:id` | Delete a meeting |
| GET | `/api/user/stats` | Get user statistics |
| POST | `/api/send-emails` | Send meeting summary/action items via email |
| POST | `/api/send-reminders` | Send action item reminders |

### Example Request

```javascript
// Analyze Meeting
const formData = new FormData();
formData.append('audio', audioFile);

fetch('/api/analyze-meeting', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${idToken}`
  },
  body: formData
})
```

---

## Project Structure

```
AI-meeting-summarizer/
├── public/                  # Frontend files
│   ├── index.html          # Main HTML file
│   ├── css/
│   │   └── style.css       # Styling
│   └── js/
│       └── app.js          # Client-side logic
├── server/                  # Backend modules
│   ├── services/
│   │   ├── geminiService.js    # AI analysis logic
│   │   ├── meetingService.js   # Firestore operations
│   │   └── emailService.js     # Email sending logic
│   └── middleware/
│       └── auth.js             # Authentication middleware
├── uploads/                 # Temporary file storage (gitignored)
├── server.js               # Main server file
├── package.json            # Dependencies and scripts
├── .env                    # Environment variables (gitignored)
├── .gitignore             # Git ignore rules
└── README.md              # This file
```

---

## Security Considerations

- **Firebase Admin Key**: Never commit your `ai-meeting-summarizer-firebase-admin-key.json` file
- **Environment Variables**: Keep your `.env` file private
- **File Validation**: Server validates file types and sizes
- **Authentication**: All API endpoints require valid Firebase authentication
- **CORS**: Configure CORS settings for production deployment

---

## Deployment

### Deploying to Heroku

1. Install Heroku CLI
2. Login to Heroku: `heroku login`
3. Create new app: `heroku create your-app-name`
4. Set environment variables:
   ```bash
   heroku config:set GEMINI_API_KEY=your_key
   heroku config:set EMAIL_HOST=smtp.gmail.com
   # ... set other variables
   ```
5. Add buildpack for FFmpeg:
   ```bash
   heroku buildpacks:add https://github.com/jonathanong/heroku-buildpack-ffmpeg-latest.git
   ```
6. Deploy: `git push heroku main`

### Deploying to Vercel/Netlify

This application requires a Node.js server, so serverless deployments need appropriate configuration for API routes and file handling.

---

## Roadmap

- [ ] Support for live meeting recording
- [ ] Integration with Zoom/Google Meet/Teams
- [ ] Multi-language support
- [ ] Advanced analytics and insights
- [ ] Calendar integration for scheduled reminders
- [ ] Export to PDF/Word format
- [ ] Real-time collaboration features
- [ ] Mobile application (iOS/Android)

---

## Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## Troubleshooting

### Common Issues

**Issue**: FFmpeg not found
- **Solution**: Install FFmpeg and ensure it's in your system PATH

**Issue**: Firebase authentication fails
- **Solution**: Check your Firebase configuration in `public/js/app.js`

**Issue**: Email sending fails
- **Solution**: Verify your SMTP credentials and app-specific password (for Gmail)

**Issue**: File upload fails
- **Solution**: Check file size (<100MB) and format compatibility

---

## License

This project is licensed under the ISC License.

---

## Acknowledgments

- **Google Gemini AI** for powerful natural language processing
- **Firebase** for authentication and database services
- **Node.js Community** for excellent packages and tools
- All contributors and users of this project

---

## Contact & Support

**Developer**: Isha Harne
**GitHub**: [@ishaharne03](https://github.com/ishaharne03)
**Repository**: [AI-meeting-summarizer](https://github.com/ishaharne03/AI-meeting-summarizer)

For issues and feature requests, please use the [GitHub Issues](https://github.com/ishaharne03/AI-meeting-summarizer/issues) page.

---

<div align="center">

**⭐ If you find this project useful, please consider giving it a star! ⭐**

Made with ❤️ by [Isha Harne](https://github.com/ishaharne03)

</div>
