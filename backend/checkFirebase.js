require("dotenv").config();
const { auth } = require("./config/firebase-admin");
const k = process.env.FIREBASE_PRIVATE_KEY || "";
console.log("project:", process.env.FIREBASE_PROJECT_ID);
console.log("email set:", !!process.env.FIREBASE_CLIENT_EMAIL);
console.log("key has BEGIN:", k.includes("BEGIN PRIVATE KEY"));
console.log("key has \\n:", k.includes("\\n"));
auth.listUsers(1)
  .then(() => console.log("✅ Firebase Admin works"))
  .catch((e) => console.log("❌", e.code, e.message));