/**
 * Replace these values with your Firebase project config from console.firebase.google.com
 * Project Settings → General → Your apps → Firebase SDK snippet → Config
 */

const firebaseConfig = {
  apiKey: "AIzaSyDQH6GsqCKn1MmJkcGERWKnpgVxDYjTqS0",
  authDomain: "village-digital-seva-por-3f15d.firebaseapp.com",
  projectId: "village-digital-seva-por-3f15d",
  storageBucket: "village-digital-seva-por-3f15d.firebasestorage.app",
  messagingSenderId: "551250882234",
  appId: "1:551250882234:web:899bdbe1de13f7f843dc83",
  measurementId: "G-VX36H6ZT4D"
};

// Initialize Firebase (compat SDK — loaded via script tags in HTML)
const app = firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();
