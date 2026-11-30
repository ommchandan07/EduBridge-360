const { db } = require("../config/firebase-admin");

const requireRole = (...roles) => async (req, res, next) => {
  try {
    const doc = await db.collection("users").doc(req.user.uid).get();
    if (!doc.exists || !roles.includes(doc.data().role)) {
      return res.status(403).json({ success: false, message: "Access denied for your role." });
    }
    next();
  } catch (e) {
    res.status(500).json({ success: false, message: e.message });
  }
};

module.exports = requireRole;