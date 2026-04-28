// auth.js — login, register, logout, session helpers

async function loginUser(email, password) {
  const cred = await firebase.auth().signInWithEmailAndPassword(email, password);
  const uid = cred.user.uid;

  const token = await cred.user.getIdToken(true);
  localStorage.setItem("sevaToken", token);

  const snap = await db.collection("users").doc(uid).get();
  if (!snap.exists) throw new Error("User record not found.");

  const userData = { uid, ...snap.data() };
  localStorage.setItem("sevaUser", JSON.stringify(userData));

  return userData;
}

async function registerUser(formData) {
  const { email, password, name, mobile, aadhaar, address, ward } = formData;

  const cred = await firebase.auth().createUserWithEmailAndPassword(email, password);
  const uid = cred.user.uid;

  const userData = {
    uid,
    name,
    email,
    mobile: mobile || "",
    aadhaar: aadhaar || "",
    address: address || "",
    ward: ward || "",
    role: "citizen",
    isActive: true,
    createdAt: new Date().toISOString(),
  };

  await db.collection("users").doc(uid).set(userData);

  const token = await cred.user.getIdToken(true);
  localStorage.setItem("sevaToken", token);
  localStorage.setItem("sevaUser", JSON.stringify(userData));

  return userData;
}

async function logoutUser() {
  await firebase.auth().signOut();
  localStorage.removeItem("sevaUser");
  localStorage.removeItem("sevaToken");
  window.location.href = "login.html";
}

function getCurrentUser() {
  const raw = localStorage.getItem("sevaUser");
  return raw ? JSON.parse(raw) : null;
}

async function getToken() {
  const user = firebase.auth().currentUser;
  if (!user) return null;
  const token = await user.getIdToken(true);
  localStorage.setItem("sevaToken", token);
  return token;
}

function isAdmin() {
  return getCurrentUser()?.role === "admin";
}

function onAuthStateChange() {
  firebase.auth().onAuthStateChanged(async (user) => {
    if (user) {
      const token = await user.getIdToken(true);
      localStorage.setItem("sevaToken", token);
    } else {
      localStorage.removeItem("sevaToken");
      localStorage.removeItem("sevaUser");
    }
  });
}

// ── Toast ────────────────────────────────────────────────
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast toast-${type}`;
  toast.innerHTML = message;
  document.body.appendChild(toast);

  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => toast.classList.remove("show"), 3000);
  setTimeout(() => toast.remove(), 3300);
}

// ── API helper ───────────────────────────────────────────
async function apiCall(endpoint, method = "GET", body = null) {
  try {
    const token = await auth.currentUser?.getIdToken() ?? localStorage.getItem("sevaToken");

    const options = {
      method,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { "Authorization": `Bearer ${token}` } : {}),
      },
    };

    if (body) options.body = JSON.stringify(body);

    const res = await fetch(`http://localhost:8000/api${endpoint}`, options);

    if (!res.ok) {
      let detail = `Request failed (${res.status})`;
      try {
        const err = await res.json();
        detail = err.detail || err.message || detail;
      } catch (_) {}
      throw new Error(detail);
    }

    return await res.json();

  } catch (err) {
    if (err.name === "TypeError" && err.message.includes("fetch")) {
      throw new Error("Unable to reach the server. Please check your connection.");
    }
    throw err;
  }
}

// ── Attach to window for global access ───────────────────
window.showToast = showToast;
window.apiCall   = apiCall;
