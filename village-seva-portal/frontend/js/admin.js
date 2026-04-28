document.addEventListener("DOMContentLoaded", () => {
  adminOnlyPage();

  const user = getCurrentUser();
  if (!user) return;

  const initials = (user.name || user.email || "A")[0].toUpperCase();
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

  set("headerAvatar",  initials);
  set("sidebarAvatar", initials);
  set("sidebarName",   user.name || user.email);
  set("sidebarEmail",  user.email || "");
  set("officerGreeting", `Welcome back, ${user.name || "Officer"}`);

  loadDashboard();
});

// ── Dashboard ────────────────────────────────────────────
async function loadDashboard() {
  try {
    const data = await apiCall("/admin/dashboard");
    populateStats(data.stats);
    populateBars(data.complaintsByType, data.stats.totalComplaints);
    populateRecentComplaints(data.recentComplaints);
    populateRecentAppointments(data.recentAppointments);
  } catch (err) {
    showToast(err.message, "error");
  }
}

function populateStats(s) {
  const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val ?? "0"; };
  set("sTotalUsers",      s.totalUsers);
  set("sTotalComplaints", s.totalComplaints);
  set("sOpen",            s.openComplaints);
  set("sInProgress",      s.inProgressComplaints);
  set("sResolved",        s.resolvedComplaints);
  set("sAppointments",    s.totalAppointments);
}

function populateBars(byType, total) {
  const container = document.getElementById("complaintBars");
  if (!byType || !byType.length) {
    container.innerHTML = `<div class="empty-state" style="padding:24px 0;"><div class="empty-state-text">No complaint data yet.</div></div>`;
    return;
  }
  container.innerHTML = byType
    .sort((a, b) => b.count - a.count)
    .map(item => renderProgressBar(item.type, item.count, total))
    .join("");
}

function renderProgressBar(type, count, total) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return `
    <div class="progress-row">
      <div class="progress-label" title="${type}">${type}</div>
      <div class="progress-track">
        <div class="progress-fill" style="width:${pct}%;"></div>
      </div>
      <div class="progress-count">${count}</div>
    </div>`;
}

function populateRecentComplaints(list) {
  const tbody = document.getElementById("recentComplaintsBody");
  if (!tbody) return;
  if (!list || !list.length) {
    tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:24px;">No complaints yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = list.map(c => `
    <tr>
      <td><span style="font-family:monospace;font-size:11px;">${c.complaintId || "—"}</span></td>
      <td>${c.userName || "—"}</td>
      <td>${c.type || "—"}</td>
      <td style="color:var(--text-secondary);">${c.location || "—"}</td>
      <td>${statusBadge(c.status)}</td>
      <td style="color:var(--text-secondary);">${formatDate(c.createdAt)}</td>
    </tr>`).join("");
}

function populateRecentAppointments(list) {
  const container = document.getElementById("recentApts");
  if (!container) return;
  if (!list || !list.length) {
    container.innerHTML = `<div style="color:var(--text-muted);font-size:13px;padding:12px 0;">No appointments yet.</div>`;
    return;
  }
  container.innerHTML = list.map(a => `
    <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--border);gap:10px;">
      <div style="flex:1;min-width:0;">
        <div style="font-size:13px;font-weight:500;">${a.userName || "—"}</div>
        <div style="font-size:12px;color:var(--text-secondary);">${a.centre || "—"} · ${a.timeSlot || "—"}</div>
      </div>
      ${statusBadge(a.status)}
    </div>`).join("") + `<div style="border-bottom:none;"></div>`;
}

// ── Seed demo data ───────────────────────────────────────
async function seedData() {
  try {
    await apiCall("/schemes/seed", "POST");
    showToast("Demo schemes seeded successfully!");
    loadDashboard();
  } catch (err) {
    showToast(err.message, "error");
  }
}

// ── Helpers ──────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function statusBadge(status) {
  const map = {
    "Open":        "badge-open",
    "In Progress": "badge-progress",
    "Resolved":    "badge-resolved",
    "Cancelled":   "badge-cancelled",
    "Booked":      "badge-booked",
    "Completed":   "badge-completed",
  };
  return `<span class="badge ${map[status] || "badge-pending"}">${status || "—"}</span>`;
}

// Expose for other admin pages
window.formatDate  = formatDate;
window.statusBadge = statusBadge;
