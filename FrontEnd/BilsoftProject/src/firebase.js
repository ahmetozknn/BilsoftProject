// firebase.js
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCIwIR82UmXqa8zcg7s_IWHHAGEUJcumPs",
  authDomain: "bilsoftproject.firebaseapp.com",
  projectId: "bilsoftproject",
  storageBucket: "bilsoftproject.firebasestorage.app",
  messagingSenderId: "17132769401",
  appId: "1:17132769401:web:8df7efbdc462a675d1c4a8",
  measurementId: "G-Y9W0MCXK2Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { auth, googleProvider };
export default app;
