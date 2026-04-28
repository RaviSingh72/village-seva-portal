let allUsers = [];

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

  loadUsers();
});

async function loadUsers() {
  try {
    allUsers = await apiCall("/admin/users");
    renderUsersTable(allUsers);
  } catch (err) {
    document.getElementById("usersTableBody").innerHTML =
      `<tr><td colspan="8" style="text-align:center;color:#dc2626;padding:24px;">${err.message}</td></tr>`;
  }
}

function filterUsers(query) {
  const q = query.toLowerCase().trim();
  if (!q) { renderUsersTable(allUsers); return; }
  const filtered = allUsers.filter(u =>
    (u.name   || "").toLowerCase().includes(q) ||
    (u.email  || "").toLowerCase().includes(q) ||
    (u.mobile || "").includes(q)
  );
  renderUsersTable(filtered);
}

function renderUsersTable(list) {
  const tbody = document.getElementById("usersTableBody");
  const countEl = document.getElementById("citizenCount");
  if (countEl) countEl.textContent = `Showing ${list.length} citizen${list.length !== 1 ? "s" : ""}`;

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:32px;color:var(--text-muted);">No citizens found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(u => {
    const initials  = (u.name || u.email || "?")[0].toUpperCase();
    const isActive  = u.isActive !== false;
    const aadhaar   = u.aadhaar && u.aadhaar.length === 12
      ? `****-****-${u.aadhaar.slice(8)}`
      : u.aadhaar ? "****" : "—";

    const statusBadgeHtml = isActive
      ? `<span class="badge badge-resolved">Active</span>`
      : `<span class="badge badge-open">Inactive</span>`;

    const actionBtn = isActive
      ? `<button class="toggle-link deactivate" onclick="toggleUser('${u.id}', true)">Deactivate</button>`
      : `<button class="toggle-link activate"   onclick="toggleUser('${u.id}', false)">Activate</button>`;

    return `
      <tr id="user-row-${u.id}">
        <td>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="citizen-avatar">${initials}</div>
            <span style="font-weight:500;">${u.name || "—"}</span>
          </div>
        </td>
        <td style="color:var(--text-secondary);">${u.email || "—"}</td>
        <td>${u.mobile || "—"}</td>
        <td style="font-family:monospace;font-size:12px;">${aadhaar}</td>
        <td>${u.ward || "—"}</td>
        <td style="color:var(--text-secondary);white-space:nowrap;">${formatDate(u.createdAt)}</td>
        <td>${statusBadgeHtml}</td>
        <td>${actionBtn}</td>
      </tr>`;
  }).join("");
}

async function toggleUser(id, currentActive) {
  const newStatus = !currentActive;
  const action    = newStatus ? "activate" : "deactivate";
  if (!confirm(`Are you sure you want to ${action} this citizen?`)) return;

  try {
    await apiCall(`/admin/users/${id}`, "PATCH", { isActive: newStatus });

    // Update in-memory array
    const idx = allUsers.findIndex(u => u.id === id);
    if (idx !== -1) allUsers[idx].isActive = newStatus;

    // Update just this row
    const row = document.getElementById(`user-row-${id}`);
    if (row) {
      const statusCell = row.cells[6];
      const actionCell = row.cells[7];
      statusCell.innerHTML = newStatus
        ? `<span class="badge badge-resolved">Active</span>`
        : `<span class="badge badge-open">Inactive</span>`;
      actionCell.innerHTML = newStatus
        ? `<button class="toggle-link deactivate" onclick="toggleUser('${id}', true)">Deactivate</button>`
        : `<button class="toggle-link activate"   onclick="toggleUser('${id}', false)">Activate</button>`;
    }

    showToast(`Citizen ${newStatus ? "activated" : "deactivated"} successfully.`);
  } catch (err) {
    showToast(err.message, "error");
  }
}
