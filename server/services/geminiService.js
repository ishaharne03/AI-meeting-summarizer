const { GoogleGenerativeAI } = require('@google/generative-ai');
const { GoogleAIFileManager } = require('@google/generative-ai/server');
const fs = require('fs').promises;
const path = require('path');
const ffmpeg = require('fluent-ffmpeg');

class GeminiService {
  constructor() {
    if (!process.env.GEMINI_API_KEY) {
      throw new Error('GEMINI_API_KEY is required in environment variables');
    }
    this.genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    this.fileManager = new GoogleAIFileManager(process.env.GEMINI_API_KEY);
    
    // Model for transcription - NO TOKEN LIMITS
    this.transcriptionModel = this.genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      generationConfig: {
        temperature: 0.1
        // NO maxOutputTokens - let it use whatever it needs
      }
    });
    
    // Model for analysis - NO TOKEN LIMITS
    this.analysisModel = this.genAI.getGenerativeModel({ 
      model: "gemini-2.5-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.7,
        topP: 0.8,
        topK: 40
        // NO maxOutputTokens - unlimited
      }
    });
  }

  extractAudioFromVideo(videoPath) {
    return new Promise((resolve, reject) => {
      const outputPath = videoPath.replace(path.extname(videoPath), '_audio.mp3');
      console.log('Extracting audio from video to:', outputPath);
      
      ffmpeg(videoPath)
        .outputOptions([
          '-vn', // No video
          '-ar', '44100', // Audio sample rate
          '-ac', '2', // Audio channels
          '-b:a', '192k' // Audio bitrate
        ])
        .output(outputPath)
        .on('end', () => {
          console.log('Audio extraction completed');
          resolve(outputPath);
        })
        .on('error', (err) => {
          console.error('Error extracting audio:', err);
          reject(err);
        })
        .on('progress', (progress) => {
          if (progress.percent) {
            console.log(`Extracting audio: ${Math.round(progress.percent)}% complete`);
          }
        })
        .run();
    });
  }

  async analyzeMeeting(filePath, mimeType) {
    let uploadedFile = null;
    let extractedAudioPath = null;
    const isVideo = mimeType.startsWith('video/');
    
    try {
      let fileToUpload = filePath;
      let mimeToUse = mimeType;
      
      // If it's a video, extract audio first
      if (isVideo) {
        console.log('Video detected, extracting audio for better processing...');
        extractedAudioPath = await this.extractAudioFromVideo(filePath);
        fileToUpload = extractedAudioPath;
        mimeToUse = 'audio/mp3';
      }
      
      console.log(`Uploading ${isVideo ? 'extracted audio' : 'audio'} file to Gemini...`);
      uploadedFile = await this.fileManager.uploadFile(fileToUpload, {
        mimeType: mimeToUse,
        displayName: isVideo ? "Extracted Meeting Audio" : "Meeting Audio"
      });
      
      console.log('File uploaded successfully:', uploadedFile.file.uri);
      console.log('Waiting for file to be processed...');
      
      // Wait for file to be active
      let file = await this.fileManager.getFile(uploadedFile.file.name);
      while (file.state === 'PROCESSING') {
        await new Promise(resolve => setTimeout(resolve, 1000));
        file = await this.fileManager.getFile(uploadedFile.file.name);
      }
      
      if (file.state === 'FAILED') {
        throw new Error('File processing failed');
      }
      
      console.log('File is ready, getting transcript...');

      // Try to get transcript in chunks for long meetings
      let fullTranscript = '';
      
      // Transcript prompt with speaker formatting
      const transcriptPrompt = `Please provide a complete transcript of this audio recording with the following formatting:

1. Identify speakers by name when possible (e.g., "Bala Krishna:", "Jing Li:", "Sam:")
2. If you cannot identify the speaker, use "Speaker 1:", "Speaker 2:", etc.
3. Add a blank line between different speakers' dialogue
4. Format like this:

Speaker Name: Their complete statement here.

Another Speaker: Their response or statement.

Speaker Name: Next thing they say.

Include everything that was said from start to finish with proper speaker attribution.`;
      
      try {
        const transcriptResult = await this.transcriptionModel.generateContent([
          {
            fileData: {
              mimeType: uploadedFile.file.mimeType,
              fileUri: uploadedFile.file.uri
            }
          },
          { text: transcriptPrompt }
        ]);

        const transcriptResponse = await transcriptResult.response;
        fullTranscript = transcriptResponse.text();
        
        console.log('Transcript obtained, length:', fullTranscript.length);
      } catch (transcriptError) {
        console.error('Error getting transcript:', transcriptError);
        fullTranscript = 'Unable to generate transcript due to an error.';
      }
      
      console.log('Now analyzing the meeting content...');

      // STEP 2: Analyze the meeting based on the transcript
      const analysisPrompt = `Based on this meeting recording, provide a comprehensive analysis in JSON format.

${fullTranscript.length > 10000 ? 'Note: This is a long meeting. Please analyze the entire content.' : ''}

Return a JSON object with this EXACT structure:
{
  "summary": "2-3 paragraph comprehensive summary covering all major topics and outcomes",
  "key_points": ["5-10 main discussion points from throughout the meeting"],
  "action_items": [
    {
      "task": "Clear description of action item",
      "assigned_to": "Person responsible or Unassigned",
      "due_date": "Due date if mentioned or Not specified",
      "priority": "High/Medium/Low/Not specified",
      "context": "Brief reason why this is needed"
    }
  ],
  "decisions": ["All decisions made during the meeting"],
  "participants": ["Names of all participants (e.g., Jing Li, Bala Krishna, Ling Lan, Jiajing, Sam Meter)"],
  "duration": "Estimated duration based on content",
  "sentiment": "positive/neutral/negative/mixed",
  "meeting_type": "panel-discussion/standup/planning/review/brainstorming/other",
  "next_steps": "Summary of immediate next steps",
  "topics_discussed": ["Machine Learning", "Pinterest Technology", "Other main topics"],
  "follow_up_required": true or false,
  "risks_identified": ["Any risks or concerns mentioned"]
}

IMPORTANT: Analyze the ENTIRE meeting content, not just the beginning. Return ONLY valid JSON.`;

      const analysisResult = await this.analysisModel.generateContent([
        {
          fileData: {
            mimeType: uploadedFile.file.mimeType,
            fileUri: uploadedFile.file.uri
          }
        },
        { text: analysisPrompt }
      ]);

      const analysisResponse = await analysisResult.response;
      const analysisText = analysisResponse.text();
      
      console.log('Analysis complete, parsing results...');
      
      // Delete the uploaded file from Gemini
      try {
        await this.fileManager.deleteFile(uploadedFile.file.name);
        console.log('Uploaded file deleted from Gemini');
      } catch (deleteError) {
        console.error('Error deleting file from Gemini:', deleteError);
      }
      
      try {
        // Parse the analysis JSON
        let analysisJson;
        
        // Remove any markdown formatting if present
        let cleanedText = analysisText;
        if (analysisText.includes('```json')) {
          cleanedText = analysisText.replace(/```json\n?/g, '').replace(/```\n?/g, '');
        } else if (analysisText.includes('```')) {
          cleanedText = analysisText.replace(/```\n?/g, '');
        }
        
        try {
          analysisJson = JSON.parse(cleanedText);
        } catch (firstError) {
          console.error('First parse attempt failed, trying to extract JSON...');
          const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            analysisJson = JSON.parse(jsonMatch[0]);
          } else {
            throw firstError;
          }
        }
        
        // Add the full transcript to the analysis
        analysisJson.transcript = fullTranscript;
        
        return this.validateAndCleanResponse(analysisJson);
      } catch (parseError) {
        console.error('Error parsing JSON response:', parseError);
        console.log('Raw analysis response:', analysisText.substring(0, 500));
        
        // Return with at least the transcript
        return this.validateAndCleanResponse({
          transcript: fullTranscript,
          summary: 'Analysis completed. Please review the transcript for full details.',
          key_points: ['Meeting transcript has been generated', 'Full analysis may require manual review'],
          action_items: [],
          decisions: [],
          participants: [],
          duration: 'See transcript',
          sentiment: 'neutral',
          meeting_type: 'other',
          next_steps: 'Review the transcript for action items and decisions.',
          topics_discussed: [],
          follow_up_required: false,
          risks_identified: []
        });
      }
    } catch (error) {
      // Clean up uploaded file if there was an error
      if (uploadedFile) {
        try {
          await this.fileManager.deleteFile(uploadedFile.file.name);
        } catch (deleteError) {
          console.error('Error deleting file from Gemini:', deleteError);
        }
      }
      
      console.error('Error in Gemini service:', error);
      throw error;
    } finally {
      // Clean up extracted audio file if it was created
      if (extractedAudioPath) {
        try {
          await fs.unlink(extractedAudioPath);
          console.log('Extracted audio file cleaned up');
        } catch (cleanupError) {
          console.error('Error cleaning up extracted audio:', cleanupError);
        }
      }
    }
  }

  validateAndCleanResponse(response) {
    const template = {
      transcript: '',
      summary: '',
      key_points: [],
      action_items: [],
      decisions: [],
      participants: [],
      duration: '',
      sentiment: 'neutral',
      meeting_type: 'other',
      next_steps: '',
      topics_discussed: [],
      follow_up_required: false,
      risks_identified: []
    };

    const cleaned = { ...template };

    if (response.transcript) cleaned.transcript = response.transcript;
    if (response.summary) cleaned.summary = response.summary;
    if (Array.isArray(response.key_points)) cleaned.key_points = response.key_points;
    if (Array.isArray(response.action_items)) {
      cleaned.action_items = response.action_items.map(item => ({
        task: item.task || '',
        assigned_to: item.assigned_to || 'Unassigned',
        due_date: item.due_date || 'Not specified',
        priority: item.priority || 'Not specified',
        context: item.context || ''
      }));
    }
    if (Array.isArray(response.decisions)) cleaned.decisions = response.decisions;
    if (Array.isArray(response.participants)) cleaned.participants = response.participants;
    if (response.duration) cleaned.duration = response.duration;
    if (response.sentiment) cleaned.sentiment = response.sentiment;
    if (response.meeting_type) cleaned.meeting_type = response.meeting_type;
    if (response.next_steps) cleaned.next_steps = response.next_steps;
    if (Array.isArray(response.topics_discussed)) cleaned.topics_discussed = response.topics_discussed;
    if (typeof response.follow_up_required === 'boolean') cleaned.follow_up_required = response.follow_up_required;
    if (Array.isArray(response.risks_identified)) cleaned.risks_identified = response.risks_identified;
    
    // Add visual insights if present (for video analysis)
    if (response.visual_insights) {
      cleaned.visual_insights = {
        screen_shares: response.visual_insights.screen_shares || [],
        presentations: response.visual_insights.presentations || [],
        engagement_level: response.visual_insights.engagement_level || 'medium',
        non_verbal_cues: response.visual_insights.non_verbal_cues || [],
        notable_moments: response.visual_insights.notable_moments || []
      };
    }

    return cleaned;
  }
}

module.exports = new GeminiService();