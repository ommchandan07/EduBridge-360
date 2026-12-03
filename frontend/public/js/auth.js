// ============================================================
//  frontend/public/js/auth.js
//  Handles: Login, Register, and Logout logic.
//  Used by: login.html and register.html
// ============================================================

// ── Register ───────────────────────────────────────────────
const registerForm = document.getElementById("register-form");
if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const name     = document.getElementById("name").value.trim();
    const email    = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const role     = document.getElementById("role").value;
    const btn      = document.getElementById("register-btn");
    const errorDiv = document.getElementById("auth-error");

    // Basic validation
    if (!name || !email || !password || !role) {
      errorDiv.textContent = "Please fill in all fields.";
      errorDiv.style.display = "flex";
      return;
    }

    btn.disabled = true;
    btn.textContent = "Creating account...";
    errorDiv.style.display = "none";
    let createdUser = null;
    try {
      // Step 1: Create user in Firebase Auth
      const userCredential = await firebaseAuth.createUserWithEmailAndPassword(email, password);
      createdUser = userCredential.user;
      // Step 2: Send the token + name + role to our backend to save in Firestore
      const idToken = await userCredential.user.getIdToken(true);

      const response = await fetch("https://edubridge-360.onrender.com/api/auth/register", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`,
        },
        body: JSON.stringify({ name, role }),
      });

      const result = await response.json();
        if (!response.ok || !result.success) {
         throw new Error(result.message || "Registration failed");
  }
      showToast("Account created successfully! Redirecting...", "success");

      // Step 3: Redirect based on role
      setTimeout(() => redirectByRole(role), 1500);

    } catch (error) {
      if (createdUser) { try { await createdUser.delete(); } catch (_) {} }
      btn.disabled = false;
      btn.textContent = "Create Account";

      // Make Firebase error messages user-friendly
      let msg = error.message;
      if (msg.includes("email-already-in-use")) msg = "This email is already registered.";
      if (msg.includes("weak-password")) msg = "Password must be at least 6 characters.";
      if (msg.includes("invalid-email")) msg = "Please enter a valid email address.";

      errorDiv.textContent = msg;
      errorDiv.style.display = "flex";
    }
  });
}

// ── Login ──────────────────────────────────────────────────
const loginForm = document.getElementById("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email    = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const btn      = document.getElementById("login-btn");
    const errorDiv = document.getElementById("auth-error");

    btn.disabled = true;
    btn.textContent = "Signing in...";
    let createdUser = null;
    errorDiv.style.display = "none";

    try {
      // Step 1: Sign in with Firebase Auth
      const userCredential = await firebaseAuth.signInWithEmailAndPassword(email, password);
      createdUser = userCredential.user; 

      // Step 2: Get token and fetch user role from our backend
      const idToken = await userCredential.user.getIdToken();

      const response = await fetch("https://edubridge-360.onrender.com/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${idToken}`,
        },
      });

      const responseText = await response.text();

let result;

try {
  result = JSON.parse(responseText);
} catch {
  throw new Error(
    `Backend returned an invalid response: ${response.status}`
  );
}

console.log("Registration API status:", response.status);
console.log("Registration API response:", result);

if (!response.ok || !result.success) {
  throw new Error(
    result.message || `Registration failed: ${response.status}`
  );
}

      // Save user info to sessionStorage so dashboards can use it
      sessionStorage.setItem("userRole", result.data.role);
      sessionStorage.setItem("userName", result.data.name);
      sessionStorage.setItem("userEmail", result.data.email);
      sessionStorage.setItem("userId", result.data.uid);

      showToast(`Welcome back, ${result.data.name}!`, "success");
      setTimeout(() => redirectByRole(result.data.role), 1200);

    } catch (error) {
      btn.disabled = false;
      btn.textContent = "Sign In";

      let msg = error.message;
      if (msg.includes("user-not-found") || msg.includes("wrong-password")) {
        msg = "Incorrect email or password. Please try again.";
      }
      if (msg.includes("too-many-requests")) {
        msg = "Too many failed attempts. Please try again later.";
      }

      errorDiv.textContent = msg;
      errorDiv.style.display = "flex";
    }
  });
}

// ── Logout ─────────────────────────────────────────────────
async function logout() {
  await firebaseAuth.signOut();
  sessionStorage.clear();
  window.location.href = "login.html";
}

// ── Role-based Redirect ─────────────────────────────────────
function redirectByRole(role) {
  const routes = {
    student: "student-dashboard.html",
    sponsor: "sponsor-dashboard.html",
    admin:   "admin-dashboard.html",
  };
  window.location.href = routes[role] || "login.html";
}

// ── Auth Guard ─────────────────────────────────────────────
// Add this to dashboard pages to block unauthenticated access
function requireAuth(expectedRole = null) {
  firebaseAuth.onAuthStateChanged((user) => {
    if (!user) {
      window.location.href = "login.html";
      return;
    }

    const storedRole = sessionStorage.getItem("userRole");

    if (expectedRole && storedRole !== expectedRole) {
      // User is logged in but wrong role — redirect to their own dashboard
      redirectByRole(storedRole);
    }
  });
}
