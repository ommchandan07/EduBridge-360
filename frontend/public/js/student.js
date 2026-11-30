// ============================================================
//  frontend/public/js/student.js
//  Logic for student-dashboard.html
// ============================================================

// ── Auth Guard: only students can access this page ──────────
requireAuth("student");

// ── State ───────────────────────────────────────────────────
let studentDocId = null; // Firestore document ID of this student
let cgpaChart = null;    // Chart.js instance

// ── On Page Load ────────────────────────────────────────────
firebaseAuth.onAuthStateChanged(async (user) => {
  if (!user) return; // requireAuth() handles redirect

  // Fill in name from sessionStorage (fast, no API call needed)
  const name = sessionStorage.getItem("userName") || "Student";
  document.getElementById("student-name").textContent = name;
  document.getElementById("nav-name").textContent = name;
  document.getElementById("profile-name").textContent = name;
  document.getElementById("profile-initial").textContent = name[0].toUpperCase();
  document.getElementById("profile-email").textContent = user.email;

  // Load student profile from backend
  await loadStudentProfile();
  await loadNotifications();
});

// ── Load Student Profile ─────────────────────────────────────
async function loadStudentProfile() {
  try {
    const data = await apiCall("GET", "/api/students/me");
    const student = data.data;
    studentDocId = student.id;

    // Update overview stats
    document.getElementById("stat-cgpa").textContent = student.cgpa || "—";
    document.getElementById("stat-status").textContent = capitalize(student.applicationStatus);
    document.getElementById("stat-reports").textContent = student.academicReports.length;
    document.getElementById("stat-sponsor").textContent = student.sponsorId ? "Assigned" : "None";

    document.getElementById("profile-course").textContent =
      `${student.course} · ${student.university}`;

    // Fill in application section
    renderApplicationCard(student);

    // Fill in progress section
    renderProgressTimeline(student.academicReports);
    renderCgpaChart(student.academicReports);

    // Hide apply form if already applied
    if (student.applicationStatus !== "pending" || student.userId) {
      document.querySelector('[onclick="showSection(\'apply\')"]').style.opacity = "0.5";
    }
  } catch (error) {
    // Student hasn't applied yet — that's fine
    document.getElementById("stat-status").textContent = "Not Applied";
    renderApplicationCard(null);
    renderProgressTimeline([]);
  }
}

// ── Render Application Card ──────────────────────────────────
function renderApplicationCard(student) {
  const container = document.getElementById("application-content");

  if (!student) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📋</div>
        <h3>No Application Yet</h3>
        <p>You haven't applied for sponsorship. Click below to get started.</p>
        <button class="btn btn-primary mt-2" onclick="showSection('apply')">Apply Now</button>
      </div>`;
    return;
  }

  const statusColors = { pending: "badge-pending", approved: "badge-approved", rejected: "badge-rejected" };

  container.innerHTML = `
    <div class="card">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1.5rem">
        <h3>Sponsorship Application</h3>
        <span class="badge ${statusColors[student.applicationStatus]}">
          ${capitalize(student.applicationStatus)}
        </span>
      </div>
      <div style="display:grid; grid-template-columns:1fr 1fr; gap:1rem">
        <div><strong>University</strong><p>${student.university}</p></div>
        <div><strong>Course</strong><p>${student.course}</p></div>
        <div><strong>CGPA</strong><p>${student.cgpa}</p></div>
        <div><strong>Applied</strong><p>${formatDate(student.appliedAt)}</p></div>
      </div>
      <div style="margin-top:1rem">
        <strong>Financial Need Statement</strong>
        <p style="margin-top:0.3rem">${student.financialNeed}</p>
      </div>
      ${student.adminNote ? `<div class="alert alert-info mt-2">Admin Note: ${student.adminNote}</div>` : ""}
    </div>`;
}

// ── Render Progress Timeline ──────────────────────────────────
function renderProgressTimeline(reports) {
  const container = document.getElementById("progress-timeline");

  if (!reports || reports.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📈</div>
        <h3>No reports yet</h3>
        <p>Add your first semester result above.</p>
      </div>`;
    return;
  }

  container.innerHTML = reports
    .map((r) => `
      <div class="timeline-item">
        <div class="card">
          <div style="display:flex; justify-content:space-between; align-items:center">
            <div>
              <div class="term">${r.term}</div>
              <div style="color:#5f6368; font-size:0.85rem">${formatDate(r.submittedAt)}</div>
              ${r.remarks ? `<p style="margin-top:0.3rem; font-size:0.9rem">${r.remarks}</p>` : ""}
            </div>
            <div class="cgpa">${r.cgpa}</div>
          </div>
        </div>
      </div>`)
    .join("");
}

// ── Render CGPA Chart ─────────────────────────────────────────
function renderCgpaChart(reports) {
  const ctx = document.getElementById("cgpa-chart");
  if (!ctx) return;

  if (cgpaChart) cgpaChart.destroy();

  if (!reports || reports.length === 0) {
    ctx.parentElement.innerHTML += `<p style="text-align:center;color:#5f6368">No data to display yet.</p>`;
    return;
  }

  cgpaChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: reports.map((r) => r.term),
      datasets: [{
        label: "CGPA",
        data: reports.map((r) => r.cgpa),
        borderColor: "#1a73e8",
        backgroundColor: "rgba(26,115,232,0.1)",
        tension: 0.4,
        fill: true,
        pointBackgroundColor: "#1a73e8",
        pointRadius: 5,
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: {
        y: { min: 0, max: 10, ticks: { stepSize: 1 } },
      },
    },
  });
}

// ── Handle Apply Form ─────────────────────────────────────────
document.getElementById("apply-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = document.getElementById("apply-btn");
  const errDiv = document.getElementById("apply-error");
  const sucDiv = document.getElementById("apply-success");

  btn.disabled = true;
  btn.textContent = "Submitting...";
  errDiv.style.display = "none";
  sucDiv.style.display = "none";

  try {
    await apiCall("POST", "/api/students/apply", {
      university: document.getElementById("university").value.trim(),
      course: document.getElementById("course").value.trim(),
      cgpa: document.getElementById("cgpa").value,
      financialNeed: document.getElementById("financialNeed").value.trim(),
    });

    sucDiv.textContent = "✅ Application submitted! Awaiting admin review.";
    sucDiv.style.display = "flex";
    document.getElementById("apply-form").reset();
    await loadStudentProfile();
  } catch (error) {
    errDiv.textContent = "⚠️ " + error.message;
    errDiv.style.display = "flex";
  } finally {
    btn.disabled = false;
    btn.textContent = "Submit Application";
  }
});

// ── Handle Progress Form ──────────────────────────────────────
document.getElementById("progress-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!studentDocId) {
    showToast("Please submit your application first.", "error");
    return;
  }

  try {
    await apiCall("PUT", `/api/students/${studentDocId}/progress`, {
      term: document.getElementById("term").value.trim(),
      cgpa: document.getElementById("prog-cgpa").value,
      remarks: document.getElementById("remarks").value.trim(),
    });

    showToast("Progress report added!", "success");
    document.getElementById("progress-form").reset();
    await loadStudentProfile();
  } catch (error) {
    showToast(error.message, "error");
  }
});

// ── Load Notifications ────────────────────────────────────────
async function loadNotifications() {
  const box = document.getElementById("notifications-list");
  try {
    const data = await apiCall("GET", "/api/students/me/notifications");
    if (data.data.length === 0) {
      box.innerHTML = `<div class="empty-state"><div class="empty-icon">🔔</div><h3>You're all caught up!</h3></div>`;
      return;
    }
    box.innerHTML = data.data
      .map((n) => `<div class="card" style="margin-bottom:0.8rem"><p>${n.message}</p><small style="color:#5f6368">${formatDate(n.createdAt)}</small></div>`)
      .join("");
  } catch (error) {
    box.innerHTML = `<div class="alert alert-error">${error.message}</div>`;
  }
}

// ── Sidebar Navigation ────────────────────────────────────────
function showSection(name) {
  document.querySelectorAll(".section").forEach((s) => s.classList.remove("active"));
  document.querySelectorAll(".sidebar-menu a").forEach((a) => a.classList.remove("active"));
  document.getElementById(`section-${name}`).classList.add("active");

  // Highlight active sidebar link
  const links = document.querySelectorAll(".sidebar-menu a");
  links.forEach((link) => {
    if (link.getAttribute("onclick") && link.getAttribute("onclick").includes(name)) {
      link.classList.add("active");
    }
  });
}

// ── Helpers ───────────────────────────────────────────────────
function capitalize(str) {
  if (!str) return "—";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
  });
}
