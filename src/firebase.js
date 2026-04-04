import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyC1VfnivRG6GJdmeBNUHi1X9YaXx0QAQas",
  authDomain: "syou4kanji.firebaseapp.com",
  projectId: "syou4kanji",
  storageBucket: "syou4kanji.firebasestorage.app",
  messagingSenderId: "1005832821766",
  appId: "1:1005832821766:web:3021ba142918f6a7a47787",
  measurementId: "G-RDLFCJd6FPR"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
