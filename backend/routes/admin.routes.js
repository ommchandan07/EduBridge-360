// ============================================================
//  backend/routes/admin.routes.js
//  Handles all /api/admin endpoints
// ============================================================

const express = require("express");
const router = express.Router();
const { db } = require("../config/firebase-admin");
const verifyToken = require("../middleware/verifyToken");

// ── Middleware: Admin Only ─────────────────────────────────
// This runs before every admin route to ensure only admins can access them
const adminOnly = async (req, res, next) => {
  try {
    const uid = req.user.uid;
    const userDoc = await db.collection("users").doc(uid).get();

    if (!userDoc.exists || userDoc.data().role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access denied. Admin only.",
      });
    }

    next();
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Apply verifyToken + adminOnly to ALL routes in this file
router.use(verifyToken, adminOnly);

// ── GET /api/admin/dashboard ───────────────────────────────
// Returns platform-wide statistics for the admin overview
router.get("/dashboard", async (req, res) => {
  try {
    const [usersSnap, studentsSnap, sponsorsSnap, sponsorshipsSnap] =
      await Promise.all([
        db.collection("users").get(),
        db.collection("students").get(),
        db.collection("sponsors").get(),
        db.collection("sponsorships").get(),
      ]);

    // Count pending applications
    const pendingCount = studentsSnap.docs.filter(
      (doc) => doc.data().applicationStatus === "pending"
    ).length;

    // Count active sponsorships
    const activeSponshorships = sponsorshipsSnap.docs.filter(
      (doc) => doc.data().status === "active"
    ).length;

    res.status(200).json({
      success: true,
      data: {
        totalUsers: usersSnap.size,
        totalStudents: studentsSnap.size,
        totalSponsors: sponsorsSnap.size,
        totalSponsorships: sponsorshipsSnap.size,
        pendingApplications: pendingCount,
        activeSponsorships: activeSponshorships,
      },
    });
  } catch (error) {
    console.error("Dashboard error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /api/admin/applications ────────────────────────────
// Returns all student applications for the admin to review
router.get("/applications", async (req, res) => {
  try {
    const snapshot = await db
      .collection("students")
      .orderBy("appliedAt", "desc")
      .get();

    const applications = [];
    snapshot.forEach((doc) => {
      applications.push({ id: doc.id, ...doc.data() });
    });

    res.status(200).json({ success: true, data: applications });
  } catch (error) {
    console.error("Applications error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── PUT /api/admin/applications/:id ───────────────────────
// Admin approves or rejects a student application
router.put("/applications/:id", async (req, res) => {
  try {
    const { status, adminNote } = req.body; // status: "approved" | "rejected"

    const allowedStatuses = ["approved", "rejected", "pending"];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be: approved, rejected, or pending",
      });
    }

    await db.collection("students").doc(req.params.id).update({
      applicationStatus: status,
      adminNote: adminNote || "",
      reviewedAt: new Date().toISOString(),
    });

    // Get student to send notification
    const studentDoc = await db.collection("students").doc(req.params.id).get();
    if (studentDoc.exists) {
      const statusMsg =
        status === "approved"
          ? "Your sponsorship application has been approved! 🎉"
          : `Your application was ${status}. ${adminNote || ""}`;

      await db.collection("notifications").add({
        userId: studentDoc.data().userId,
        message: statusMsg,
        read: false,
        createdAt: new Date().toISOString(),
      });
    }

    res.status(200).json({
      success: true,
      message: `Application ${status} successfully.`,
    });
  } catch (error) {
    console.error("Update application error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// ── GET /api/admin/users ───────────────────────────────────
// Returns all registered users
router.get("/users", async (req, res) => {
  try {
    const snapshot = await db
      .collection("users")
      .orderBy("createdAt", "desc")
      .get();

    const users = [];
    snapshot.forEach((doc) => {
      users.push({ id: doc.id, ...doc.data() });
    });

    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
