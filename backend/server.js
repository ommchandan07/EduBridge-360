// ============================================================
//  backend/server.js
//  Main entry point for the EduBridge 360 Express server.
//
//  To run:  node server.js  (or: npm run dev)
//  Port:    5000 (or whatever is set in .env)
// ============================================================

const express = require("express");
const cors = require("cors");
require("dotenv").config();

// Import route files
const authRoutes = require("./routes/auth.routes");
const studentRoutes = require("./routes/student.routes");
const sponsorRoutes = require("./routes/sponsor.routes");
const adminRoutes = require("./routes/admin.routes");
console.log("ROUTE DIAGNOSTICS:");
console.log("authRoutes:", typeof authRoutes);
console.log("studentRoutes:", typeof studentRoutes);
console.log("sponsorRoutes:", typeof sponsorRoutes);
console.log("adminRoutes:", typeof adminRoutes);

const app = express();

// ── Middleware ──────────────────────────────────────────────
// Allow requests from your frontend (VS Code Live Server default)
const allowedOrigins = [
  "http://127.0.0.1:5500", "https://edubridge-360-web.onrender.com",
  "http://127.0.0.1:5501", "https://edubridge-360-web.onrender.com",
];
app.use(
  cors({
    origin: (origin, cb) =>
      !origin || allowedOrigins.includes(origin)
        ? cb(null, true)
        : cb(new Error("Not allowed by CORS")),
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

// Parse incoming JSON request bodies
app.use(express.json());

// ── Health Check Route ─────────────────────────────────────
// Visit http://localhost:5000/ to confirm the server is running
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "EduBridge 360 API is running! 🎓",
    version: "1.0.0",
  });
});

// ── API Routes ─────────────────────────────────────────────
app.use("/api/auth", authRoutes);         // /api/auth/register, /api/auth/login
app.use("/api/students", studentRoutes);   // /api/students/...
app.use("/api/sponsors", sponsorRoutes);   // /api/sponsors/...
app.use("/api/admin", adminRoutes);        // /api/admin/...

// ── 404 Handler ────────────────────────────────────────────
// Catches any route that doesn't match above
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.url}`,
  });
});

// ── Global Error Handler ───────────────────────────────────
app.use((err, req, res, next) => {
  console.error("Unhandled error:", err.stack);
  res.status(500).json({
    success: false,
    message: "An internal server error occurred.",
  });
});

// ── Start Server ───────────────────────────────────────────
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`\n🚀 EduBridge 360 server running on http://localhost:${PORT}`);
  console.log(`📡 Accepting requests from: ${process.env.FRONTEND_URL || "http://127.0.0.1:5500"}\n`);
});
