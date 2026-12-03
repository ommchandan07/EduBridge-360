// ============================================================
//  frontend/public/js/firebase-config.js
//  Shared Firebase configuration for the FRONTEND.
//
//  HOW TO SET THIS UP:
//  1. Go to console.firebase.google.com
//  2. Select your project → Project Settings (gear icon)
//  3. Scroll down to "Your apps" → Web app → Config
//  4. Copy the values and paste them below.
//
//  NOTE: These web keys are SAFE to expose in frontend code.
//        They are NOT the same as the Admin SDK credentials.
// ============================================================

// TODO: Replace all values below with your Firebase project config
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyCHRoW-HsIjpc7-fNZMij4dXiIkJy6uz-s",
  authDomain: "edubridge-360.firebaseapp.com",
  projectId: "edubridge-360",
  storageBucket: "edubridge-360.firebasestorage.app",
  messagingSenderId: "6865922139",
  appId: "1:6865922139:web:176e56fb02b521d7ab777e",
  measurementId: "G-YGJ4SMX6GC"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Export instances for use in other JS files
const firebaseAuth    = firebase.auth();
const firebaseStorage = firebase.storage();

// ── Helper: Get the current user's ID token ────────────────
// Call this before any API request that needs auth
async function getAuthToken() {
  const user = firebaseAuth.currentUser;
  if (!user) {
    throw new Error("Not logged in. Please sign in first.");
  }
  // getIdToken(true) forces a refresh if the token has expired
  return await user.getIdToken(true);
}

// ── Helper: Make an authenticated API call ─────────────────
// Usage: await apiCall("GET", "/api/students")
//        await apiCall("POST", "/api/students/apply", { cgpa: 8.5 })
async function apiCall(method, endpoint, body = null) {
  const BASE_URL = "https://edubridge-360.onrender.com"; // Change to deployed URL in production

  const token = await getAuthToken();

  const options = {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`,
    },
  };

  if (body && method !== "GET") {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${BASE_URL}${endpoint}`, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
  }

  return data;
}

// ── Helper: Show a toast notification ─────────────────────
function showToast(message, type = "info") {
  // Create container if it doesn't exist
  let container = document.getElementById("toast-container");
  if (!container) {
    container = document.createElement("div");
    container.id = "toast-container";
    container.className = "toast-container";
    document.body.appendChild(container);
  }

  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  // Auto-remove after 4 seconds
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.4s ease";
    setTimeout(() => toast.remove(), 400);
  }, 4000);
}
