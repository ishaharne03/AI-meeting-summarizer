const admin = require('firebase-admin');
const path = require('path');

// Path to your Firebase Admin SDK key file
const serviceAccountPath = path.join(process.cwd(), 'ai-meeting-summarizer-firebase-admin-key.json');

try {
  // Initialize Firebase Admin SDK
  const serviceAccount = require(serviceAccountPath);
  
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    projectId: process.env.FIREBASE_PROJECT_ID || 'ai-meeting-summarizer-4263e'
  });

  console.log('Firebase Admin SDK initialized successfully');
} catch (error) {
  console.error('Error initializing Firebase Admin SDK:', error.message);
  process.exit(1);
}

// Initialize Firestore
const db = admin.firestore();

module.exports = { admin, db };