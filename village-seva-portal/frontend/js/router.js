// router.js — auth guards, nav helpers

function protectPage() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = "login.html";
  }
}

function adminOnlyPage() {
  const user = getCurrentUser();
  if (!user) {
    window.location.href = "login.html";
    return;
  }
  if (user.role !== "admin") {
    window.location.href = "index.html";
  }
}

function setActiveNav(page) {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.classList.remove("active");
    if (el.dataset.nav === page) {
      el.classList.add("active");
    }
  });
}

function showUserInfo() {
  const user = getCurrentUser();
  if (!user) return;

  const nameEl = document.getElementById("userName");
  const roleEl = document.getElementById("userRole");
  const avatarEl = document.getElementById("userAvatar");

  if (nameEl) nameEl.textContent = user.name || user.email;

  if (roleEl) {
    roleEl.textContent = user.role === "admin" ? "Admin" : "Citizen";
    roleEl.className = `role-badge role-${user.role}`;
  }

  if (avatarEl) {
    avatarEl.textContent = (user.name || user.email || "U")[0].toUpperCase();
  }
}
