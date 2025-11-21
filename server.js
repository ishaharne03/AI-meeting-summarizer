require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const multer = require('multer');
const fs = require('fs').promises;
const geminiService = require('./server/services/geminiService');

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

app.post('/api/analyze-meeting', upload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No audio file provided' });
    }

    console.log('Processing file:', req.file.filename);
    
    const result = await geminiService.analyzeMeeting(req.file.path, req.file.mimetype);
    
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