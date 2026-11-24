// ============================================================
//  backend/routes/student.routes.js
//  Handles all /api/students endpoints
// ============================================================

const express = require("express");
const router = express.Router();
const { db } = require("../config/firebase-admin");
const verifyToken = require("../middleware/verifyToken");

// ── GET /api/students ──────────────────────────────────────
// Returns all approved student profiles (sponsors & admin can see this)
router.get("/", verifyToken, async (req, res) => {
  try {
    const snapshot = await db
      .collection("students")
      .where("applicationStatus", "==", "approved")
      .get();

    const students = [];
    snapshot.forEach((doc) => {
      students.push({ id: doc.id, ...doc.data() });
    });

    res.status(200).json({ success: true, data: students });
  } catch (error) {
    console.error("Get students error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /api/students/me ───────────────────────────────────
// Returns the logged-in student's own profile
router.get("/me", verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const snapshot = await db
      .collection("students")
      .where("userId", "==", uid)
      .limit(1)
      .get();

    if (snapshot.empty) {
      return res.status(404).json({
        success: false,
        message: "Student profile not found. Please complete your application.",
      });
    }

    const doc = snapshot.docs[0];
    res.status(200).json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error("Get my profile error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /api/students/:id ──────────────────────────────────
// Returns a single student's profile by their Firestore document ID
router.get("/:id", verifyToken, async (req, res) => {
  try {
    const doc = await db.collection("students").doc(req.params.id).get();

    if (!doc.exists) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }

    res.status(200).json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error("Get student error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── POST /api/students/apply ───────────────────────────────
// Student submits their sponsorship application
router.post("/apply", verifyToken, async (req, res) => {
  try {
    const uid = req.user.uid;
    const { university, course, cgpa, financialNeed, documents } = req.body;

    // Check if student already applied
    const existing = await db
      .collection("students")
      .where("userId", "==", uid)
      .limit(1)
      .get();

    if (!existing.empty) {
      return res.status(409).json({
        success: false,
        message: "You have already submitted an application.",
      });
    }

    // Get user's name from /users collection
    const userDoc = await db.collection("users").doc(uid).get();
    const userName = userDoc.exists ? userDoc.data().name : "Unknown";

    const applicationData = {
      userId: uid,
      name: userName,
      university,
      course,
      cgpa: parseFloat(cgpa),
      financialNeed,
      documents: documents || [],           // Array of Firebase Storage URLs
      applicationStatus: "pending",          // Admin will approve/reject
      sponsorId: null,
      academicReports: [],
      appliedAt: new Date().toISOString(),
    };

    const docRef = await db.collection("students").add(applicationData);

    res.status(201).json({
      success: true,
      message: "Application submitted! Awaiting admin review.",
      data: { id: docRef.id, ...applicationData },
    });
  } catch (error) {
    console.error("Apply error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PUT /api/students/:id/progress ────────────────────────
// Student adds an academic progress report (semester result)
router.put("/:id/progress", verifyToken, async (req, res) => {
  try {
    const { term, cgpa, remarks } = req.body;

    const newReport = {
      term,
      cgpa: parseFloat(cgpa),
      remarks: remarks || "",
      submittedAt: new Date().toISOString(),
    };

    // arrayUnion appends to the academicReports array without overwriting it
    const { FieldValue } = require("firebase-admin/firestore");
    await db
      .collection("students")
      .doc(req.params.id)
      .update({
        academicReports: FieldValue.arrayUnion(newReport),
      });

    res.status(200).json({
      success: true,
      message: "Progress report added successfully!",
      data: newReport,
    });
  } catch (error) {
    console.error("Progress update error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
