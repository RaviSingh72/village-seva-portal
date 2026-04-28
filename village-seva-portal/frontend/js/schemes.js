let activeCategory = "";
let searchDebounce = null;

document.addEventListener("DOMContentLoaded", () => {
  // Schemes page is public — no protectPage() needed
  // But populate sidebar if user is logged in
  const user = getCurrentUser();
  if (user) {
    const initials = (user.name || user.email || "U")[0].toUpperCase();
    const headerAvatar  = document.getElementById("headerAvatar");
    const sidebarAvatar = document.getElementById("sidebarAvatar");
    const headerName    = document.getElementById("headerName");
    const sidebarName   = document.getElementById("sidebarName");
    const sidebarEmail  = document.getElementById("sidebarEmail");
    if (headerAvatar)  headerAvatar.textContent  = initials;
    if (sidebarAvatar) sidebarAvatar.textContent = initials;
    if (headerName)    headerName.textContent    = user.name || user.email;
    if (sidebarName)   sidebarName.textContent   = user.name || user.email;
    if (sidebarEmail)  sidebarEmail.textContent  = user.email || "";
  }

  loadSchemes();
});

async function loadSchemes(category = "", search = "") {
  showSkeleton();
  try {
    let qs = [];
    if (category) qs.push(`category=${encodeURIComponent(category)}`);
    if (search)   qs.push(`search=${encodeURIComponent(search)}`);
    const query = qs.length ? "?" + qs.join("&") : "";

    // Public endpoint — call fetch directly (no auth token needed)
    const res = await fetch(`http://localhost:8000/api/schemes${query}`);
    if (!res.ok) throw new Error("Failed to load schemes");
    const schemes = await res.json();
    renderSchemes(schemes);
  } catch (err) {
    document.getElementById("schemesGrid").innerHTML =
      `<div style="color:#dc2626;font-size:13px;grid-column:1/-1;padding:12px;">${err.message}</div>`;
  }
}

function showSkeleton() {
  document.getElementById("schemesGrid").innerHTML = [1, 2, 3].map(() => `
    <div class="skeleton-card">
      <div class="skeleton" style="height:14px;width:40%;"></div>
      <div class="skeleton" style="height:16px;width:75%;margin-top:4px;"></div>
      <div class="skeleton" style="height:12px;width:100%;"></div>
      <div class="skeleton" style="height:12px;width:90%;"></div>
      <div class="skeleton" style="height:12px;width:60%;"></div>
    </div>`).join("");
}

function renderSchemes(list) {
  const grid = document.getElementById("schemesGrid");
  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1;">
        <div class="empty-state-icon">📂</div>
        <div class="empty-state-text">No schemes found for this filter.</div>
      </div>`;
    return;
  }
  grid.innerHTML = list.map(renderSchemeCard).join("");
}

function renderSchemeCard(s) {
  const catClass = `cat-${s.category}` in document.styleSheets[0]
    ? `cat-${s.category}`
    : "cat-default";

  const tags = (s.tags || []).map(t =>
    `<span class="tag-pill">${t}</span>`
  ).join(" ");

  const applyBtn = s.applyLink
    ? `<a href="${s.applyLink}" target="_blank" rel="noopener" class="btn-primary btn-sm" style="margin-top:auto;justify-content:center;">Apply Now ↗</a>`
    : "";

  const deadline = s.deadline
    ? `<div style="font-size:11px;color:#dc2626;font-weight:500;">⏰ Deadline: ${s.deadline}</div>`
    : "";

  const activeBadge = s.isActive
    ? `<span class="badge badge-resolved" style="font-size:10px;">Active</span>`
    : `<span class="badge badge-cancelled" style="font-size:10px;">Closed</span>`;

  return `
    <div class="scheme-card">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
        <span class="badge cat-${s.category || "default"}" style="font-size:11px;">${s.category || "General"}</span>
        ${activeBadge}
      </div>
      <div class="scheme-name">${s.name}</div>
      <div class="scheme-desc">${s.description || ""}</div>
      <div>
        <div class="scheme-section-label">Eligibility</div>
        <div class="scheme-eligibility">${s.eligibility || "—"}</div>
      </div>
      <div>
        <div class="scheme-section-label">Benefits</div>
        <div class="scheme-benefits">${s.benefits || "—"}</div>
      </div>
      ${deadline}
      ${tags ? `<div style="display:flex;flex-wrap:wrap;gap:4px;">${tags}</div>` : ""}
      ${applyBtn}
    </div>`;
}

function selectCategory(el) {
  document.querySelectorAll(".cat-pill").forEach(p => p.classList.remove("active"));
  el.classList.add("active");
  activeCategory = el.dataset.cat;
  const search = document.getElementById("searchInput")?.value.trim() || "";
  loadSchemes(activeCategory, search);
}

function onSearch() {
  clearTimeout(searchDebounce);
  searchDebounce = setTimeout(() => {
    const search = document.getElementById("searchInput").value.trim();
    loadSchemes(activeCategory, search);
  }, 400);
}
