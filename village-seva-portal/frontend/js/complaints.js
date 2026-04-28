document.addEventListener("DOMContentLoaded", () => {
  protectPage();

  const user = getCurrentUser();
  if (!user) return;

  // Populate sidebar/header
  const initials = (user.name || user.email || "U")[0].toUpperCase();
  document.getElementById("headerAvatar").textContent  = initials;
  document.getElementById("sidebarAvatar").textContent = initials;
  document.getElementById("headerName").textContent    = user.name || user.email;
  document.getElementById("sidebarName").textContent   = user.name || user.email;
  document.getElementById("sidebarEmail").textContent  = user.email || "";

  loadComplaints();
});

async function loadComplaints() {
  try {
    const complaints = await apiCall("/complaints");
    updateStats(complaints);
    renderList(complaints);
  } catch (err) {
    document.getElementById("complaintsList").innerHTML =
      `<div style="color:#dc2626;font-size:13px;padding:12px;">${err.message}</div>`;
  }
}

function updateStats(list) {
  document.getElementById("statTotal").textContent    = list.length;
  document.getElementById("statOpen").textContent     = list.filter(c => c.status === "Open").length;
  document.getElementById("statProgress").textContent = list.filter(c => c.status === "In Progress").length;
  document.getElementById("statResolved").textContent = list.filter(c => c.status === "Resolved").length;
}

function renderList(list) {
  const container = document.getElementById("complaintsList");
  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📋</div>
        <div class="empty-state-text">No complaints filed yet.</div>
        <button class="btn-primary btn-sm" onclick="toggleForm()" style="margin-top:14px;display:inline-flex;">File your first complaint</button>
      </div>`;
    return;
  }
  container.innerHTML = list.map(renderComplaint).join("");
}

function renderComplaint(c) {
  const date = c.createdAt
    ? new Date(c.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "";

  const priorityClass = {
    Urgent: "priority-urgent",
    Emergency: "priority-emergency",
    Normal: "priority-normal"
  }[c.priority] || "priority-normal";

  const adminNoteHtml = c.adminNote
    ? `<div class="admin-note">📝 Admin note: ${c.adminNote}</div>`
    : "";

  return `
    <div class="card" style="margin-bottom:12px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <span style="font-size:14px;font-weight:600;">${c.type || "General"}</span>
            <span class="badge ${priorityClass}" style="font-size:10px;">${c.priority || "Normal"}</span>
          </div>
          ${c.location ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:3px;">📍 ${c.location}</div>` : ""}
          <div class="complaint-desc">${c.description || ""}</div>
          ${adminNoteHtml}
        </div>
        <div style="text-align:right;flex-shrink:0;">
          ${renderBadge(c.status)}
          <div class="complaint-id" style="margin-top:6px;">${c.complaintId || ""}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">${date}</div>
        </div>
      </div>
    </div>`;
}

function renderBadge(status) {
  const map = {
    "Open":        "badge-open",
    "In Progress": "badge-progress",
    "Resolved":    "badge-resolved",
    "Cancelled":   "badge-cancelled"
  };
  return `<span class="badge ${map[status] || "badge-pending"}">${status || "Unknown"}</span>`;
}

function toggleForm() {
  const panel = document.getElementById("formPanel");
  const btn   = document.getElementById("toggleBtn");
  const isOpen = panel.classList.toggle("open");
  btn.textContent = isOpen ? "✕ Cancel" : "+ New Complaint";
  if (isOpen) panel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

async function submitComplaint(e) {
  e.preventDefault();
  const btn = document.getElementById("submitBtn");
  btn.disabled = true;
  btn.textContent = "Submitting...";

  const data = {
    type:        document.getElementById("cType").value,
    priority:    document.getElementById("cPriority").value,
    location:    document.getElementById("cLocation").value.trim(),
    description: document.getElementById("cDesc").value.trim(),
    photoUrl:    document.getElementById("cPhoto").value.trim() || null,
  };

  try {
    const result = await apiCall("/complaints", "POST", data);
    showToast(`Complaint ${result.complaintId} filed successfully!`);
    document.getElementById("complaintForm").reset();
    toggleForm();
    await loadComplaints();
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Submit Complaint";
  }
}
