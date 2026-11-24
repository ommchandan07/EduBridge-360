// ============================================================
//  backend/routes/auth.routes.js
//  Handles: POST /api/auth/register
//           POST /api/auth/login
// ============================================================

const express = require("express");
const router = express.Router();
const { db, auth } = require("../config/firebase-admin");
const verifyToken = require("../middleware/verifyToken");

// ── POST /api/auth/register ────────────────────────────────
// Called after Firebase creates the user on the frontend.
// We use this to save the user's role and name to Firestore.
router.post("/register", verifyToken, async (req, res) => {
  try {
    const { name, role } = req.body;
    const uid = req.user.uid;
    const email = req.user.email;

    // Validate role — only these three are allowed
    const allowedRoles = ["student", "sponsor"];
    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role. Must be: student, sponsor",
      });
    }

    // Save user profile to Firestore /users collection
    // Check whether the user profile already exists
const userRef = db.collection("users").doc(uid);
const existingUser = await userRef.get();

if (existingUser.exists) {
  return res.status(409).json({
    success: false,
    message: "User profile already exists.",
  });
}

// Save user profile to Firestore
await userRef.set({
  name,
  email,
  role,
  createdAt: new Date().toISOString(),
});

    // Set custom claim on Firebase token so the role is accessible everywhere
    await auth.setCustomUserClaims(uid, { role });

    res.status(201).json({
      success: true,
      message: "User registered successfully!",
      data: { uid, name, email, role },
    });
  } catch (error) {
    console.error("Register error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── POST /api/auth/login ───────────────────────────────────
// Called after Firebase signs the user in on the frontend.
// We fetch their role from Firestore so the frontend can redirect them.
router.post("/login", verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;

    // Get user document from Firestore
    const userDoc = await db.collection("users").doc(uid).get();

    if (!userDoc.exists) {
      return res.status(404).json({
        success: false,
        message: "User profile not found. Please complete registration.",
      });
    }

    const userData = userDoc.data();

    res.status(200).json({
      success: true,
      message: "Login successful!",
      data: {
        uid,
        name: userData.name,
        email: userData.email,
        role: userData.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});
module.exports=router;
