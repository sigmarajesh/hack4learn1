import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyDjSpkBWcac8Vk37MlUcCUv4rumo7dlLQA",
  authDomain: "hack4learn-e6cce.firebaseapp.com",
  projectId: "hack4learn-e6cce",
  storageBucket: "hack4learn-e6cce.firebasestorage.app",
  messagingSenderId: "969140192226",
  appId: "1:969140192226:web:7e5a4e758a3f9dfe936fbb",
  measurementId: "G-EQ4V8H0KEF"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
