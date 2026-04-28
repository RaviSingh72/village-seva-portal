document.addEventListener("DOMContentLoaded", () => {
  protectPage();

  const user = getCurrentUser();
  if (!user) return;

  // Sidebar / header
  const initials = (user.name || user.email || "U")[0].toUpperCase();
  document.getElementById("headerAvatar").textContent  = initials;
  document.getElementById("sidebarAvatar").textContent = initials;
  document.getElementById("headerName").textContent    = user.name || user.email;
  document.getElementById("sidebarName").textContent   = user.name || user.email;
  document.getElementById("sidebarEmail").textContent  = user.email || "";

  // Pre-fill patient name
  document.getElementById("aPatient").value = user.name || "";

  // Set min date to today
  document.getElementById("aDate").min = new Date().toISOString().split("T")[0];
});

function switchTab(tab) {
  ["book", "my"].forEach(t => {
    document.getElementById(`tab-${t}`).classList.toggle("active", t === tab);
    document.getElementById(`content-${t}`).classList.toggle("active", t === tab);
  });
  if (tab === "my") loadAppointments();
}

async function loadAppointments() {
  const container = document.getElementById("aptList");
  container.innerHTML = `<div style="text-align:center;padding:32px;color:var(--text-muted);"><div class="spinner" style="margin:0 auto 10px;"></div>Loading...</div>`;
  try {
    const apts = await apiCall("/appointments");
    renderAppointments(apts);
  } catch (err) {
    container.innerHTML = `<div style="color:#dc2626;font-size:13px;padding:12px;">${err.message}</div>`;
  }
}

function renderAppointments(list) {
  const container = document.getElementById("aptList");
  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">🏥</div>
        <div class="empty-state-text">No appointments booked yet.</div>
        <button class="btn-primary btn-sm" onclick="switchTab('book')" style="margin-top:14px;display:inline-flex;">Book your first appointment</button>
      </div>`;
    return;
  }

  container.innerHTML = list.map(a => {
    const dateStr = a.date
      ? new Date(a.date + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" })
      : "—";

    const statusMap = { Booked: "badge-booked", Completed: "badge-completed", Cancelled: "badge-cancelled" };
    const badge = `<span class="badge ${statusMap[a.status] || "badge-pending"}">${a.status}</span>`;

    const cancelBtn = a.status === "Booked"
      ? `<button onclick="cancelAppointment('${a.id}')" style="font-size:12px;color:#dc2626;background:none;border:none;cursor:pointer;margin-top:6px;padding:0;">Cancel</button>`
      : "";

    return `
      <div class="apt-card">
        <div style="flex:1;">
          <div style="font-size:14px;font-weight:600;">${a.patientName || a.userName || "—"} <span style="font-weight:400;color:var(--text-secondary);font-size:13px;">(Age: ${a.age || "—"})</span></div>
          <div style="font-size:13px;color:var(--text-secondary);margin-top:3px;">${a.specialisation || "—"} · ${a.centre || "—"}</div>
          <div style="font-size:13px;margin-top:3px;">📅 ${dateStr} &nbsp;⏰ ${a.timeSlot || "—"}</div>
          ${a.doctorName ? `<div style="font-size:12px;color:var(--text-secondary);margin-top:2px;">Dr. ${a.doctorName}</div>` : ""}
          <div class="apt-id">${a.appointmentId || ""}</div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          ${badge}
          ${cancelBtn}
        </div>
      </div>`;
  }).join("");
}

async function bookAppointment(e) {
  e.preventDefault();

  const errEl = document.getElementById("aptError");
  errEl.style.display = "none";

  const date = document.getElementById("aDate").value;
  const today = new Date().toISOString().split("T")[0];
  if (date < today) {
    errEl.textContent = "Please select a future date.";
    errEl.style.display = "block";
    return;
  }

  const btn = document.getElementById("aptBtn");
  btn.disabled = true;
  btn.textContent = "Booking...";

  const data = {
    patientName:   document.getElementById("aPatient").value.trim(),
    age:           parseInt(document.getElementById("aAge").value),
    centre:        document.getElementById("aCentre").value,
    specialisation:document.getElementById("aSpec").value,
    date,
    timeSlot:      document.getElementById("aSlot").value,
    doctorName:    document.getElementById("aDoctor").value.trim() || null,
    notes:         document.getElementById("aNotes").value.trim() || null,
    purpose:       document.getElementById("aSpec").value,
  };

  try {
    const result = await apiCall("/appointments", "POST", data);
    showToast(`Appointment ${result.appointmentId} booked successfully!`);
    document.getElementById("aptForm").reset();
    document.getElementById("aDate").min = new Date().toISOString().split("T")[0];
    switchTab("my");
  } catch (err) {
    errEl.textContent = err.message;
    errEl.style.display = "block";
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Book Appointment";
  }
}

async function cancelAppointment(id) {
  if (!confirm("Are you sure you want to cancel this appointment?")) return;
  try {
    await apiCall(`/appointments/${id}`, "PATCH", { status: "Cancelled" });
    showToast("Appointment cancelled.");
    loadAppointments();
  } catch (err) {
    showToast(err.message, "error");
  }
}
