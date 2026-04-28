let allComplaints = [];
let activeFilter  = "";
let currentComplaintId = null;

document.addEventListener("DOMContentLoaded", () => {
  adminOnlyPage();

  const user = getCurrentUser();
  if (!user) return;

  const initials = (user.name || user.email || "A")[0].toUpperCase();
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("headerAvatar",  initials);
  set("sidebarAvatar", initials);
  set("sidebarName",   user.name || user.email);
  set("sidebarEmail",  user.email || "");

  loadComplaints();
});

async function loadComplaints(filter = "") {
  activeFilter = filter;
  try {
    allComplaints = await apiCall("/complaints");
    updateTabCounts(allComplaints);
    renderComplaintsTable(filter ? allComplaints.filter(c => c.status === filter) : allComplaints);
  } catch (err) {
    document.getElementById("complaintsTableBody").innerHTML =
      `<tr><td colspan="8" style="text-align:center;color:#dc2626;padding:24px;">${err.message}</td></tr>`;
  }
}

function updateTabCounts(list) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("cnt-all",      list.length);
  set("cnt-open",     list.filter(c => c.status === "Open").length);
  set("cnt-progress", list.filter(c => c.status === "In Progress").length);
  set("cnt-resolved", list.filter(c => c.status === "Resolved").length);
  set("cnt-rejected", list.filter(c => c.status === "Rejected").length);
}

function renderComplaintsTable(list) {
  const tbody = document.getElementById("complaintsTableBody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);">No complaints found.</td></tr>`;
    return;
  }

  const priorityBadge = p => {
    const map = { Urgent: "badge-pending", Emergency: "badge-open", Normal: "badge-cancelled" };
    return `<span class="badge ${map[p] || "badge-cancelled"}" style="font-size:10px;">${p || "Normal"}</span>`;
  };

  tbody.innerHTML = list.map(c => `
    <tr>
      <td><span style="font-family:monospace;font-size:11px;">${c.complaintId || "—"}</span></td>
      <td>
        <div style="font-weight:500;font-size:13px;">${c.userName || "—"}</div>
        <div style="font-size:11px;color:var(--text-muted);">${c.mobile || ""}</div>
      </td>
      <td>${c.type || "—"}</td>
      <td style="color:var(--text-secondary);max-width:120px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${c.location || "—"}</td>
      <td>${priorityBadge(c.priority)}</td>
      <td>${statusBadge(c.status)}</td>
      <td style="color:var(--text-secondary);white-space:nowrap;">${formatDate(c.createdAt)}</td>
      <td><button class="review-link" onclick='openModal(${JSON.stringify(c)})'>Review</button></td>
    </tr>`).join("");
}

function setFilter(el, filter) {
  document.querySelectorAll(".filter-tab").forEach(t => t.classList.remove("active"));
  el.classList.add("active");
  loadComplaints(filter);
}

// ── Modal ────────────────────────────────────────────────
function openModal(c) {
  currentComplaintId = c.id;

  document.getElementById("modalInfoBox").innerHTML = `
    <div class="info-box-row"><span class="info-key">ID</span><span class="info-val" style="font-family:monospace;">${c.complaintId || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Citizen</span><span class="info-val">${c.userName || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Type</span><span class="info-val">${c.type || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Location</span><span class="info-val">${c.location || "—"}</span></div>
    <div class="info-box-row" style="flex-direction:column;gap:4px;">
      <span class="info-key">Description</span>
      <span style="color:var(--text-primary);line-height:1.5;">${c.description || "—"}</span>
    </div>`;

  document.getElementById("modalStatus").value = c.status || "Open";
  document.getElementById("modalNote").value   = c.adminNote || "";
  document.getElementById("modalOverlay").classList.add("open");
}

function closeModal() {
  document.getElementById("modalOverlay").classList.remove("open");
  currentComplaintId = null;
}

function handleOverlayClick(e) {
  if (e.target === document.getElementById("modalOverlay")) closeModal();
}

async function updateComplaint() {
  if (!currentComplaintId) return;

  const status    = document.getElementById("modalStatus").value;
  const adminNote = document.getElementById("modalNote").value.trim();

  try {
    await apiCall(`/complaints/${currentComplaintId}`, "PATCH", { status, adminNote: adminNote || null });
    showToast("Complaint updated successfully!");
    closeModal();
    loadComplaints(activeFilter);
  } catch (err) {
    showToast(err.message, "error");
  }
}
