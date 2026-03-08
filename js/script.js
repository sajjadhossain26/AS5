const BASE_URL = "https://phi-lab-server.vercel.app/api/v1/lab";
const DEMO_USERNAME = "admin";
const DEMO_PASSWORD = "admin123";
const AUTH_KEY = "issues_tracker_logged_in";
const loginPage = document.getElementById("loginPage");
const appPage = document.getElementById("appPage");
const loginForm = document.getElementById("loginForm");
const loginError = document.getElementById("loginError");
const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");
const tabButtons = document.querySelectorAll(".tab-btn");
const issuesContainer = document.getElementById("issuesContainer");
const issueCount = document.getElementById("issueCount");
const summaryText = document.getElementById("summaryText");
const emptyState = document.getElementById("emptyState");
const noticeState = document.getElementById("noticeState");
const loader = document.getElementById("loader");
const issueModal = document.getElementById("issueModal");
const modalBody = document.getElementById("modalBody");
let allIssues = [];
let currentTab = "all";
let currentSearch = "";
let dataMode = "local";

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();
  if (username === DEMO_USERNAME && password === DEMO_PASSWORD) {
    loginError.textContent = "";
    localStorage.setItem(AUTH_KEY, "true");
    showApp();
    await loadIssues();
  } else {
    loginError.textContent = "Invalid login. Use admin / admin123";
  }
});

searchBtn.addEventListener("click", () => { currentSearch = searchInput.value.trim(); applyFilters(); });
searchInput.addEventListener("keydown", (event) => { if (event.key === "Enter") { currentSearch = searchInput.value.trim(); applyFilters(); } });
tabButtons.forEach((button) => {
  button.addEventListener("click", () => {
    tabButtons.forEach((btn) => { btn.classList.remove("active","bg-violet-600","text-white","font-bold"); btn.classList.add("bg-slate-100","text-slate-400","font-semibold"); });
    button.classList.add("active","bg-violet-600","text-white","font-bold");
    button.classList.remove("bg-slate-100","text-slate-400","font-semibold");
    currentTab = button.dataset.tab;
    applyFilters();
  });
});

function showApp() { loginPage.classList.add("hidden"); appPage.classList.remove("hidden"); }
function showLogin() { appPage.classList.add("hidden"); loginPage.classList.remove("hidden"); }
function initializeApp() { if (localStorage.getItem(AUTH_KEY) === "true") { showApp(); loadIssues(); } else { showLogin(); } }
function setLoading(isLoading) { if (isLoading) { loader.classList.remove("hidden"); emptyState.classList.add("hidden"); issuesContainer.innerHTML = ""; } else { loader.classList.add("hidden"); } }
function showNotice(message) { noticeState.textContent = message; noticeState.classList.remove("hidden"); }
function clearNotice() { noticeState.textContent = ""; noticeState.classList.add("hidden"); }
function normalizeStatus(status) { return String(status || "").trim().toLowerCase(); }
function capitalize(value) { const text = String(value || ""); return text ? text.charAt(0).toUpperCase() + text.slice(1).toLowerCase() : "N/A"; }
function getIssueId(issue) { return issue?._id || issue?.id || issue?.issueId || ""; }
function getAuthor(issue) { return issue?.author || issue?.assignee || issue?.createdBy || issue?.user || "Unknown"; }
function getDescription(issue) { return issue?.description || "No description available."; }
function getLabels(issue) { if (Array.isArray(issue?.labels) && issue.labels.length) return issue.labels; if (Array.isArray(issue?.label) && issue.label.length) return issue.label; if (typeof issue?.label === "string" && issue.label.trim()) return [issue.label]; return []; }
function formatDate(dateString) { if (!dateString) return "N/A"; const date = new Date(dateString); if (Number.isNaN(date.getTime())) return String(dateString); return date.toLocaleDateString("en-GB"); }
async function fetchJson(url) { const response = await fetch(url, { method: "GET", headers: { Accept: "application/json" } }); if (!response.ok) throw new Error(`HTTP ${response.status}`); return await response.json(); }
async function fetchLocalIssues() { const response = await fetch("assets/issues.json"); if (!response.ok) throw new Error("Local issues.json not found"); return await response.json(); }

async function loadIssues() {
  setLoading(true);
  clearNotice();
  try {
    const result = await fetchJson(`${BASE_URL}/issues`);
    allIssues = Array.isArray(result?.data) ? result.data : Array.isArray(result) ? result : [];
    dataMode = "api";
  } catch (error) {
    const local = await fetchLocalIssues();
    allIssues = Array.isArray(local?.data) ? local.data : Array.isArray(local) ? local : [];
    dataMode = "local";
    showNotice("Live API fetch was blocked in your browser, so this version is using the bundled full dataset.");
  } finally {
    applyFilters();
    setLoading(false);
  }
}

function filterByTab(issues) { if (currentTab === "all") return issues; return issues.filter((issue) => normalizeStatus(issue.status) === currentTab); }
function filterBySearch(issues, query) {
  if (!query) return issues;
  const q = query.toLowerCase();
  return issues.filter((issue) => [issue.title, issue.description, issue.status, issue.priority, getAuthor(issue), issue.assignee || "", ...getLabels(issue)].join(" ").toLowerCase().includes(q));
}

function applyFilters() {
  clearNotice();
  if (dataMode === "local") showNotice("Live API fetch was blocked in your browser, so this version is using the bundled full dataset.");
  const searched = filterBySearch(allIssues, currentSearch);
  const filtered = filterByTab(searched);
  renderIssues(filtered);
  updateSummary(filtered.length);
}

function updateSummary(count) {
  issueCount.textContent = count;
  if (currentSearch && currentTab !== "all") return summaryText.textContent = `Showing ${currentTab} issues for "${currentSearch}"`;
  if (currentSearch) return summaryText.textContent = `Showing search results for "${currentSearch}"`;
  if (currentTab === "open") return summaryText.textContent = "Showing open issues";
  if (currentTab === "closed") return summaryText.textContent = "Showing closed issues";
  summaryText.textContent = "Track and manage your project issues";
}

function labelClass(label) {
  const value = String(label || "").toLowerCase();
  if (value.includes("bug")) return "badge badge-outline border-red-300 bg-red-50 text-red-400 font-bold";
  if (value.includes("help")) return "badge badge-outline border-amber-300 bg-amber-50 text-amber-500 font-bold";
  return "badge badge-outline border-emerald-300 bg-emerald-50 text-emerald-500 font-bold";
}
function priorityClass(priority) { const value = String(priority || "").toLowerCase(); if (value === "high") return "bg-red-50 text-red-400"; if (value === "medium") return "bg-amber-50 text-amber-500"; return "bg-slate-100 text-slate-400"; }
function statusIconClass(status) { return normalizeStatus(status) === "closed" ? "text-violet-400" : "text-green-400"; }

function renderIssues(issues) {
  issuesContainer.innerHTML = "";
  if (!issues.length) { emptyState.classList.remove("hidden"); return; }
  emptyState.classList.add("hidden");
  issues.forEach((issue, index) => {
    const statusClass = normalizeStatus(issue.status) === "closed" ? "closed" : "open";
    const labels = getLabels(issue).slice(0, 2);
    const article = document.createElement("article");
    article.className = `issue-card ${statusClass} rounded-xl border border-slate-200 bg-white p-4 shadow-sm cursor-pointer`;
    article.innerHTML = `
      <div class="mb-3 flex items-start justify-between gap-3">
        <div class="flex h-5 w-5 items-center justify-center rounded-full border border-current ${statusIconClass(issue.status)}"><i class="fa-regular fa-circle-dot text-[10px]"></i></div>
        <span class="rounded-full px-4 py-1 text-xs font-bold uppercase ${priorityClass(issue.priority)}">${capitalize(issue.priority || "low")}</span>
      </div>
      <h3 class="issue-title mb-2 text-[15px] font-extrabold leading-5 text-slate-800">${issue.title || "Untitled issue"}</h3>
      <p class="issue-description mb-3 text-[13px] leading-5 text-slate-400">${getDescription(issue)}</p>
      <div class="mb-4 flex flex-wrap gap-2">${labels.length ? labels.map((label) => `<span class="${labelClass(label)}">${String(label).toUpperCase()}</span>`).join("") : `<span class="badge badge-outline border-slate-300 bg-slate-50 text-slate-400 font-bold">NO LABEL</span>`}</div>
      <div class="border-t border-slate-200 pt-3 text-[13px] leading-6 text-slate-400"><div>#${getIssueId(issue) || index + 1} by ${getAuthor(issue)}</div><div>${formatDate(issue.createdAt)}</div></div>`;
    article.addEventListener("click", () => openIssueModal(issue));
    issuesContainer.appendChild(article);
  });
}

async function openIssueModal(issue) {
  issueModal.showModal();
  modalBody.innerHTML = `<div class="flex items-center justify-center py-10"><span class="loading loading-spinner loading-lg text-violet-600"></span></div>`;
  if (dataMode === "api") {
    try {
      const issueId = getIssueId(issue);
      if (issueId) {
        const result = await fetchJson(`${BASE_URL}/issue/${issueId}`);
        const fullIssue = result?.data || result || issue;
        return renderModal(fullIssue);
      }
    } catch (error) {}
  }
  const localIssue = allIssues.find((item) => String(getIssueId(item)) === String(getIssueId(issue))) || issue;
  renderModal(localIssue);
}

function renderModal(issue) {
  const labels = getLabels(issue).slice(0, 2);
  const isClosed = normalizeStatus(issue.status) === "closed";
  const statusBadge = isClosed ? "badge border-0 bg-violet-100 px-3 py-3 text-violet-600" : "badge border-0 bg-green-100 px-3 py-3 text-green-600";
  const statusText = isClosed ? "Closed" : "Opened";
  const priorityColor = String(issue.priority || "").toLowerCase() === "high" ? "bg-red-400" : String(issue.priority || "").toLowerCase() === "medium" ? "bg-amber-400" : "bg-slate-400";
  const assignee = issue.assignee || "Unassigned";
  modalBody.innerHTML = `
    <h3 class="text-[22px] font-extrabold leading-tight text-slate-800 md:text-[24px]">${issue.title || "Untitled issue"}</h3>
    <div class="mt-3 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-400"><span class="${statusBadge}">${statusText}</span><span>•</span><span>Opened by ${getAuthor(issue)}</span><span>•</span><span>${formatDate(issue.createdAt || issue.updatedAt)}</span></div>
    <div class="mt-5 flex flex-wrap gap-2">${labels.length ? labels.map((label) => `<span class="${labelClass(label)}">${String(label).toUpperCase()}</span>`).join("") : `<span class="badge badge-outline border-slate-300 bg-slate-50 text-slate-400 font-bold">NO LABEL</span>`}</div>
    <p class="mt-7 text-[16px] leading-8 text-slate-400">${getDescription(issue)}</p>
    <div class="soft-box mt-7 grid grid-cols-1 gap-4 rounded-xl p-5 md:grid-cols-2">
      <div><p class="meta-muted text-base font-semibold">Assignee:</p><p class="mt-1 text-[16px] font-extrabold text-slate-800">${assignee}</p></div>
      <div><p class="meta-muted text-base font-semibold">Priority:</p><span class="mt-2 inline-flex rounded-full ${priorityColor} px-3 py-1 text-sm font-extrabold text-white">${String(issue.priority || "low").toUpperCase()}</span></div>
    </div>`;
}

initializeApp();
