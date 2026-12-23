import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { initializeFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";
import { getAuth, setPersistence, browserLocalPersistence } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyD2JWvj1tDWB-mWUgXSHC4TY3KcTZ3LSzM",
  authDomain: "crm-dashboard-775e6.firebaseapp.com",
  projectId: "crm-dashboard-775e6",
  storageBucket: "crm-dashboard-775e6.firebasestorage.app",
  messagingSenderId: "168710500229",
  appId: "1:168710500229:web:bc07f6d3e63e08e6475eec"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Keep user logged in across page reloads and browser restarts
setPersistence(auth, browserLocalPersistence).catch((err) => {
  console.error("Auth persistence error:", err);
});

export const db = initializeFirestore(app, {
  experimentalForceLongPolling: true,
  useFetchStreams: false
});
