// ============================================================
//  backend/routes/sponsor.routes.js
//  Handles all /api/sponsors endpoints
// ============================================================

const express = require("express");
const router = express.Router();
const { db } = require("../config/firebase-admin");
const verifyToken = require("../middleware/verifyToken");
const requireRole = require("../middleware/requireRole");

// ── POST /api/sponsors/register ───────────────────────────
// Sponsor completes their profile after account creation
router.post("/register", verifyToken,requireRole("sponsor"), async (req, res) => {
  try {
    const uid = req.user.uid;
    const { companyName, budget, minCGPA, preferredCourse, description } = req.body;

    const sponsorData = {
      userId: uid,
      companyName,
      budget: parseFloat(budget),
      preferences: {
        minCGPA: parseFloat(minCGPA) || 0,
        preferredCourse: preferredCourse || "Any",
      },
      description: description || "",
      sponsoredStudents: [],
      createdAt: new Date().toISOString(),
    };

    // Use uid as the doc ID so it's easy to look up by user
    await db.collection("sponsors").doc(uid).set(sponsorData);

    res.status(201).json({
      success: true,
      message: "Sponsor profile created!",
      data: sponsorData,
    });
  } catch (error) {
    console.error("Sponsor register error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /api/sponsors/me ───────────────────────────────────
// Returns the logged-in sponsor's profile
router.get("/me", verifyToken, requireRole("sponsor"), async (req, res) => {
  try {
    const uid = req.user.uid;
    const doc = await db.collection("sponsors").doc(uid).get();

    if (!doc.exists) {
      return res.status(404).json({
        success: false,
        message: "Sponsor profile not found.",
      });
    }

    res.status(200).json({ success: true, data: { id: doc.id, ...doc.data() } });
  } catch (error) {
    console.error("Get sponsor error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── POST /api/sponsors/sponsor-student ────────────────────
// Sponsor selects a student to sponsor — creates a sponsorship record
router.post("/sponsor-student", verifyToken, requireRole("sponsor"), async (req, res) => {
  try {
    const sponsorId = req.user.uid;
    const { studentDocId, amount } = req.body;
    if (!studentDocId || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
  return res.status(400).json({ success: false, message: "Enter a valid amount." });
}
const sponsorDoc = await db.collection("sponsors").doc(sponsorId).get();
if (!sponsorDoc.exists) {
  return res.status(400).json({ success: false, message: "Please save your sponsor profile first." });
}

    // Verify student exists and is approved
    const studentDoc = await db.collection("students").doc(studentDocId).get();
    if (!studentDoc.exists) {
      return res.status(404).json({ success: false, message: "Student not found." });
    }
    if (studentDoc.data().applicationStatus !== "approved") {
      return res.status(400).json({
        success: false,
        message: "Student application is not yet approved.",
      });
    }
    if (studentDoc.data().sponsorId) {
  return res.status(409).json({ success: false, message: "This student already has a sponsor." });
}

    // Create sponsorship record
    const sponsorshipData = {
      studentId: studentDocId,
      sponsorId,
      amount: parseFloat(amount),
      startDate: new Date().toISOString(),
      status: "active",
    };

    const ref = await db.collection("sponsorships").add(sponsorshipData);

    // Update student's sponsorId field
    await db.collection("students").doc(studentDocId).update({ sponsorId });

    // Add student to sponsor's list
    const { FieldValue } = require("firebase-admin/firestore");
    await db
      .collection("sponsors")
      .doc(sponsorId)
      .update({ sponsoredStudents: FieldValue.arrayUnion(studentDocId) });

    // Create notifications for both parties
    const studentData = studentDoc.data();
    await db.collection("notifications").add({
      userId: studentData.userId,
      message: `Congratulations! You have received a sponsorship of ₹${amount}.`,
      read: false,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      message: "Sponsorship created successfully!",
      data: { id: ref.id, ...sponsorshipData },
    });
  } catch (error) {
    console.error("Sponsor student error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
