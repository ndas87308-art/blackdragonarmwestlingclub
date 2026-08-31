import { getApps, getApp, initializeApp } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-app.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.18.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyApqRYMlA0FppVXkZB_HLPP68ZC3JNl7WE",
  authDomain: "dragonarmwestlingclub.firebaseapp.com",
  projectId: "dragonarmwestlingclub",
  storageBucket: "dragonarmwestlingclub.firebasestorage.app",
  messagingSenderId: "919213021989",
  appId: "1:919213021989:web:5df1a14020e31c8703d8cc",
  measurementId: "G-ZY0DDC0E67"
};

export const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

setPersistence(auth, browserLocalPersistence).catch(console.error);
