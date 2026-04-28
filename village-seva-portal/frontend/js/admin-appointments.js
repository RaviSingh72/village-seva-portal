let allAppointments    = [];
let activeAptFilter    = "";
let currentAptId       = null;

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

  loadAppointments();
});

async function loadAppointments(filter = "") {
  activeAptFilter = filter;
  try {
    allAppointments = await apiCall("/appointments");
    updateAptStats(allAppointments);
    updateAptTabCounts(allAppointments);
    const filtered = filter ? allAppointments.filter(a => a.status === filter) : allAppointments;
    renderAppointmentsTable(filtered);
  } catch (err) {
    document.getElementById("aptsTableBody").innerHTML =
      `<tr><td colspan="9" style="text-align:center;color:#dc2626;padding:24px;">${err.message}</td></tr>`;
  }
}

function updateAptStats(list) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("aptTotal",     list.length);
  set("aptBooked",    list.filter(a => a.status === "Booked").length);
  set("aptCompleted", list.filter(a => a.status === "Completed").length);
  set("aptCancelled", list.filter(a => a.status === "Cancelled").length);
}

function updateAptTabCounts(list) {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("acnt-all",       list.length);
  set("acnt-booked",    list.filter(a => a.status === "Booked").length);
  set("acnt-completed", list.filter(a => a.status === "Completed").length);
  set("acnt-cancelled", list.filter(a => a.status === "Cancelled").length);
}

function renderAppointmentsTable(list) {
  const tbody = document.getElementById("aptsTableBody");
  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:32px;color:var(--text-muted);">No appointments found.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map(a => {
    const dateStr = a.date
      ? new Date(a.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      : "—";

    return `
      <tr>
        <td><span style="font-family:monospace;font-size:11px;">${a.appointmentId || "—"}</span></td>
        <td>
          <div style="font-weight:500;font-size:13px;">${a.userName || "—"}</div>
        </td>
        <td>
          <div style="font-size:13px;">${a.patientName || a.userName || "—"}</div>
          ${a.age ? `<div style="font-size:11px;color:var(--text-muted);">Age: ${a.age}</div>` : ""}
        </td>
        <td style="color:var(--text-secondary);font-size:12px;">${a.centre || "—"}</td>
        <td style="font-size:12px;">${a.specialisation || a.purpose || "—"}</td>
        <td style="white-space:nowrap;color:var(--text-secondary);">${dateStr}</td>
        <td style="white-space:nowrap;">${a.timeSlot || "—"}</td>
        <td>${statusBadge(a.status)}</td>
        <td><button class="review-link" onclick='openAptModal(${JSON.stringify(a)})'>Update</button></td>
      </tr>`;
  }).join("");
}

function setAptFilter(el, filter) {
  document.querySelectorAll(".filter-tab").forEach(t => t.classList.remove("active"));
  el.classList.add("active");
  loadAppointments(filter);
}

// ── Modal ────────────────────────────────────────────────
function openAptModal(a) {
  currentAptId = a.id;

  const dateStr = a.date
    ? new Date(a.date + "T00:00:00").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })
    : "—";

  document.getElementById("aptModalInfo").innerHTML = `
    <div class="info-box-row"><span class="info-key">ID</span><span class="info-val" style="font-family:monospace;">${a.appointmentId || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Citizen</span><span class="info-val">${a.userName || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Patient</span><span class="info-val">${a.patientName || a.userName || "—"}${a.age ? ` (Age ${a.age})` : ""}</span></div>
    <div class="info-box-row"><span class="info-key">Centre</span><span class="info-val">${a.centre || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Specialisation</span><span class="info-val">${a.specialisation || a.purpose || "—"}</span></div>
    <div class="info-box-row"><span class="info-key">Date & Slot</span><span class="info-val">${dateStr} · ${a.timeSlot || "—"}</span></div>
    ${a.notes ? `<div class="info-box-row"><span class="info-key">Notes</span><span class="info-val">${a.notes}</span></div>` : ""}`;

  document.getElementById("aptModalStatus").value = a.status || "Booked";
  document.getElementById("aptModalOverlay").classList.add("open");
}

function closeAptModal() {
  document.getElementById("aptModalOverlay").classList.remove("open");
  currentAptId = null;
}

function handleAptOverlayClick(e) {
  if (e.target === document.getElementById("aptModalOverlay")) closeAptModal();
}

async function updateAppointment() {
  if (!currentAptId) return;
  const status = document.getElementById("aptModalStatus").value;
  try {
    await apiCall(`/appointments/${currentAptId}`, "PATCH", { status });
    showToast("Appointment updated successfully!");
    closeAptModal();
    loadAppointments(activeAptFilter);
  } catch (err) {
    showToast(err.message, "error");
  }
}
