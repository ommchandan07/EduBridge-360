// ============================================================
//  backend/middleware/verifyToken.js
//  Express middleware that checks every protected API request.
//
//  How it works:
//    1. Frontend sends the Firebase ID token in the Authorization header:
//       Authorization: Bearer <id_token>
//    2. This middleware verifies the token with Firebase Admin SDK.
//    3. If valid, it attaches the decoded user info to req.user.
//    4. If invalid or missing, it blocks the request with a 401 error.
// ============================================================

const { auth } = require("../config/firebase-admin");

const verifyToken = async (req, res, next) => {
  // Check that the Authorization header exists
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "No token provided. Please log in first.",
    });
  }

  // Extract the token part after "Bearer "
  const idToken = authHeader.split("Bearer ")[1];

  try {
    // Verify the token with Firebase — this checks signature, expiry, etc.
    const decodedToken = await auth.verifyIdToken(idToken);

    // Attach decoded user info to the request so controllers can use it
    req.user = decodedToken; // has: uid, email, and any custom claims

    next(); // Token is valid — proceed to the route handler
  } catch (error) {
    console.error("Token verification failed:", error.message);
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token. Please log in again.",
    });
  }
};

module.exports = verifyToken;
