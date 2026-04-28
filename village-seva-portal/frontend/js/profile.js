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

  // Profile card
  document.getElementById("profileAvatar").textContent = initials;
  document.getElementById("profileName").textContent   = user.name || "—";
  document.getElementById("profileEmail").textContent  = user.email || "—";

  const roleEl = document.getElementById("profileRole");
  if (user.role === "admin") {
    roleEl.textContent = "Admin";
    roleEl.className = "role-badge role-admin mt-4";
  }

  // Pre-fill form
  document.getElementById("pName").value    = user.name    || "";
  document.getElementById("pEmail").value   = user.email   || "";
  document.getElementById("pMobile").value  = user.mobile  || "";
  document.getElementById("pWard").value    = user.ward    || "";
  document.getElementById("pAddress").value = user.address || "";

  // Masked Aadhaar
  const aadhaar = user.aadhaar || "";
  document.getElementById("pAadhaar").value = aadhaar.length === 12
    ? `****-****-${aadhaar.slice(8)}`
    : aadhaar ? "****-****-****" : "Not provided";

  // Account info
  document.getElementById("userId").textContent = user.uid || "—";
  document.getElementById("accountStatus").textContent = user.isActive === false ? "Inactive" : "Active";
  if (user.isActive === false) {
    document.getElementById("accountStatus").className = "badge badge-cancelled";
  }

  if (user.createdAt) {
    const d = new Date(user.createdAt);
    document.getElementById("memberSince").textContent = d.toLocaleDateString("en-IN", {
      day: "numeric", month: "long", year: "numeric"
    });
  }
});

async function saveProfile(e) {
  e.preventDefault();
  const btn = document.getElementById("saveBtn");
  btn.disabled = true;
  btn.textContent = "Saving...";

  const user = getCurrentUser();
  if (!user) return;

  const changes = {
    name:    document.getElementById("pName").value.trim(),
    mobile:  document.getElementById("pMobile").value.trim(),
    ward:    document.getElementById("pWard").value.trim(),
    address: document.getElementById("pAddress").value.trim(),
  };

  try {
    await apiCall(`/admin/users/${user.uid}`, "PATCH", changes);

    // Update localStorage
    const updated = { ...user, ...changes };
    localStorage.setItem("sevaUser", JSON.stringify(updated));

    // Refresh displayed name
    document.getElementById("profileName").textContent   = changes.name || user.email;
    document.getElementById("headerName").textContent    = changes.name || user.email;
    document.getElementById("sidebarName").textContent   = changes.name || user.email;
    document.getElementById("profileAvatar").textContent = (changes.name || user.email)[0].toUpperCase();
    document.getElementById("headerAvatar").textContent  = (changes.name || user.email)[0].toUpperCase();
    document.getElementById("sidebarAvatar").textContent = (changes.name || user.email)[0].toUpperCase();

    showToast("Profile updated successfully!");
  } catch (err) {
    showToast(err.message, "error");
  } finally {
    btn.disabled = false;
    btn.textContent = "Save Changes";
  }
}
