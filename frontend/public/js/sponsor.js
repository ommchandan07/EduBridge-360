// ============================================================
//  frontend/public/js/sponsor.js
//  Logic for sponsor-dashboard.html
// ============================================================

requireAuth("sponsor");

let allStudents = []; // Cache fetched students for filtering

// ── On Load ──────────────────────────────────────────────────
firebaseAuth.onAuthStateChanged(async (user) => {
  if (!user) return;

  const name = sessionStorage.getItem("userName") || "Sponsor";
  document.getElementById("nav-name").textContent = name;

  await loadSponsorProfile();
  await loadStudents();
});

// ── Load Sponsor Profile ──────────────────────────────────────
async function loadSponsorProfile() {
  try {
    const data = await apiCall("GET", "/api/sponsors/me");
    const sponsor = data.data;

    document.getElementById("stat-sponsored").textContent = sponsor.sponsoredStudents.length;
    document.getElementById("stat-budget").textContent = `₹${sponsor.budget.toLocaleString("en-IN")}`;

    // Pre-fill the profile form
    document.getElementById("companyName").value = sponsor.companyName || "";
    document.getElementById("budget").value = sponsor.budget || "";
    document.getElementById("minCGPA").value = sponsor.preferences?.minCGPA || "";
    document.getElementById("preferredCourse").value = sponsor.preferences?.preferredCourse || "";
    document.getElementById("description").value = sponsor.description || "";
  } catch {
    // Profile not set up yet — that's okay
    document.getElementById("stat-budget").textContent = "Not set";
  }
}

// ── Load All Approved Students ────────────────────────────────
async function loadStudents() {
  const grid = document.getElementById("students-grid");
  grid.innerHTML = `<div class="spinner"></div>`;

  try {
    const data = await apiCall("GET", "/api/students");
    allStudents = data.data;

    document.getElementById("stat-available").textContent = allStudents.length;
    renderStudentCards(allStudents);
  } catch (error) {
    grid.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
  }
}

// ── Render Student Cards Grid ─────────────────────────────────
function renderStudentCards(students) {
  const grid = document.getElementById("students-grid");

  if (!students || students.length === 0) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🎓</div>
        <h3>No students found</h3>
        <p>Try adjusting your filters or check back later.</p>
      </div>`;
    return;
  }

  grid.innerHTML = students
    .map((s) => `
      <div class="card">
        <div style="display:flex; align-items:center; gap:1rem; margin-bottom:1rem">
          <div style="width:50px;height:50px;border-radius:50%;background:#e8f0fe;color:#1a73e8;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:1.2rem;flex-shrink:0">
            ${s.name ? s.name[0].toUpperCase() : "?"}
          </div>
          <div>
            <h4 style="margin-bottom:0.1rem">${s.name || "Unknown"}</h4>
            <p style="font-size:0.82rem">${s.course}</p>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;margin-bottom:1rem;font-size:0.88rem">
          <div><strong>University</strong><br>${s.university}</div>
          <div><strong>CGPA</strong><br><span style="font-size:1.3rem;font-weight:800;color:#1a73e8">${s.cgpa}</span></div>
        </div>
        <p style="font-size:0.85rem;margin-bottom:1rem;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">
          ${s.financialNeed}
        </p>
        ${s.sponsorId
          ? `<span class="badge badge-active">Already Sponsored</span>`
          : `<button class="btn btn-green btn-block btn-sm" onclick="openSponsorModal('${s.id}', '${s.name}')">
               💚 Sponsor This Student
             </button>`
        }
      </div>`)
    .join("");
}

// ── Filter Students ───────────────────────────────────────────
function filterStudents() {
  const minCGPA  = parseFloat(document.getElementById("filter-cgpa").value) || 0;
  const course   = document.getElementById("filter-course").value.toLowerCase().trim();

  const filtered = allStudents.filter((s) => {
    const cgpaOk   = s.cgpa >= minCGPA;
    const courseOk = course === "" || s.course.toLowerCase().includes(course);
    return cgpaOk && courseOk;
  });

  renderStudentCards(filtered);
}

// ── Sponsor a Student (simple prompt → real modal in Phase 3) ─
async function openSponsorModal(studentId, studentName) {
  const amount = prompt(`Enter sponsorship amount (₹) for ${studentName}:`);
  if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) return;

  if (!confirm(`Confirm sponsoring ${studentName} with ₹${parseFloat(amount).toLocaleString("en-IN")}?`)) return;

  try {
    await apiCall("POST", "/api/sponsors/sponsor-student", {
      studentDocId: studentId,
      amount: parseFloat(amount),
    });
    showToast(`Successfully sponsored ${studentName}! 🎉`, "success");
    await loadStudents();
    await loadSponsorProfile();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// ── Handle Profile Form ───────────────────────────────────────
document.getElementById("sponsor-profile-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const errDiv = document.getElementById("profile-error");
  const sucDiv = document.getElementById("profile-success");
  errDiv.style.display = "none";
  sucDiv.style.display = "none";

  try {
    await apiCall("POST", "/api/sponsors/register", {
      companyName:     document.getElementById("companyName").value.trim(),
      budget:          document.getElementById("budget").value,
      minCGPA:         document.getElementById("minCGPA").value,
      preferredCourse: document.getElementById("preferredCourse").value.trim(),
      description:     document.getElementById("description").value.trim(),
    });

    sucDiv.textContent = "✅ Profile saved successfully!";
    sucDiv.style.display = "flex";
    await loadSponsorProfile();
  } catch (error) {
    errDiv.textContent = "⚠️ " + error.message;
    errDiv.style.display = "flex";
  }
});

// ── Sidebar Navigation ────────────────────────────────────────
function showSection(name) {
  document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
  document.querySelectorAll(".sidebar-menu a").forEach((a) => a.classList.remove("active"));
  document.getElementById(`section-${name}`).classList.add("active");

  const links = document.querySelectorAll(".sidebar-menu a");
  links.forEach((link) => {
    if (link.getAttribute("onclick") && link.getAttribute("onclick").includes(name)) {
      link.classList.add("active");
    }
  });
}
