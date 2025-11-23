require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs').promises;
const geminiService = require('./server/services/geminiService');
const meetingService = require('./server/services/meetingService');
const emailService = require('./server/services/emailService');
const { authenticateUser } = require('./server/middleware/auth');

const app = express();
const PORT = process.env.PORT || 3000;

const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = 'uploads';
    try {
      await fs.access(uploadDir);
    } catch {
      await fs.mkdir(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: {
    fileSize: 100 * 1024 * 1024
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = [
      // Audio formats
      'audio/mpeg', 
      'audio/mp4', 
      'audio/wav', 
      'audio/webm', 
      'audio/ogg', 
      'audio/mp3',
      'audio/x-m4a',
      'audio/m4a',
      'audio/aac',
      'audio/flac',
      'audio/aiff',
      'audio/x-aiff',
      'audio/x-wav',
      // Video formats
      'video/mp4',
      'video/mpeg',
      'video/quicktime', // MOV files
      'video/x-msvideo', // AVI files
      'video/x-flv', // FLV files
      'video/webm',
      'video/x-ms-wmv', // WMV files
      'video/3gpp'
    ];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      console.log('Rejected file type:', file.mimetype);
      cb(new Error(`Invalid file type. Received: ${file.mimetype}. Only audio and video files are allowed.`));
    }
  }
});

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.post('/api/analyze-meeting', authenticateUser, upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    console.log('Processing file:', req.file.filename);
    
    const result = await geminiService.analyzeMeeting(req.file.path, req.file.mimetype);
    
    // Save meeting analysis to Firestore for this user
    try {
      const savedMeeting = await meetingService.saveMeeting(
        req.user.uid, 
        req.file.originalname, 
        result
      );
      console.log('Meeting saved to database for user:', req.user.email);
      
      // Add the meeting ID to the response
      result.meetingId = savedMeeting.id;
    } catch (saveError) {
      console.error('Error saving meeting to database:', saveError);
      // Continue even if save fails - don't break the analysis response
    }
    
    await fs.unlink(req.file.path);
    
    res.json(result);
  } catch (error) {
    console.error('Error analyzing meeting:', error);
    
    if (req.file && req.file.path) {
      try {
        await fs.unlink(req.file.path);
      } catch (unlinkError) {
        console.error('Error deleting file:', unlinkError);
      }
    }
    
    res.status(500).json({ 
      error: 'Failed to analyze meeting', 
      details: error.message 
    });
  }
});

// Get user's meeting history
app.get('/api/meetings', authenticateUser, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const meetings = await meetingService.getUserMeetings(req.user.uid, limit);
    
    res.json({
      success: true,
      meetings: meetings,
      total: meetings.length
    });
  } catch (error) {
    console.error('Error fetching user meetings:', error);
    res.status(500).json({
      error: 'Failed to fetch meetings',
      details: error.message
    });
  }
});

// Get specific meeting by ID
app.get('/api/meetings/:id', authenticateUser, async (req, res) => {
  try {
    const meetingId = req.params.id;
    const meeting = await meetingService.getMeeting(req.user.uid, meetingId);
    
    res.json({
      success: true,
      meeting: meeting
    });
  } catch (error) {
    console.error('Error fetching meeting:', error);
    
    if (error.message.includes('not found')) {
      res.status(404).json({ error: 'Meeting not found' });
    } else if (error.message.includes('Unauthorized')) {
      res.status(403).json({ error: 'Access denied' });
    } else {
      res.status(500).json({ error: 'Failed to fetch meeting' });
    }
  }
});

// Delete a meeting
app.delete('/api/meetings/:id', authenticateUser, async (req, res) => {
  try {
    const meetingId = req.params.id;
    await meetingService.deleteMeeting(req.user.uid, meetingId);
    
    res.json({
      success: true,
      message: 'Meeting deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting meeting:', error);
    
    if (error.message.includes('not found')) {
      res.status(404).json({ error: 'Meeting not found' });
    } else if (error.message.includes('Unauthorized')) {
      res.status(403).json({ error: 'Access denied' });
    } else {
      res.status(500).json({ error: 'Failed to delete meeting' });
    }
  }
});

// Get user statistics
app.get('/api/user/stats', authenticateUser, async (req, res) => {
  try {
    const stats = await meetingService.getUserStats(req.user.uid);
    
    res.json({
      success: true,
      stats: stats
    });
  } catch (error) {
    console.error('Error fetching user stats:', error);
    res.status(500).json({
      error: 'Failed to fetch statistics',
      details: error.message
    });
  }
});

// Send emails for meeting action items
app.post('/api/send-emails', authenticateUser, async (req, res) => {
  try {
    const { meetingId, emailType = 'action_items' } = req.body;
    
    if (!meetingId) {
      return res.status(400).json({ error: 'Meeting ID is required' });
    }

    // Get the meeting data
    const meeting = await meetingService.getMeeting(req.user.uid, meetingId);
    
    if (!meeting || !meeting.participantEmails || meeting.participantEmails.length === 0) {
      return res.status(400).json({ 
        error: 'No participant emails found for this meeting' 
      });
    }

    const results = [];

    if (emailType === 'summary') {
      // Send meeting summary to all participants
      const summaryResults = await emailService.sendMeetingSummaryEmail(
        meeting.participantEmails,
        meeting,
        req.user.name || req.user.email
      );
      results.push(...summaryResults);
    } else {
      // Send action items to specific assignees
      const actionItems = meeting.analysis?.action_items || [];
      
      if (actionItems.length === 0) {
        return res.status(400).json({ 
          error: 'No action items found in this meeting' 
        });
      }

      // Group action items by assigned email
      const actionsByEmail = {};
      
      for (const item of actionItems) {
        // Try to match assignee name to participant emails
        const assignedEmail = findMatchingEmail(item.assigned_to, meeting.participantEmails);
        
        if (assignedEmail) {
          if (!actionsByEmail[assignedEmail]) {
            actionsByEmail[assignedEmail] = [];
          }
          actionsByEmail[assignedEmail].push(item);
        }
      }

      // Send emails to each assignee
      for (const [email, items] of Object.entries(actionsByEmail)) {
        try {
          const result = await emailService.sendActionItemEmail(
            email,
            getNameFromEmail(email),
            items,
            {
              fileName: meeting.fileName,
              date: meeting.timestamp
            }
          );
          results.push(result);
        } catch (error) {
          results.push({
            success: false,
            error: error.message,
            recipient: email
          });
        }
      }
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    res.json({
      success: true,
      message: `Emails sent: ${successful} successful, ${failed} failed`,
      results: results,
      summary: {
        total: results.length,
        successful,
        failed
      }
    });

  } catch (error) {
    console.error('Error sending emails:', error);
    res.status(500).json({
      error: 'Failed to send emails',
      details: error.message
    });
  }
});

// Send action item reminders
app.post('/api/send-reminders', authenticateUser, async (req, res) => {
  try {
    console.log('Received reminder request:', req.body); // Debug log
    const { selectedItems, meetingData } = req.body;
    
    if (!selectedItems || selectedItems.length === 0) {
      return res.status(400).json({ error: 'No action items provided' });
    }

    console.log(`Sending reminders for ${selectedItems.length} action items`); // Debug log

    const results = [];

    // Send individual reminder emails
    for (const item of selectedItems) {
      try {
        const result = await emailService.sendActionItemEmail(
          item.email,
          getNameFromEmail(item.email),
          [item], // Send as array since service expects array
          {
            fileName: meetingData.fileName || 'Meeting Analysis',
            date: new Date(meetingData.date),
            summary: meetingData.summary || null
          }
        );
        results.push(result);
      } catch (error) {
        results.push({
          success: false,
          error: error.message,
          recipient: item.email
        });
      }
    }

    const successful = results.filter(r => r.success).length;
    const failed = results.filter(r => !r.success).length;

    res.json({
      success: true,
      message: `Reminders sent: ${successful} successful, ${failed} failed`,
      results: results,
      summary: {
        total: results.length,
        successful,
        failed
      }
    });

  } catch (error) {
    console.error('Error sending reminders:', error);
    res.status(500).json({
      error: 'Failed to send reminders',
      details: error.message
    });
  }
});

// Helper function to match assignee names to emails
function findMatchingEmail(assigneeName, participantEmails) {
  if (!assigneeName || assigneeName === 'Unassigned') return null;
  
  // First, check if the assignee name is already an email
  if (participantEmails.includes(assigneeName.toLowerCase())) {
    return assigneeName.toLowerCase();
  }
  
  // Try to find a match based on name in email address
  const nameParts = assigneeName.toLowerCase().split(' ');
  
  for (const email of participantEmails) {
    const emailName = email.split('@')[0].toLowerCase();
    
    // Check if any part of the name matches the email username
    for (const part of nameParts) {
      if (emailName.includes(part) || part.includes(emailName)) {
        return email;
      }
    }
  }
  
  return null; // No match found
}

// Helper function to extract name from email
function getNameFromEmail(email) {
  const username = email.split('@')[0];
  return username.replace(/[._]/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
}

app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File size too large. Maximum size is 100MB.' });
    }
    return res.status(400).json({ error: error.message });
  }
  res.status(500).json({ error: error.message });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});