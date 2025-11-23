const { db } = require('../config/firebase-admin');

class MeetingService {
  constructor() {
    this.collection = db.collection('meetings');
  }

  // Save meeting analysis for a specific user
  async saveMeeting(userId, fileName, analysisData) {
    try {
      const meetingData = {
        userId: userId,
        fileName: fileName,
        timestamp: new Date(),
        analysis: analysisData,
        metadata: {
          duration: analysisData.duration || 'Unknown',
          participantCount: analysisData.participants ? analysisData.participants.length : 0,
          actionItemCount: analysisData.action_items ? analysisData.action_items.length : 0,
          sentiment: analysisData.sentiment || 'neutral',
          meetingType: analysisData.meeting_type || 'other'
        }
      };

      // Add document to Firestore
      const docRef = await this.collection.add(meetingData);
      
      console.log('Meeting saved with ID:', docRef.id, 'for user:', userId);
      
      return {
        id: docRef.id,
        ...meetingData
      };
    } catch (error) {
      console.error('Error saving meeting:', error);
      throw new Error('Failed to save meeting data');
    }
  }

  // Get all meetings for a specific user
  async getUserMeetings(userId, limit = 50) {
    try {
      const snapshot = await this.collection
        .where('userId', '==', userId)
        .orderBy('timestamp', 'desc')
        .limit(limit)
        .get();

      const meetings = [];
      snapshot.forEach(doc => {
        meetings.push({
          id: doc.id,
          ...doc.data(),
          timestamp: doc.data().timestamp.toDate() // Convert Firestore timestamp
        });
      });

      console.log(`Retrieved ${meetings.length} meetings for user:`, userId);
      return meetings;
    } catch (error) {
      console.error('Error getting user meetings:', error);
      throw new Error('Failed to retrieve meetings');
    }
  }

  // Get a specific meeting (only if it belongs to the user)
  async getMeeting(userId, meetingId) {
    try {
      const doc = await this.collection.doc(meetingId).get();
      
      if (!doc.exists) {
        throw new Error('Meeting not found');
      }

      const data = doc.data();
      
      // Check if meeting belongs to the user
      if (data.userId !== userId) {
        throw new Error('Unauthorized: Meeting does not belong to user');
      }

      return {
        id: doc.id,
        ...data,
        timestamp: data.timestamp.toDate()
      };
    } catch (error) {
      console.error('Error getting meeting:', error);
      throw error;
    }
  }

  // Delete a meeting (only if it belongs to the user)
  async deleteMeeting(userId, meetingId) {
    try {
      const doc = await this.collection.doc(meetingId).get();
      
      if (!doc.exists) {
        throw new Error('Meeting not found');
      }

      const data = doc.data();
      
      // Check if meeting belongs to the user
      if (data.userId !== userId) {
        throw new Error('Unauthorized: Meeting does not belong to user');
      }

      await this.collection.doc(meetingId).delete();
      console.log('Meeting deleted:', meetingId, 'for user:', userId);
      
      return true;
    } catch (error) {
      console.error('Error deleting meeting:', error);
      throw error;
    }
  }

  // Get user statistics
  async getUserStats(userId) {
    try {
      const snapshot = await this.collection
        .where('userId', '==', userId)
        .get();

      let totalMeetings = 0;
      let totalMinutes = 0;
      const meetingTypes = {};
      const sentiments = {};

      snapshot.forEach(doc => {
        const data = doc.data();
        totalMeetings++;

        // Extract minutes from duration string (e.g., "15 minutes")
        if (data.metadata?.duration) {
          const match = data.metadata.duration.match(/(\d+)/);
          if (match) {
            totalMinutes += parseInt(match[1]);
          }
        }

        // Count meeting types
        const type = data.metadata?.meetingType || 'other';
        meetingTypes[type] = (meetingTypes[type] || 0) + 1;

        // Count sentiments
        const sentiment = data.metadata?.sentiment || 'neutral';
        sentiments[sentiment] = (sentiments[sentiment] || 0) + 1;
      });

      return {
        totalMeetings,
        totalMinutes,
        meetingTypes,
        sentiments
      };
    } catch (error) {
      console.error('Error getting user stats:', error);
      throw new Error('Failed to get user statistics');
    }
  }
}

module.exports = new MeetingService();