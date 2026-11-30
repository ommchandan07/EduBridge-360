// ============================================================
//  frontend/public/js/admin.js
//  Logic for admin-dashboard.html
// ============================================================

requireAuth("admin");

let adminChart = null;

// ── On Load ──────────────────────────────────────────────────
firebaseAuth.onAuthStateChanged(async (user) => {
  if (!user) return;

  const name = sessionStorage.getItem("userName") || "Admin";
  document.getElementById("nav-name").textContent = name;

  await loadDashboardStats();
  await loadApplications();
  await loadUsers();
});

// ── Load Dashboard Stats ──────────────────────────────────────
async function loadDashboardStats() {
  try {
    const data = await apiCall("GET", "/api/admin/dashboard");
    const s = data.data;

    document.getElementById("stat-users").textContent        = s.totalUsers;
    document.getElementById("stat-students").textContent     = s.totalStudents;
    document.getElementById("stat-sponsors").textContent     = s.totalSponsors;
    document.getElementById("stat-sponsorships").textContent = s.totalSponsorships;
    document.getElementById("stat-pending").textContent      = s.pendingApplications;
    document.getElementById("stat-active").textContent       = s.activeSponsorships;

    // Draw overview chart
    renderAdminChart(s);
  } catch (error) {
    showToast("Could not load stats: " + error.message, "error");
  }
}

// ── Admin Overview Chart ──────────────────────────────────────
function renderAdminChart(stats) {
  const ctx = document.getElementById("admin-chart");
  if (!ctx) return;
  if (adminChart) adminChart.destroy();

  adminChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels: ["Total Users", "Students", "Sponsors", "Sponsorships", "Pending", "Active"],
      datasets: [{
        label: "Count",
        data: [
          stats.totalUsers,
          stats.totalStudents,
          stats.totalSponsors,
          stats.totalSponsorships,
          stats.pendingApplications,
          stats.activeSponsorships,
        ],
        backgroundColor: [
          "rgba(26,115,232,0.7)",
          "rgba(26,115,232,0.7)",
          "rgba(52,168,83,0.7)",
          "rgba(52,168,83,0.7)",
          "rgba(251,188,4,0.8)",
          "rgba(52,168,83,0.8)",
        ],
        borderRadius: 6,
      }],
    },
    options: {
      responsive: true,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
    },
  });
}

// ── Load Applications ─────────────────────────────────────────
async function loadApplications() {
  const tbody = document.getElementById("applications-tbody");

  try {
    const data = await apiCall("GET", "/api/admin/applications");
    const apps = data.data;
    window.applicationsCache = apps;

    if (apps.length === 0) {
      tbody.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:2rem;color:#5f6368">No applications yet.</td></tr>`;
      return;
    }

    const statusBadge = {
      pending:  "badge-pending",
      approved: "badge-approved",
      rejected: "badge-rejected",
    };

    tbody.innerHTML = apps
      .map((a) => `
        <tr>
          <td><strong>${a.name || "—"}</strong></td>
          <td>${a.university}</td>
          <td>${a.course}</td>
          <td><strong style="color:#1a73e8">${a.cgpa}</strong></td>
          <td><span class="badge ${statusBadge[a.applicationStatus]}">${a.applicationStatus}</span></td>
          <td style="font-size:0.82rem">${formatDate(a.appliedAt)}</td>
          <td>
            ${a.applicationStatus === "pending" ? `
              <button class="btn btn-green btn-sm" onclick="updateApplication('${a.id}', 'approved')">✓ Approve</button>
              <button class="btn btn-red btn-sm" style="margin-top:0.3rem" onclick="updateApplication('${a.id}', 'rejected')">✗ Reject</button>
            ` : `<span style="color:#5f6368;font-size:0.85rem">Reviewed</span>`}
            <button class="btn btn-sm" style="margin-top:0.3rem" onclick="viewReports('${a.id}')">📈 Reports (${(a.academicReports || []).length})</button>
          </td>
        </tr>`)
      .join("");
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="alert alert-error">${error.message}</div></td></tr>`;
  }
}
// ── Approve / Reject Application ──────────────────────────────
async function updateApplication(id, status) {
  const note = status === "rejected"
    ? prompt("Optional: Add a note for the student (reason for rejection):") || ""
    : "";

  if (!confirm(`${status === "approved" ? "Approve" : "Reject"} this application?`)) return;

  try {
    await apiCall("PUT", `/api/admin/applications/${id}`, { status, adminNote: note });
    showToast(`Application ${status} successfully!`, status === "approved" ? "success" : "info");
    await loadApplications();
    await loadDashboardStats();
  } catch (error) {
    showToast(error.message, "error");
  }
}

// ── Load All Users ────────────────────────────────────────────
async function loadUsers() {
  const tbody = document.getElementById("users-tbody");

  try {
    const data = await apiCall("GET", "/api/admin/users");
    const users = data.data;

    const roleBadge = {
      student: "badge-active",
      sponsor: "badge-approved",
      admin:   "badge-rejected",
    };
    const roleEmoji = { student: "🎓", sponsor: "💼", admin: "⚙️" };

    tbody.innerHTML = users
      .map((u) => `
        <tr>
          <td><strong>${u.name}</strong></td>
          <td>${u.email}</td>
          <td><span class="badge ${roleBadge[u.role]}">${roleEmoji[u.role]} ${u.role}</span></td>
          <td style="font-size:0.82rem">${formatDate(u.createdAt)}</td>
        </tr>`)
      .join("");
  } catch (error) {
    tbody.innerHTML = `<tr><td colspan="4"><div class="alert alert-error">${error.message}</div></td></tr>`;
  }
}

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

// ── Helpers ───────────────────────────────────────────────────
function formatDate(isoString) {
  if (!isoString) return "—";
  return new Date(isoString).toLocaleDateString("en-IN", {
    year: "numeric", month: "short", day: "numeric",
  });
}
function viewReports(id) {
  const a = (window.applicationsCache || []).find((x) => x.id === id);
  const reports = (a && a.academicReports) || [];
  const rows = reports.length
    ? reports.map((r) => `<tr><td>${r.term}</td><td><strong>${r.cgpa}</strong></td><td>${r.remarks || "—"}</td><td>${formatDate(r.submittedAt)}</td></tr>`).join("")
    : `<tr><td colspan="4" style="text-align:center">No reports submitted yet.</td></tr>`;
  const overlay = document.createElement("div");
  overlay.style.cssText = "position:fixed;inset:0;background:rgba(0,0,0,.5);display:flex;align-items:center;justify-content:center;z-index:9999";
  overlay.onclick = (e) => { if (e.target === overlay) overlay.remove(); };
  overlay.innerHTML = `<div style="background:#fff;color:#202124;padding:1.5rem;border-radius:12px;max-width:600px;width:92%;max-height:80vh;overflow:auto">
    <h3 style="margin-bottom:1rem">${a ? a.name : "Student"} — Academic Reports</h3>
    <table style="width:100%"><thead><tr><th>Term</th><th>CGPA</th><th>Remarks</th><th>Date</th></tr></thead><tbody>${rows}</tbody></table>
    <button class="btn btn-primary btn-sm" style="margin-top:1rem">Close</button></div>`;
  overlay.querySelector("button").onclick = () => overlay.remove();
  document.body.appendChild(overlay);
}
