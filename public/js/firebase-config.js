// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDBd71Q5YHqQbviuTygp3wKiRXRyt6Cxgg",
  authDomain: "ai-meeting-summarizer-4263e.firebaseapp.com",
  projectId: "ai-meeting-summarizer-4263e",
  storageBucket: "ai-meeting-summarizer-4263e.firebasestorage.app",
  messagingSenderId: "603917804662",
  appId: "1:603917804662:web:06a42bf2ad44f19cd8eb57",
  measurementId: "G-NVH93PD0VS"
};

// Initialize Firebase
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();