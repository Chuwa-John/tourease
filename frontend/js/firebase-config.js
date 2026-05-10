import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDUVjJ1mIRxF54l0aHwoANZ95CVipn6grQ",
  authDomain: "tourease-86ca5.firebaseapp.com",
  projectId: "tourease-86ca5",
  storageBucket: "tourease-86ca5.firebasestorage.app",
  messagingSenderId: "476829436330",
  appId: "1:476829436330:web:aec3095fa35c75120383d3"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);