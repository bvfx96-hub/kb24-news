const ADMIN_STORAGE_KEY = "khabriJunctionAdminData";
// Keep the entire panel on the publisher host. Only panel requests go to the stateful backend.
const panelPrefix = location.hostname === "www.commentbaaz.com" ? "/admin" : "";
const API_BASE_URL = panelPrefix || window.KB24_API_BASE_URL || window.KJ_API_BASE_URL || "";
if (panelPrefix) {
  const backup = document.querySelector('a[href="/api/editor/export"]');
  if (backup) backup.href = panelPrefix + "/api/editor/export";
}
const NEWS_SYNC_KEY = "khabriJunctionNewsSync";
const newsSyncChannel = typeof BroadcastChannel === "function"
  ? new BroadcastChannel("khabri-junction-news-sync")
  : null;
const fallbackImage = "https://images.unsplash.com/photo-1495020689067-958852a7765e?q=80&w=900&auto=format&fit=crop";
const CMS_CATEGORIES = [
  "Breaking",
  "Market",
  "Weather",
  "Viral Videos",
  "Local News",
  "World",
  "Sports",
  "Politics",
  "Crime",
  "Entertainment",
  "Health",
  "Jobs",
  "Education",
  "Business",
  "Agriculture",
  "Technology",
  "Lifestyle",
  "Travel",
  "Fashion",
  "Movie",
  "Music",
  "Events",
];
const CMS_DISTRICTS = [
  { label:"Auto",value:"" },
  {label:"None · कोई स्थान नहीं",value:"none"},
  {label:"Shahdol",value:"shahdol" },
  { label: "Chhattisgarh", value: "chhattisgarh" },
  { label: "Balod", value: "balod" },
  { label: "Baloda Bazar-Bhatapara", value: "baloda-bazar-bhatapara" },
  { label: "Balrampur-Ramanujganj", value: "balrampur-ramanujganj" },
  { label: "Bastar", value: "bastar" },
  { label: "Bemetara", value: "bemetara" },
  { label: "Bhilai", value: "bhilai" },
  { label: "Bijapur", value: "bijapur" },
  { label: "Bilaspur", value: "bilaspur" },
  { label: "Dantewada", value: "dantewada" },
  { label: "Dhamtari", value: "dhamtari" },
  { label: "Durg", value: "durg" },
  { label: "Mahasamund", value: "mahasamund" },
  { label: "Gariaband", value: "gariaband" },
  { label: "Gaurela-Pendra-Marwahi", value: "gaurela-pendra-marwahi" },
  { label: "Janjgir-Champa", value: "janjgir-champa" },
  { label: "Jashpur", value: "jashpur" },
  { label: "Kanker", value: "kanker" },
  { label: "Kawardha / Kabirdham", value: "kabirdham" },
  { label: "Khairagarh-Chhuikhadan-Gandai", value: "khairagarh-chhuikhadan-gandai" },
  { label: "Kondagaon", value: "kondagaon" },
  { label: "Korba", value: "korba" },
  { label: "Korea", value: "korea" },
  { label: "Manendragarh-Chirmiri-Bharatpur", value: "manendragarh-chirmiri-bharatpur" },
  { label: "Mohla-Manpur-Ambagarh Chowki", value: "mohla-manpur-ambagarh-chowki" },
  { label: "Mungeli", value: "mungeli" },
  { label: "Narayanpur", value: "narayanpur" },
  { label: "Raigarh", value: "raigarh" },
  { label: "Raipur", value: "raipur" },
  { label: "Rajnandgaon", value: "rajnandgaon" },
  { label: "Sakti", value: "sakti" },
  { label: "Sarangarh-Bilaigarh", value: "sarangarh-bilaigarh" },
  { label: "Sukma", value: "sukma" },
  { label: "Surajpur", value: "surajpur" },
  { label: "Surguja", value: "surguja" }
];

let state = {
  topStory: {
    enabled: false,
    kicker: "BREAKING NEWS",
    kickerHi: "",
    title: "",
    titleHi: "",
    summary: "",
    summaryHi: "",
    body: "",
    bodyHi: "",
    image: ""
  },
  ticker: [],
  news: [],
  ads: [],
  manualNews: []
};
let activeStatusFilter = "pending";
let showViews = localStorage.getItem("cb-admin-show-views") === "1";
let currentAdminUser = null;

const fields = {
  loginScreen: document.getElementById("loginScreen"),
  loginForm: document.getElementById("adminLoginForm"),
  loginUsername: document.getElementById("loginUsername"),
  loginPassword: document.getElementById("loginPassword"),
  loginError: document.getElementById("loginError"),
  topEnabled: document.getElementById("topEnabled"),
  topKicker: document.getElementById("topKicker"),
  topKickerHi: document.getElementById("topKickerHi"),
  topTitle: document.getElementById("topTitle"),
  topTitleHi: document.getElementById("topTitleHi"),
  topSummary: document.getElementById("topSummary"),
  topBody: document.getElementById("topBody"),
  topImage: document.getElementById("topImage"),
  tickerLines: document.getElementById("tickerLines"),
  editingIndex: document.getElementById("editingIndex"),
  newsTag: document.getElementById("newsTag"),
  newsCategory: document.getElementById("newsCategory"),
  newsCity: document.getElementById("newsCity"),
  newsStatus: document.getElementById("newsStatus"),
  newsImage: document.getElementById("newsImage"),
  newsUpload: document.getElementById("newsUpload"),
  newsTitle: document.getElementById("newsTitle"),
  newsTitleHi: document.getElementById("newsTitleHi"),
  newsSummary: document.getElementById("newsSummary"),
  newsSummaryHi: document.getElementById("newsSummaryHi"),
  newsBody: document.getElementById("newsBody"),
  newsBodyHi: document.getElementById("newsBodyHi"),
  autoTranslateNews: document.getElementById("autoTranslateNews"),
  previewNewsDraft: document.getElementById("previewNewsDraft"),
  useSourceImage: document.getElementById("useSourceImage"),
  generateAiThumbnail: document.getElementById("generateAiThumbnail"),
  regenerateThumbnail: document.getElementById("regenerateThumbnail"),
  publishResult: document.getElementById("publishResult"),
  adminToastStack: document.getElementById("adminToastStack"),
  newsBreaking: document.getElementById("newsBreaking"),
  newsFeatured: document.getElementById("newsFeatured"),
  newsTrending: document.getElementById("newsTrending"),
  newsList: document.getElementById("newsList"),
  closeNewsEditor: document.getElementById("closeNewsEditor"),
  newsEditorMode: document.getElementById("newsEditorMode"),
  statusLine: document.getElementById("statusLine"),
  statusLineText: document.getElementById("statusLineText"),
  adminLoading: document.getElementById("adminLoading"),
  adminLoadingText: document.getElementById("adminLoadingText"),
  refreshDashboard: document.getElementById("refreshDashboard"),
  dashboardStats: document.getElementById("dashboardStats"),
  dashboardTrending: document.getElementById("dashboardTrending"),
  dashboardLogs: document.getElementById("dashboardLogs"),
  logoutAdmin: document.getElementById("logoutAdmin"),
  clearAllPosts: document.getElementById("clearAllPosts"),
  automationEnabled: document.getElementById("automationEnabled"),
  automationQuery: document.getElementById("automationQuery"),
  automationStatus: document.getElementById("automationStatus"),
  automationLog: document.getElementById("automationLog"),
  saveAutomation: document.getElementById("saveAutomation"),
  runAutomationNow: document.getElementById("runAutomationNow"),
  runFailedJobs: document.getElementById("runFailedJobs"),
  saveSiteSettings: document.getElementById("saveSiteSettings"),
  weatherSettings: document.getElementById("weatherSettings"),
  marketSettings: document.getElementById("marketSettings"),
  videoSettings: document.getElementById("videoSettings"),
  headerAdCode: document.getElementById("headerAdCode"),
  sidebarAdCode: document.getElementById("sidebarAdCode"),
  articleAdCode: document.getElementById("articleAdCode"),
  footerAdCode: document.getElementById("footerAdCode"),
  notificationTitle: document.getElementById("notificationTitle"),
  notificationDescription: document.getElementById("notificationDescription"),
  adForm: document.getElementById("adForm"),
  adId: document.getElementById("adId"),
  adTitle: document.getElementById("adTitle"),
  adPosition: document.getElementById("adPosition"),
  adTarget: document.getElementById("adTarget"),
  adEnabled: document.getElementById("adEnabled"),
  adImage: document.getElementById("adImage"),
  adUpload: document.getElementById("adUpload"),
  adLinkUrl: document.getElementById("adLinkUrl"),
  adCode: document.getElementById("adCode"),
  previewAd: document.getElementById("previewAd"),
  adList: document.getElementById("adList"),
  clearAdForm: document.getElementById("clearAdForm"),
  deleteAd: document.getElementById("deleteAd"),
  manualNewsForm: document.getElementById("manualNewsForm"),
  manualId: document.getElementById("manualId"),
  manualTitleHi: document.getElementById("manualTitleHi"),
  manualTitleEn: document.getElementById("manualTitleEn"),
  manualCategory: document.getElementById("manualCategory"),
  manualCity: document.getElementById("manualCity"),
  manualStatus: document.getElementById("manualStatus"),
  manualSlug: document.getElementById("manualSlug"),
  manualImage: document.getElementById("manualImage"),
  manualUpload: document.getElementById("manualUpload"),
  manualSummaryHi: document.getElementById("manualSummaryHi"),
  manualSummaryEn: document.getElementById("manualSummaryEn"),
  manualBodyHi: document.getElementById("manualBodyHi"),
  manualBodyEn: document.getElementById("manualBodyEn"),
  manualMetaTitle: document.getElementById("manualMetaTitle"),
  manualMetaDescription: document.getElementById("manualMetaDescription"),
  manualBreaking: document.getElementById("manualBreaking"),
  manualTrending: document.getElementById("manualTrending"),
  manualFeatured: document.getElementById("manualFeatured"),
  manualNewsList: document.getElementById("manualNewsList"),
  clearManualForm: document.getElementById("clearManualForm"),
  previewManual: document.getElementById("previewManual"),
  deleteManual: document.getElementById("deleteManual"),
  reviewTabButtons: document.querySelectorAll("[data-status-filter]"),
  pendingCount: document.getElementById("pendingCount"),
  publishedCount: document.getElementById("publishedCount"),
  rejectedCount: document.getElementById("rejectedCount"),
  bulkApprovePending: document.getElementById("bulkApprovePending"),
  previewModal: document.getElementById("adminPreviewModal"),
  closePreview: document.getElementById("closePreview"),
  pushForm: document.getElementById("pushForm"),
  pushTitle: document.getElementById("pushTitle"),
  pushBody: document.getElementById("pushBody"),
  pushUrl: document.getElementById("pushUrl"),
  pushDistrict: document.getElementById("pushDistrict"),
  loadSubscribers: document.getElementById("loadSubscribers"),
  subscriberList: document.getElementById("subscriberList"),
  previewBadge: document.getElementById("previewBadge"),
  previewImage: document.getElementById("previewImage"),
  previewTitle: document.getElementById("previewTitle"),
  previewSummary: document.getElementById("previewSummary"),
  previewBody: document.getElementById("previewBody"),
  previewLanguageSwitch: document.getElementById("previewLanguageSwitch"),
  previewLanguageButtons: document.querySelectorAll("[data-preview-lang]"),
  newsFormSubmit: document.querySelector("#newsForm .primary-btn[type='submit']")
};
let automationCountdownTimer = null;
let activeAdminRequests = 0;
let previewModalState = null;
let previewLanguage = "hi";

function getCurrentAdminUser() {
  return currentAdminUser;
}

function isSuperAdmin() {
  return getCurrentAdminUser()?.role === "superadmin";
}

function isReporter() {
  return getCurrentAdminUser()?.role === "reporter";
}

function requireSuperAdmin(actionLabel = "Ye action") {
  if (isSuperAdmin()) {
    return true;
  }

  showStatus(`${actionLabel} sirf Super Admin kar sakta hai. Reporter account news submit kar sakta hai.`, "error");
  showToast("Super Admin required", "error", "Reporter panel se publish, reject, delete ya settings change nahi hoga.");
  return false;
}

function setReporterFieldAccess() {
  const reporterOnly = isReporter();
  for(const id of ["manualAuthor","manualSourceCredit"]){
    const field=document.getElementById(id);
    if(field){field.disabled=reporterOnly;field.closest("label").hidden=reporterOnly}
  }
  [
    fields.newsStatus,
    fields.manualStatus,
    fields.newsBreaking,
    fields.newsFeatured,
    fields.newsTrending,
    fields.manualBreaking,
    fields.manualFeatured,
    fields.manualTrending
  ].filter(Boolean).forEach((field) => {
    field.disabled = reporterOnly;
  });
}

function applyRoleAccess() {
  const user = getCurrentAdminUser();
  const role = user?.role || "guest";
  document.body.dataset.adminRole = role;

  document.querySelectorAll("[data-superadmin-only]").forEach((node) => {
    node.hidden = role !== "superadmin";
  });

  const roleBadge = document.getElementById("adminRoleBadge");
  if (roleBadge) {
    roleBadge.textContent = role === "superadmin" ? "Super Admin" : "Reporter";
  }

  if (role === "reporter") {
    history.replaceState(null,'','#manualCms');
    cbField('clearManualForm').click();
    fields.manualBodyHi.required=true;
    fields.manualBodyHi.minLength=100;
    fields.manualBodyHi.placeholder="पूरी खबर लिखें (कम से कम 100 अक्षर)";
    fields.manualNewsForm.querySelector('button[type="submit"]:not(#approveManual)').textContent='समीक्षा के लिए भेजें';
    cbField('manualCms').querySelector('.panel-head span').textContent='खबर सुपर एडमिन की मंज़ूरी के बाद प्रकाशित होगी';
    activeStatusFilter = "pending";
  }

  setReporterFieldAccess();

  if (fields.newsList) {
    renderNewsList();
  }
  if (fields.manualNewsList) {
    renderManualNews();
  }
}

function setSelectOptions(select, options) {
  if (!select) return;
  const currentValue = select.value;
  select.innerHTML = options
    .map((option) => `<option value="${option.value}">${option.label}</option>`)
    .join("");
  if (currentValue && options.some((option) => option.value === currentValue)) {
    select.value = currentValue;
  }
}

function ensureSelectValue(select, value) {
  if (!select || !value) return;
  const exists = Array.from(select.options).some((option) => option.value === value);
  if (!exists) {
    select.appendChild(new Option(value, value));
  }
}

function storyTaxonomy(prefix,render=false){
  const read=key=>cbField(prefix+key)?.value.trim()||'';
  const guess=editorial.suggest(...['Title','Summary','Body'].map(k=>read(k+'Hi')||read(k)||read(k+'En')));
  const category=cbField(prefix+'Category'),place=cbField(prefix+'City');
  const name=value=>CMS_DISTRICTS.find(d=>d.value===value)?.label||value;
  if(render){
    for(const [select,value] of [[category,guess.category],[place,guess.city]]){
      const auto=select.options[0];
      auto.textContent='Auto · '+(name(value)||(select===place&&guess.ambiguous?'कई जगहें मिलीं':'सुझाव नहीं मिला'));
      const fix=cbField(select.id+'Fix');
      fix.hidden=!value||!select.value||['News','none'].includes(select.value)||select.value===value;
      fix.textContent='सुझाव अपनाएँ · '+name(value);
    }
  }
  return {category:category.value||guess.category||'News',city:place.value==='none'?'':place.value||guess.city};
}
function loadTaxonomy(prefix,item){
  const category=cbField(prefix+'Category'),place=cbField(prefix+'City');
  cbField(prefix+'OtherPlace').value='';
  const legacy=editorial.placeKey(item.category);
  const city=editorial.placeKey(item.city)||item.city||legacy||'none';
  ensureSelectValue(place,city);
  place.value=city;
  category.value=CMS_CATEGORIES.includes(item.category)||item.category==='News'?item.category:'';
}
function setupTaxonomy(prefix){
  const form=cbField(prefix==='manual'?'manualNewsForm':'newsForm');
  const draw=()=>storyTaxonomy(prefix,true);
  for(const field of ['Category','City']){
    const select=cbField(prefix+field);
    const btn=document.createElement('button');
    btn.type='button';btn.className='ghost-btn';btn.id=select.id+'Fix';btn.hidden=true;
    btn.onclick=()=>{select.value='';select.dispatchEvent(new Event('change',{bubbles:true}));};
    select.after(btn);
    if(field==='City'){
      const other=document.createElement('input');
      other.id=prefix+'OtherPlace';other.maxLength=64;
      other.placeholder='अन्य जगह लिखें और जोड़ें';
      other.setAttribute('aria-label','अन्य जगह');
      const add=document.createElement('button');
      add.type='button';add.className='ghost-btn';add.textContent='जगह जोड़ें';
      const commit=()=>{
        const text=other.value.trim();
        if(!text)return;
        const value=editorial.placeKey(text)||text;
        ensureSelectValue(select,value);select.value=value;other.value='';
        select.dispatchEvent(new Event('change',{bubbles:true}));
      };
      add.onclick=commit;
      other.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}};
      other.onchange=commit;
      btn.after(other,add);
    }
  }
  let timer;
  form.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(draw,180)});
  form.addEventListener('change',draw);
  form.querySelector('.field-tabs').addEventListener('click',draw);
  draw();
}

function populateCmsTaxonomy() {
  const categoryOptions = [{label:"Auto",value:""},{label:"None · कोई श्रेणी नहीं",value:"News"},...CMS_CATEGORIES.map(category=>({label:category,value:category}))];
  setSelectOptions(fields.newsCategory, categoryOptions);
  setSelectOptions(fields.manualCategory, categoryOptions);
  setSelectOptions(fields.newsCity, CMS_DISTRICTS);
  setSelectOptions(fields.manualCity, CMS_DISTRICTS);
  setSelectOptions(fields.pushDistrict, [{ label: "All districts", value: "" }, ...CMS_DISTRICTS.filter((district) => district.value && !["none","chhattisgarh","shahdol"].includes(district.value))]);
}

function districtLabelFromValue(value = "") {
  if(!value||value==="none")return "";
  const match = CMS_DISTRICTS.find((district) => district.value === value);
  return match?.label || value;
}

function categorySlug(value = "") {
  return slugifyAdmin(String(value || ""));
}

function districtRequiredForCategory(category = "") {
  const slug = categorySlug(category);
  return CMS_DISTRICTS.some((district) => district.value && district.value === slug);
}

function validateNewsEditorItem(item, options = {}) {
  const errors = [];
  const category = item.category || "";
  const districtRequired = districtRequiredForCategory(category);
  const headline = item.title || item.titleHi || "";
  const body = item.body || item.bodyHi || "";

  if (!headline.trim()) {
    errors.push("Headline required hai.");
  }

  if (!category.trim()) {
    errors.push("Category required hai.");
  }

  if (districtRequired && !String(item.city || "").trim()) {
    errors.push("Is category ke liye district select karna zaroori hai.");
  }

  if (body.trim().length < 100) {
    errors.push("Body kam se kam 100 characters ka hona chahiye.");
  }

  if (options.focusFirst !== false && errors.length) {
    document.querySelectorAll("#newsForm .field-tabs button")[!category.trim() || (districtRequired && !item.city) ? 3 : 0].click();
    if (!headline.trim()) {
      fields.newsTitleHi.focus();
    } else if (!category.trim()) {
      fields.newsCategory.focus();
    } else if (districtRequired && !String(item.city || "").trim()) {
      fields.newsCity?.focus();
    } else if (body.trim().length < 100) {
      fields.newsBodyHi.focus();
    }
  }

  return errors;
}

function publishResultMarkup(item = {}) {
  const title = escapeHTML(item.titleHi || item.title || "Published article");
  const summary = escapeHTML(item.summaryHi || item.summary || "Article is now live on the website.");
  const category = escapeHTML(item.category || "News");
  const district = escapeHTML(item.district || districtLabelFromValue(item.city) || "—");
  const articleUrl = item.articleUrl ? absolutizeBackendUrl(item.articleUrl) : "";

  return `
    <strong><i class="fa-solid fa-circle-check"></i> Article published successfully</strong>
    <p>${title}</p>
    <p>${summary}</p>
    <div class="publish-result-meta">
      <span>${category}</span>
      <span>${district}</span>
      <span>${escapeHTML(formatDateTime(item.publishedAt || item.createdAt || new Date()))}</span>
    </div>
    <div class="publish-result-actions">
      ${articleUrl ? `<a class="primary-btn" href="${escapeHTML(articleUrl)}" target="_blank" rel="noopener"><i class="fa-solid fa-up-right-from-square"></i> View Article</a>` : ""}
      <button class="ghost-btn" type="button" data-publish-result-edit="${escapeHTML(item._id || "")}"><i class="fa-solid fa-pen"></i> Edit Article</button>
    </div>
  `;
}

function showPublishResult(item = null) {
  if (!fields.publishResult) {
    return;
  }

  if (!item) {
    fields.publishResult.hidden = true;
    fields.publishResult.innerHTML = "";
    return;
  }

  fields.publishResult.hidden = false;
  fields.publishResult.innerHTML = publishResultMarkup(item);
  shareActions(fields.publishResult.querySelector(".publish-result-actions"), item);
}

function showToast(message, tone = "success", detail = "") {
  if (!fields.adminToastStack) {
    return;
  }

  const toast = document.createElement("article");
  toast.className = `admin-toast ${tone}`;
  toast.innerHTML = `
    <span class="admin-toast-icon" aria-hidden="true">${tone === "success" ? "\u2713" : "!"}</span>
    <div>
      <strong>${escapeHTML(message)}</strong>
      ${detail ? `<p>${escapeHTML(detail)}</p>` : ""}
    </div>
  `;
  fields.adminToastStack.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("visible"));
  window.setTimeout(() => {
    toast.classList.remove("visible");
    window.setTimeout(() => toast.remove(), 220);
  }, 3200);
}

function statusMeta(status = "pending") {
  const key = String(status || "pending").toLowerCase();

  if (key === "published") {
    return { key, label: "PUBLISHED", text: "Published", icon: "\u2713" };
  }

  if (key === "rejected") {
    return { key, label: "REJECTED", text: "Rejected", icon: "!" };
  }

  if (key === "scheduled") return {key,label:"SCHEDULED",text:"Scheduled",icon:""};
  if (key === "draft") {
    return { key, label: "DRAFT", text: "Draft", icon: "" };
  }

  return { key: "pending", label: "PENDING", text: "Pending", icon: "\u2026" };
}

function statusBadgeMarkup(status = "pending") {
  const meta = statusMeta(status);
  return `<span class="news-item-state ${escapeHTML(meta.key)}">${escapeHTML(`${meta.icon ? `${meta.icon} ` : ""}${meta.label}`)}</span>`;
}

function statusPillMarkup(status = "pending") {
  const meta = statusMeta(status);
  return `<small class="status-${escapeHTML(meta.key)}">${escapeHTML(`${meta.icon ? `${meta.icon} ` : ""}${meta.label}`)}</small>`;
}

function showSavedOutcome(item = {}, fallbackMessage = "News updated.") {
  const meta = statusMeta(item.status || "pending");
  const title = item.titleHi || item.title || item.titleEn || "";
  showStatus(`${fallbackMessage} Status: ${meta.text}.`, "success");
  showToast("Update saved", "success", `${meta.text}${title ? `: ${title}` : ""}`);
}

function setButtonLoading(button, isLoading, nextLabel = "") {
  if (!button) {
    return;
  }

  if (isLoading) {
    button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.innerHTML = nextLabel || "Saving...";
    return;
  }

  button.disabled = false;
  if (button.dataset.originalHtml) {
    button.innerHTML = button.dataset.originalHtml;
    delete button.dataset.originalHtml;
  }
}

function announceNewsSync(action = "updated", payload = {}) {
  const stamp = Date.now();
  const message = { action, stamp, ...payload };

  try {
    localStorage.setItem(NEWS_SYNC_KEY, JSON.stringify(message));
  } catch (error) {
    // Ignore localStorage write issues; BroadcastChannel may still work.
  }

  newsSyncChannel?.postMessage(message);
}

function handlePublishedArticleSuccess(item, message = "Article published successfully") {
  showPublishResult(item);
  showStatus(message, "success");
  showToast("Article published successfully", "success", item.titleHi || item.title || "");
  announceNewsSync("published", {
    id: item._id,
    slug: item.slug,
    categorySlug: item.categorySlug,
    districtSlug: item.districtSlug || item.city || ""
  });
}

// Never persist a news collection or pending drafts in shared local storage.
function clearDeskCopies() {
  try { localStorage.removeItem(ADMIN_STORAGE_KEY); } catch {}
  try {
    for (const key of Object.keys(sessionStorage)) {
      if (key.startsWith("cb-recovery:") || key === "cb-desk-user" || key === "cb-notes")
        sessionStorage.removeItem(key);
    }
  } catch {}
}
try { localStorage.removeItem(ADMIN_STORAGE_KEY); } catch {}
function setAccess(isAllowed) {
  document.body.classList.toggle("locked", !isAllowed);

  if (isAllowed) {
    applyRoleAccess();
    deskStatus(currentAdminUser);
    if(isSuperAdmin())window.marketingDesk.setup();
    switchPanel();
    fields.loginError.textContent = "";
    showStatus(isReporter()
      ? "Reporter panel open. Aap news submit kar sakte hain; publish Super Admin karega."
      : "Access granted. You can update and publish news.");
  } else {
    if (currentAdminUser) clearDeskCopies();
    currentAdminUser = null;
    document.body.dataset.adminRole = "guest";
    fields.loginPassword.value = "";
    fields.loginUsername.focus();
  }
}

const panelUnavailable="अभी लॉगिन सर्वर से संपर्क नहीं हो पाया। थोड़ी देर बाद फिर कोशिश करें।";
async function startPanel(method = "GET") {
  const response = await fetch(panelPrefix + "/api/session", {
    method,
    headers: { "Content-Type": "application/json", "X-KJ-Request": "panel" },
    body: method === "POST" ? JSON.stringify({
      loginMode: fields.loginForm.dataset.mode, username: fields.loginUsername.value.trim(),
      otp: document.querySelector("#loginOtp").value, password: fields.loginPassword.value
    }) : undefined
  });
  const result = await response.json().catch(()=>null);
  if (!result || typeof result!=="object" || response.status>=500 || (response.ok && !result.otp && !("user" in result))) throw new Error(panelUnavailable);
  if(result.otp){
    document.querySelector("#otpLabel").hidden=false;
    document.querySelector("#loginOtp").focus();
    fields.loginError.textContent="Authenticator का नया 6 अंकों का कोड या रिकवरी कोड डालें। तीन गलत प्रयास पर 6 घंटे का लॉक लगेगा।";
    document.querySelector("#loginOtp").select();
    return;
  }
  if (!response.ok) throw new Error(response.status === 429 ? result.error : "लॉगिन विकल्प, ID और पासवर्ड जाँचें।");
  document.querySelector("#loginOtp").value="";
  document.querySelector("#otpLabel").hidden=true;
  const owner = result.user && JSON.stringify([result.user.role,result.user.username]);
  try {
    if (!owner || sessionStorage.getItem("cb-desk-user") !== owner) clearDeskCopies();
    if (owner) sessionStorage.setItem("cb-desk-user", owner);
  } catch {}
  currentAdminUser = result.user;
  fields.loginPassword.value = "";

  setAccess(Boolean(currentAdminUser));
  if (isSuperAdmin()) {
    loadState();
    fillTopStory();
    fillTicker();
    renderNewsList();
    // Individual panels request their data when opened.
  }
}

function handleLogin(event) {
  event.preventDefault();
  startPanel("POST").catch(error => {
    setAccess(false);
    fields.loginError.textContent = error instanceof TypeError ? panelUnavailable : error.message;
  });
}

async function logoutAdmin() {
  try {
    const response = await fetch(panelPrefix + "/api/session", { method: "DELETE", headers: { "X-KJ-Request": "panel" } });
    if (!response.ok) throw new Error();
    clearDeskCopies();
    location.reload();
  } catch {
    showStatus("Logout failed. Please retry.", "error");
  }
}

function loadState() {
  try {
    const notes = JSON.parse(sessionStorage.getItem("cb-notes") || "[]");
    state.ticker = Array.isArray(notes) ? notes : [];
  } catch { state.ticker = []; }
}

async function publishState(){
  if(!isSuperAdmin())return;
  syncTopStory();
  if(!state.topStory.enabled || !state.topStory.title)return showStatus('Enable the top story and add a title.', 'error');
  try{
    await publishTopStoryToApi();
    saveLocalState();
    showSavedOutcome(state.topStory,'Top story saved.');
    loadDashboard();
  }catch(e){showStatus(e.message,'error')}
}

function friendlyErrorMessage(message) {
  const cleanMessage = String(message || "")
    .replace(/sk-[A-Za-z0-9_-]+/g, "sk-***")
    .replace(/\s+/g, " ")
    .trim();

  if (/openai/i.test(cleanMessage) && /(incorrect api key|invalid api key|401)/i.test(cleanMessage)) {
    return "OpenAI API key invalid hai. Render Environment me OPENAI_API_KEY update karke service redeploy karo.";
  }

  if (/(413|payload too large|request entity too large)/i.test(cleanMessage)) {
    return "Image bahut badi thi. Chhoti/compressed image try karo, system ab auto-optimize bhi karta hai.";
  }

  return cleanMessage;
}

function statusToneFromMessage(message) {
  const text = friendlyErrorMessage(message).toLowerCase();

  if (/(failed|error|wrong|invalid|denied|missing|could not)/i.test(text)) {
    return "error";
  }

  if (/(loading|upload ho raha|save ho raha|publishing|retrying|run ho raha|refresh ho raha|delete ho rahe|clear ho rahe)/i.test(text)) {
    return "working";
  }

  return "success";
}

function showStatus(message, tone = "") {
  const text = friendlyErrorMessage(message);
  const nextTone = tone || statusToneFromMessage(text);

  if (fields.statusLine) {
    fields.statusLine.dataset.tone = nextTone;
  }

  if (fields.statusLineText) {
    fields.statusLineText.textContent = text;
  } else if (fields.statusLine) {
    fields.statusLine.textContent = text;
  }

  const icon = fields.statusLine?.querySelector(".status-line-icon");
  if (icon) {
    icon.textContent = nextTone === "success" ? "\u2713" : nextTone === "working" ? "\u2026" : "!";
  }
}

function setAdminLoading(isLoading, message = "Backend se data load ho raha hai...") {
  if (!fields.adminLoading) return;

  activeAdminRequests = Math.max(0, activeAdminRequests + (isLoading ? 1 : -1));

  if (isLoading) {
    if (fields.adminLoadingText) {
      fields.adminLoadingText.textContent = message;
    }
    fields.adminLoading.hidden = false;
    return;
  }

  if (activeAdminRequests === 0) {
    fields.adminLoading.hidden = true;
  }
}

function escapeHTML(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function formatBodyHtml(text = "",lang="hi") {
  try{
    const {body,items}=CBMedia.parse(text);
    return CBMedia.split(body,items).map(part=>typeof part==='string'
      ? CBFormat.blocks(part).join('') : CBMedia.render(part,lang)).join('');
  }catch(e){return '<p role="alert">'+escapeHTML(e.message)+'</p>'}
}

function escapeRegExp(value) {
  return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function stripSourceNameFromText(value = "", item = {}) {
  let text = String(value || "").trim();
  const sources = [
    item.sourceCredit,
    item.sourceName,
    item.feedSourceName,
    "Patrika News",
    "Amar Ujala",
    "Dainik Bhaskar",
    "Haribhoomi",
    "News18",
    "TV9",
    "ETV Bharat",
    "Lalluram",
    "CGWALL"
  ].filter(Boolean);

  sources.forEach((source) => {
    const pattern = escapeRegExp(source);
    text = text
      .replace(new RegExp(`\\s*(?:[|:/-]\\s*)?${pattern}\\s*$`, "giu"), "")
      .replace(new RegExp(`^\\s*${pattern}\\s*[:|-]\\s*`, "giu"), "")
      .trim();
  });

  return text;
}

function openNewsEditorPanel(mode = "Edit news") {
  if (fields.newsEditorMode) {
    fields.newsEditorMode.textContent = mode;
  }
  document.getElementById("newsForm").startWriting();
  document.body.classList.add("news-editor-modal-open");
}

function closeNewsEditorPanel() {
  document.body.classList.remove("news-editor-modal-open");
}

function saveLocalState(message) {
  if (!isSuperAdmin()) return;
  try { sessionStorage.setItem("cb-notes", JSON.stringify(state.ticker)); }
  catch { return showStatus("इस टैब में नोट्स सेव नहीं हुए।", "error"); }
  if (message) showStatus(message);
}

function backendOrigin() {
  if (!API_BASE_URL) {
    return window.location.origin;
  }

  try {
    return new URL(API_BASE_URL, window.location.href).origin;
  } catch (error) {
    return window.location.origin;
  }
}

function absolutizeBackendUrl(value = "") {
  const text = String(value || "").trim();

  if (!text || text.startsWith("data:")) {
    return text;
  }

  try {
    return new URL(text, backendOrigin()).toString();
  } catch (error) {
    return text;
  }
}

async function apiRequest(path, options = {}) {
  const { loadingMessage, ...fetchOptions } = options;
  if (options.body && ["PUT","POST"].includes(options.method) && /^\/api\/(manual-news|news)(\/[a-f0-9]{24})?(\/approve)?$/i.test(path)) {
    const item = JSON.parse(options.body);
    prepareInlineCopy(item);
    fetchOptions.body=JSON.stringify(item);
    if (item.status==="published" || path.endsWith("/approve")) {
      const id=path.split('/')[3];
      const original=id && path.startsWith('/api/news/') && state.news.find(n=>n._id===id);
      item.review = await checkArticle({...original,...item},original||{});
      item.imageCredit=item.review.credit;
      if(/^https?:\/\//i.test(item.review.source))item.sourceUrl=item.review.source;
      fetchOptions.body=JSON.stringify(item);
    }
  }
  setAdminLoading(true, loadingMessage || "Backend se data load ho raha hai...");

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      headers: {
        "Content-Type": "application/json",
        "X-KJ-Request": "panel",
        ...(fetchOptions.headers || {})
      },
      ...fetchOptions
    });

    if (!response.ok) {
      let message = `API error ${response.status}`;

      try {
        const payload = await response.json();
        message = payload.error || message;
      } catch (error) {
        // Keep the status-based message when the response is not JSON.
      }

      if (response.status === 401 && currentAdminUser) {
        setAccess(false);
        // Discard editor DOM and pending requests before a different account logs in.
        try { sessionStorage.setItem("cb-expired","1"); } catch {}
        if (!window.cbSessionReset) {
          window.cbSessionReset = true;
          location.reload();
        }
        fields.loginError.textContent = "Session समाप्त हो गया है। कृपया दोबारा लॉगिन करें।";
      }

      const failure = new Error(friendlyErrorMessage(message));
      failure.status = response.status;
      failure.retryAfter = response.headers.get("Retry-After");
      throw failure;
    }

    if (response.status === 204) {
      return null;
    }

    const data=await response.json();
    if(/^\/api\/(?:manual-news|news)(?:[/?]|$)/.test(path)){
      if(Array.isArray(data))data.forEach(CBMedia.hydrate);
      else CBMedia.hydrate(data);
    }
    return data;
  } finally {
    setAdminLoading(false);
  }
}

function formatDateTime(value) {
  if (!value) {
    return "Never";
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Never";
  }

  return date.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatCountdown(value) {
  const date = new Date(value);

  if (!value || Number.isNaN(date.getTime())) {
    return "Waiting for schedule";
  }

  const diff = date.getTime() - Date.now();

  if (diff <= 0) {
    return "Due now";
  }

  const minutes = Math.floor(diff / 60000);
  const seconds = Math.floor((diff % 60000) / 1000);

  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

function startAutomationCountdown(nextRunAt) {
  if (automationCountdownTimer) {
    clearInterval(automationCountdownTimer);
  }

  const update = () => {
    const countdown = document.getElementById("automationCountdown");

    if (countdown) {
      countdown.textContent = formatCountdown(nextRunAt);
    }
  };

  update();
  automationCountdownTimer = setInterval(update, 1000);
}

function setAutomationStatusHTML(html) {
  fields.automationStatus.innerHTML = html;
}

function renderAutomationLogs(logs = []) {
  if (!fields.automationLog) {
    return;
  }

  if (!logs.length) {
    fields.automationLog.innerHTML = '<article><strong>log</strong><p>No automation logs yet.</p><time>Ready</time></article>';
    return;
  }

  fields.automationLog.innerHTML = logs.slice(0, 12).map((log) => `
    <article>
      <strong>${escapeHTML(log.type || "log")}</strong>
      <p>${escapeHTML(log.message || "")}</p>
      <time>${escapeHTML(formatDateTime(log.createdAt))}</time>
    </article>
  `).join("");
}

function displayAI(state){
  const out=document.getElementById('aiHealth');
  if(!out)return;
  out.style.color=state?.reason?'#a42416':'#163e62';
  out.textContent=state ? [state.operation,state.message,state.at&&formatDateTime(state.at)].filter(Boolean).join(' · '):'अभी कोई API टेस्ट नहीं हुआ।';
}
const aiTestButton=document.getElementById('testAi');
if(aiTestButton)aiTestButton.onclick=async()=>{
  if(!confirm("OpenAI टेस्ट पर API शुल्क लग सकता है। जारी रखें?"))return;
  aiTestButton.disabled=true;
  displayAI({message:'जाँच जारी है…'});
  try{
    displayAI(await apiRequest('/api/automation/check-ai',{method:'POST',body:'{}',loadingMessage:'Checking OpenAI…'}));
  }catch{displayAI({reason:'local',message:'सर्वर से जवाब नहीं मिला। Render का लॉगिन और कनेक्शन जाँचें।'})}
  finally{aiTestButton.disabled=false}
};
function renderAutomationSettings(settings) {
  const old=settings.logs?.find(x=>['openai-fallback','translation-fallback'].includes(x.type)&&Number(x.meta?.status));
  displayAI(settings.aiResult || (old?{at:old.createdAt,reason:'old',message:'पिछली API त्रुटि HTTP '+Number(old.meta.status)+' • Test OpenAI से दोबारा जाँचें।'}:null));
  const on = settings.switchAvailable === true && settings.enabled === true;
  fields.automationEnabled.checked = on;
  fields.automationEnabled.disabled = !settings.switchAvailable;
  fields.saveAutomation.disabled = !settings.switchAvailable;
  fields.runAutomationNow.disabled = fields.runFailedJobs.disabled = !on;
  document.getElementById("aiSwitchLabel").textContent = settings.switchAvailable
    ? (on ? "AI News ON" : "AI News OFF") : "सर्वर अपडेट बाकी है";
  fields.automationQuery.value = settings.query || "";

  const enabledText = settings.enabled ? "Enabled" : "Paused";
  const enabledClass = settings.enabled ? "status-good" : "status-warn";
  const openAiText = settings.openAIConfigured ? "Key configured" : "API key missing";
  const openAiClass = settings.openAIConfigured ? "status-good" : "status-warn";
  const runText = settings.running ? "Running now" : settings.lastRunStatus || "never-run";
  const sourceStats = Array.isArray(settings.sourceStats) ? settings.sourceStats : [];
  const failedJobs = Array.isArray(settings.failedJobs) ? settings.failedJobs.length : 0;
  const box=document.getElementById("feedBreakdown");
  const report=settings.feedReport;
  if(box){
    box.hidden=!report?.rows?.length;
    if(!box.hidden){
      const headings=["फीड","ताज़ा","प्रारंभिक जाँच पास","पुरानी","डुप्लिकेट","AI प्रयास","अधूरी","ड्राफ्ट","त्रुटि"];
      const rows=report.rows.map(row=>[row.name,row.fresh,row.eligible,row.stale,row.duplicates,row.attempts,row.thin,row.pending,row.failed?"फीड विफल":row.errors]);
      box.querySelector("div").innerHTML=`<small>आखिरी RSS रन · ${escapeHTML(formatDateTime(report.at))} · एक खबर कई फीड में मिल सकती है</small>
      <table style="width:100%;white-space:nowrap;font-size:12px;border-collapse:collapse">
      ${[headings,...rows].map((line,i)=>`<tr style="border-bottom:1px solid #ccd6e4">${line.map(v=>i?`<td style="padding:5px">${escapeHTML(String(v??0))}</td>`:`<th style="position:sticky;top:0;background:#092253;color:white;padding:5px">${v}</th>`).join("")}</tr>`).join("")}</table>`;
    }
  }
  const topSources = sourceStats.slice(0, 3).map((item) => (
    `${item.sourceName}: fresh ${Number(item.fresh || 0)}, pending ${Number(item.pending || 0)}, dup ${Number(item.duplicates || 0)}`
  )).join(" | ");

  setAutomationStatusHTML(`
    <div>
      <strong class="${enabledClass}">${enabledText}</strong>
      <span>AI News</span>
    </div>
    <div>
      <strong>${escapeHTML(runText)}</strong>
      <span>Last run: ${escapeHTML(formatDateTime(settings.lastRunAt))}</span>
    </div>
    <div>
      <strong class="${openAiClass}">OpenAI ${openAiText}</strong>
      <span>Freshness window: ${Number(settings.freshnessWindowHours || 12)} hours</span>
    </div>
    <div>
      <strong>छत्तीसगढ़ पहले · 5 अन्य फीड</strong>
      <span>${Number(settings.localSourceCount || 0)} sources, ${Number(settings.districtSourceCount || 0)} district feeds</span><span>भारत · दुनिया · क्रिकेट · बॉलीवुड · ट्रेंडिंग</span>
    </div>
    <div>
      <strong>Next run</strong>
      <span id="automationCountdown">${on ? escapeHTML(formatDateTime(settings.nextRunAt)) : "OFF"}</span>
    </div>
    <div>
      <strong>Pending cleanup</strong>
      <span>Archived: ${Number(settings.staleRemoved || 0)}</span>
    </div>
    <div>
      <strong>Failed jobs</strong>
      <span>${failedJobs} saved for retry</span>
    </div>
    <div>
      <strong>MongoDB publish</strong>
      <span>${escapeHTML(settings.lastRunMessage || "Pending-only workflow ready")}</span>
    </div>
    <div class="wide-status">
      <strong>Source stats</strong>
      <span>${escapeHTML(topSources || "Stats appear after the next RSS run.")}</span>
    </div>
  `);

  renderAutomationLogs(settings.logs || []);
}

function renderDashboard(report = {}) {
  if (!fields.dashboardStats) return;

  const stats = [
    ["Total News", report.totalNews],
    ["Published", report.publishedNews],
    ["Pending", report.pendingReview],
    ["Rejected", report.rejectedNews],
    ["Views", report.views],
    ["Clicks", report.clicks],
    ["Views Today", report.todayViews],
    ["Clicks Today", report.todayClicks],
    ["Today", report.todayNews],
    ["Ads Active", `${Number(report.activeAds || 0)}/${Number(report.totalAds || 0)}`],
    ["Subscribers", report.subscribers],
    ["Failed Jobs", report.failedJobs],
    ["AI News", report.aiNews],
    ["Manual News", report.manualNews]
  ];

  fields.dashboardStats.innerHTML = stats.map(([label, value]) => `
    <article>
      <strong>${escapeHTML(value ?? 0)}</strong>
      <span>${escapeHTML(label)}</span>
    </article>
  `).join("");

  const trending = Array.isArray(report.trendingArticles) ? report.trendingArticles : [];
  fields.dashboardTrending.innerHTML = trending.length
    ? trending.slice(0, 6).map((item) => `
      <article>
        <strong>${escapeHTML(item.titleHi || item.title || "Untitled")}</strong>
        <span>${escapeHTML(item.category || "News")} • ${escapeHTML(item.city || "All")}</span>
      </article>
    `).join("")
    : `<article><strong>No trending report yet.</strong><span>Views/clicks ke baad yaha data aayega.</span></article>`;

  const logs = Array.isArray(report.automationLogs) ? report.automationLogs : [];
  fields.dashboardLogs.innerHTML = logs.length
    ? logs.slice(0, 6).map((log) => `
      <article>
        <strong>${escapeHTML(log.type || "log")}</strong>
        <span>${escapeHTML(log.message || "")}</span>
        <time>${escapeHTML(formatDateTime(log.createdAt))}</time>
      </article>
    `).join("")
    : `<article><strong>No logs yet.</strong><span>Automation run ke baad yaha logs dikhenge.</span></article>`;
}

// Share concurrent reads within one login. Never replay a write or an auth request.
const panelReads = new Map();
function readPanel(path, loadingMessage) {
  const owner = currentAdminUser;
  const previous = panelReads.get(path);
  if (previous && previous.owner === owner) return previous.promise;
  const entry = {owner};
  entry.promise = (async () => {
    for (let attempt=0; ; attempt++) {
      if (!owner || owner !== currentAdminUser) return null;
      try {
        const data = await apiRequest(path,{loadingMessage});
        return owner === currentAdminUser ? data : null;
      } catch (err) {
        if (owner !== currentAdminUser) return null;
        if (err.status !== 429) throw err;
        const header = err.retryAfter;
        const delay = !header ? NaN : /^\d+$/.test(header) ? Number(header)*1000 : Date.parse(header)-Date.now();
        const wait = Number.isFinite(delay) ? Math.max(1000,delay) : 2500;
        if (attempt || wait > 15000) {
          err.message = 'अनुरोध सीमा पूरी हुई। '+Math.ceil((header && Number.isFinite(delay) ? wait : 60000)/1000)+' सेकंड बाद फिर कोशिश करें।';
          throw err;
        }
        await new Promise(resolve=>setTimeout(resolve,wait+150));
      }
    }
  })().finally(()=>{if(panelReads.get(path)===entry)panelReads.delete(path)});
  panelReads.set(path,entry);
  return entry.promise;
}

async function loadDashboard() {
  if (!isSuperAdmin()) return;
  if (!fields.dashboardStats) return;

  try {
    const report=await readPanel("/api/dashboard/analytics","Dashboard report load ho raha hai...");
    if(report)renderDashboard(report);
  } catch (error) {
    fields.dashboardStats.innerHTML = `<article><strong>${error.status===429?"थोड़ा इंतज़ार करें":"Dashboard unavailable"}</strong><span>${escapeHTML(error.message)}</span></article>`;
  }
}

function linesToItems(value, mapper) {
  return String(value || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split("|").map((part) => part.trim()))
    .map(mapper)
    .filter(Boolean);
}

function renderSiteSettings(settings = {}) {
  if (!fields.weatherSettings) {
    return;
  }

  fields.weatherSettings.value = (settings.weather || [])
    .map((item) => [item.city, item.temp, item.condition].filter(Boolean).join(" | "))
    .join("\n");
  fields.marketSettings.value = (settings.market || [])
    .map((item) => [item.name, item.value, item.change].filter(Boolean).join(" | "))
    .join("\n");
  fields.videoSettings.value = (settings.videos || [])
    .map((item) => [item.title, item.url, item.type, item.thumbnail].filter(Boolean).join(" | "))
    .join("\n");
  fields.headerAdCode.value = settings.ads?.header || "";
  fields.sidebarAdCode.value = settings.ads?.sidebar || "";
  fields.articleAdCode.value = settings.ads?.inArticle || "";
  fields.footerAdCode.value = settings.ads?.footer || "";
  fields.notificationTitle.value = settings.notification?.title || "";
  fields.notificationDescription.value = settings.notification?.description || "";
}

function slugifyAdmin(value) {
  return String(value || "")
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error || new Error("File read failed"));
    reader.readAsDataURL(file);
  });
}

function loadImageElement(source) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("Image load failed"));
    image.src = source;
  });
}

async function fileToOptimizedDataUrl(file, options = {}) {
  if (!file) return "";

  if (!file.type.startsWith("image/") || /gif|svg/i.test(file.type)) {
    return fileToDataUrl(file);
  }

  const {
    maxWidth = 1600,
    maxHeight = 1600,
    quality = 0.82,
    maxBytes = 2.5 * 1024 * 1024
  } = options;
  const source = await fileToDataUrl(file);
  const image = await loadImageElement(source);
  const scale = Math.min(1, maxWidth / image.width, maxHeight / image.height);
  const width = Math.max(1, Math.round(image.width * scale));
  const height = Math.max(1, Math.round(image.height * scale));
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  canvas.width = width;
  canvas.height = height;
  // Large PC screenshots and scans are often PNG; re-encoding photographic
  // content as JPEG (instead of keeping PNG) cuts the upload payload down
  // drastically, which matters because the admin panel's upload request now
  // passes through Vercel's edge proxy on its way to the Render backend, and
  // that leg has a tighter body-size limit than Render's own 11 MB cap.
  // Fill white first so any transparent PNG areas don't turn black in JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, width, height);
  context.drawImage(image, 0, 0, width, height);

  let currentQuality = quality;
  let output = canvas.toDataURL("image/jpeg", currentQuality);
  while (output.length * 0.75 > maxBytes && currentQuality > 0.45) {
    currentQuality -= 0.12;
    output = canvas.toDataURL("image/jpeg", currentQuality);
  }
  return output;
}

async function uploadImage(file) {
  if (!file) return "";
  const dataUrl = await fileToOptimizedDataUrl(file);
  const result = await apiRequest("/api/uploads", {
    method: "POST",
    body: JSON.stringify({ filename: file.name, dataUrl }),
    loadingMessage: "Image upload ho raha hai..."
  });
  return {
    ...result,
    url: absolutizeBackendUrl(result.absoluteApiUrl || result.apiUrl || result.absoluteUrl || result.url || result.previewUrl),
    previewUrl: absolutizeBackendUrl(result.absoluteApiUrl || result.apiUrl || result.absolutePreviewUrl || result.previewUrl || result.url),
    apiUrl: absolutizeBackendUrl(result.absoluteApiUrl || result.apiUrl)
  };
}

const selectedPhotos=new Map();
function clearSelection(input){
  if(!input)return;
  const old=selectedPhotos.get(input);
  if(old){
    selectedPhotos.delete(input);
    URL.revokeObjectURL(old.src);
    old.box.remove();
  }
  input.disabled=false;
  input.value="";
  delete input.dataset.uploadFailed;
}
function photoForPreview(input,url){
  const photo=selectedPhotos.get(input);
  return photo && (!photo.url || photo.url===url) ? photo.src : url;
}
function waitForPhoto(input){
  if(!input?.disabled && !input?.dataset.uploadFailed)return false;
  const message=input.disabled?"फोटो अपलोड हो रही है। पूरा होने पर सेव करें।":"फोटो अपलोड नहीं हुई। दोबारा अपलोड करें या चयन हटाएँ।";
  showStatus(message,"error");
  showToast(message,"error");
  return true;
}
async function uploadAndFill(input,targetField,label){
  const file=input?.files?.[0];
  if(!file||!targetField)return;
  const old=selectedPhotos.get(input);
  const original=old&&!old.url?old.original:targetField.value;
  clearSelection(input);
  const box=document.createElement('div');
  box.style.cssText='display:grid;gap:6px;font-size:14px;overflow-wrap:anywhere';
  const img=new Image();
  img.style.cssText='display:block;width:100%;max-height:190px;object-fit:contain;background:#edf2fa;border-radius:8px';
  img.alt='चुनी हुई फोटो';
  const status=document.createElement('span');
  status.setAttribute('role','status');
  const retry=document.createElement('button'),cancel=document.createElement('button');
  retry.type=cancel.type='button';
  retry.className=cancel.className='ghost-btn';
  retry.textContent='दोबारा अपलोड करें';
  cancel.textContent='चयन हटाएँ';
  for(const btn of [retry,cancel])btn.addEventListener('click',e=>e.preventDefault());
  box.append(img,status,retry,cancel);
  input.parentElement.append(box);
  const photo={box,original,src:URL.createObjectURL(file),url:''};
  selectedPhotos.set(input,photo);
  img.src=photo.src;
  const setUrl=value=>{
    targetField.value=value;
    targetField.dispatchEvent(new Event('input',{bubbles:true}));
  };
  cancel.onclick=()=>{clearSelection(input);setUrl(original)};
  const run=async()=>{
    if(input.disabled||selectedPhotos.get(input)!==photo)return;
    input.disabled=true;
    delete input.dataset.uploadFailed;
    retry.hidden=true;
    status.textContent='फोटो अपलोड हो रही है…';
    status.style.color='#0b3970';
    try{
      const uploaded=await uploadImage(file);
      if(selectedPhotos.get(input)!==photo)return;
      if(!uploaded.url||!/^https?:/.test(uploaded.url))throw Error('फोटो का लिंक नहीं मिला।');
      photo.url=uploaded.url;
      setUrl(photo.url);
      status.style.color='#067447';
      status.textContent='✓ फोटो अपलोड हो गई। बदलाव सेव करें।';
      showStatus(label+' uploaded. Ab Save dabayein.','success');
    }catch(error){
      if(selectedPhotos.get(input)!==photo)return;
      input.dataset.uploadFailed='1';
      retry.hidden=false;
      status.style.color='#a10d25';
      status.textContent='अपलोड विफल। '+error.message;
      showToast(label+' upload failed','error',error.message);
    }finally{
      if(selectedPhotos.get(input)===photo)input.disabled=false;
    }
  };
  retry.onclick=run;
  return run();
}

function clearAdForm() {
  clearSelection(fields.adUpload);
  if (!fields.adForm) return;
  fields.adId.value = "";
  setCampaign({}); fields.adTitle.value = "";
  fields.adPosition.value = "homepage";
  fields.adTarget.value = "all";
  fields.adEnabled.checked = true;
  fields.adImage.value = "";
  fields.adLinkUrl.value = "";
  fields.adCode.value = "";
  if (fields.adUpload) fields.adUpload.value = "";
}

function fillAdForm(ad) {
  clearSelection(fields.adUpload);
  fields.adId.value = ad._id || "";
  setCampaign(ad); fields.adTitle.value = ad.title || "";
  fields.adPosition.value = ad.position || "homepage";
  fields.adTarget.value = ad.target || "all";
  fields.adEnabled.checked = Boolean(ad.enabled);
  fields.adImage.value = ad.image || "";
  fields.adLinkUrl.value = ad.linkUrl || "";
  fields.adCode.value = ad.adsenseCode || "";
}

function renderAds() {
  if (!fields.adList) return;
  fields.adList.innerHTML = state.ads.length ? "" : `<div class="news-item"><strong>No ads saved yet.</strong><p>Create header, article, sidebar or mobile sticky ad.</p></div>`;
  state.ads.forEach((ad) => {
    const card = document.createElement("article");
    card.className = "news-item";
    card.innerHTML = `
      <span>${escapeHTML(ad.position || "ad")}</span>
      <strong>${escapeHTML(ad.title || "Advertisement")}</strong>
      <div class="news-item-meta">
        <small class="${ad.enabled ? "status-published" : "status-rejected"}">${ad.enabled ? "ENABLED" : "DISABLED"}</small>
        <small>${escapeHTML(ad.target || "all")}</small>
        ${ad.title ? "<small>TEXT</small>" : ""}
        ${ad.adsenseCode ? "<small>ADSENSE CODE</small>" : ""}
        ${ad.image ? "<small>BANNER IMAGE</small>" : ""}
      </div>
      <div class="item-actions">
        <button type="button" data-ad-edit="${escapeHTML(ad._id)}"><i class="fa-solid fa-pen"></i> Edit</button>
        <button type="button" data-ad-preview="${escapeHTML(ad._id)}"><i class="fa-solid fa-eye"></i> Preview</button>
        <button type="button" data-ad-delete="${escapeHTML(ad._id)}"><i class="fa-solid fa-trash"></i> Delete</button>
      </div>`;
    fields.adList.appendChild(card);
  });
}

async function loadAds() {
  if (!fields.adList) return;
  try {
    state.ads = (await apiRequest("/api/ads")).map((ad) => ({
      ...ad,
      image: absolutizeBackendUrl(ad.image || "")
    }));
    renderAds();
  } catch (error) {
    showStatus(`Ad Manager load failed: ${error.message}`);
  }
}

async function saveAd(event) {
  event.preventDefault();
  if (waitForPhoto(fields.adUpload)) return;
  try {
    const uploadedUrl = fields.adUpload?.files?.[0] ? (await uploadImage(fields.adUpload.files[0])).url : "";
    if(!uploadedUrl && /^https?:\/\/share\.google\//i.test(fields.adImage.value.trim()))throw Error("Google शेयर लिंक की जगह Upload Banner से फोटो चुनें।");
    const payload = {
      ...readCampaign(), title: fields.adTitle.value.trim(),
      position: fields.adPosition.value,
      target: fields.adTarget.value,
      enabled: fields.adEnabled.checked,
      image: uploadedUrl || fields.adImage.value.trim(),
      linkUrl: fields.adLinkUrl.value.trim(),
      adsenseCode: fields.adCode.value.trim()
    };
    const id = fields.adId.value;
    await apiRequest(id ? `/api/ads/${id}` : "/api/ads", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
      loadingMessage: "Ad update save ho raha hai..."
    });
    showStatus("Ad saved. Refresh website to see placement update.");
    clearAdForm();
    await loadAds();
    await loadDashboard();
  } catch (error) {
    showStatus(`Ad save failed: ${error.message}`);
  }
}

async function deleteCurrentAd() {
  const id = fields.adId.value;
  if (!id) return clearAdForm();
  await apiRequest(`/api/ads/${id}`, { method: "DELETE" });
  showStatus("Ad deleted.");
  clearAdForm();
  await loadAds();
  await loadDashboard();
}

function clearManualForm() {
  clearSelection(fields.manualUpload);
  if (!fields.manualNewsForm) return;
  fields.manualId.value = "";
  fields.manualTitleHi.value = "";
  fields.manualTitleEn.value = "";
  fields.manualCategory.value = "";
  fields.manualCity.value = "";
  fields.manualStatus.value = isReporter()?"pending":"draft";
  cbField("approveManual").hidden=true;
  fields.manualSlug.value = ""; delete fields.manualSlug.dataset.custom;
  cbField("manualAuthor").value="";
  cbField("manualSourceCredit").value="";
  cbField("manualCredit").value="";
  fields.manualImage.value = "";
  fields.manualSummaryHi.value = "";
  if (fields.manualSummaryEn) fields.manualSummaryEn.value = "";
  fields.manualBodyHi.value = "";
  if (fields.manualBodyEn) fields.manualBodyEn.value = "";
  fields.manualMetaTitle.value = "";
  fields.manualMetaDescription.value = "";
  fields.manualBreaking.checked = false;
  fields.manualTrending.checked = false;
  fields.manualFeatured.checked = false;
  if (fields.manualUpload) fields.manualUpload.value = "";
  setReporterFieldAccess();
}

function fillManualForm(item) {
  clearSelection(fields.manualUpload);
  fields.manualId.value = item._id || "";
  fields.manualTitleHi.value = item.titleHi || item.title || "";
  fields.manualTitleEn.value = item.titleEn || "";
  loadTaxonomy("manual",item);
  fields.manualStatus.value = item.status || "draft";
  cbField("approveManual").hidden=!isSuperAdmin()||item.status!=="pending";
  fields.manualSlug.value = item.slug || ""; fields.manualSlug.dataset.custom="1";
  cbField("manualAuthor").value=item.author||"";
  cbField("manualSourceCredit").value=item.sourceCredit||"";
  cbField("manualCredit").value=item.imageCredit||"";
  fields.manualImage.value = item.image || "";
  fields.manualSummaryHi.value = item.summaryHi || item.summary || "";
  if (fields.manualSummaryEn) fields.manualSummaryEn.value = item.summaryEn || "";
  fields.manualBodyHi.value = item.bodyHi || item.body || "";
  if (fields.manualBodyEn) fields.manualBodyEn.value = item.bodyEn || "";
  fields.manualMetaTitle.value = item.metaTitle || "";
  fields.manualMetaDescription.value = item.metaDescription || "";
  fields.manualBreaking.checked = Boolean(item.breaking);
  fields.manualTrending.checked = Boolean(item.trending);
  fields.manualFeatured.checked = Boolean(item.featured);
  setReporterFieldAccess();
}

function manualPayload(imageUrl = "") {
  const titleHi = fields.manualTitleHi.value.trim();
  const image = imageUrl || fields.manualImage.value.trim();
  const reporterDraft = isReporter();
  return {
    title: titleHi,
    titleHi,
    titleEn: fields.manualTitleEn.value.trim(),
    summary: fields.manualSummaryHi.value.trim(),
    summaryHi: fields.manualSummaryHi.value.trim(),
    summaryEn: fields.manualSummaryEn?.value.trim() || "",
    body: fields.manualBodyHi.value.trim(),
    bodyHi: fields.manualBodyHi.value.trim(),
    bodyEn: fields.manualBodyEn?.value.trim() || "",
    ...storyTaxonomy("manual"),
    status: reporterDraft ? "pending" : fields.manualStatus.value,
    slug: fields.manualSlug.value.trim() || editorial.slug(fields.manualTitleEn.value.trim() || titleHi),
    image,
    ...(!reporterDraft?{author:cbField("manualAuthor").value.trim()||"Comment बाज़ Desk",sourceCredit:cbField("manualSourceCredit").value.trim()}:{}),
    imageCredit: cbField("manualCredit").value.trim(),
    sourceImage: image,
    metaTitle: fields.manualMetaTitle.value.trim(),
    metaDescription: fields.manualMetaDescription.value.trim(),
    breaking: reporterDraft ? false : fields.manualBreaking.checked,
    trending: reporterDraft ? false : fields.manualTrending.checked,
    featured: reporterDraft ? false : fields.manualFeatured.checked,
    language: "hi",
    sourceName: "Comment बाज़ Desk",
    automated: false
  };
}

function renderManualNews() {
  if (!fields.manualNewsList) return;
  fields.manualNewsList.innerHTML = state.manualNews.length ? "" : `<div class="news-item"><strong>No manual news yet.</strong><p>Manual published news will show first on homepage.</p></div>`;
  state.manualNews.forEach((item) => {
    const card = document.createElement("article");
    card.className = "news-item";
    const status = item.status || "draft";
    const superAdminActions = isSuperAdmin()
      ? `<button type="button" data-manual-delete="${escapeHTML(item._id)}"><i class="fa-solid fa-trash"></i> Delete</button>`
      : "";
    card.innerHTML = `
      <span>${escapeHTML(item.categoryBadge || item.category || "MANUAL")}</span>
      <div class="news-item-head">
        <strong>${escapeHTML(item.titleHi || item.title)}</strong>
        ${statusBadgeMarkup(status)}
      </div>
      <div class="news-item-meta">
        ${statusPillMarkup(status)}
        <small>${escapeHTML(item.city || "no district")}</small>
        ${showViews ? `<small>Views ${Number(item.views || 0)}</small><small>Clicks ${Number(item.clicks || 0)}</small>` : ""}
      </div>
      <p>${escapeHTML(item.summaryHi || item.summary || "")}</p>
      <div class="item-actions">
        <button type="button" data-manual-preview="${escapeHTML(item._id)}"><i class="fa-solid fa-eye"></i> Preview</button>
        <button type="button" data-manual-edit="${escapeHTML(item._id)}"><i class="fa-solid fa-pen"></i> Edit</button>
        ${superAdminActions}
      </div>`;
    shareActions(card.querySelector(".item-actions"),item);
    fields.manualNewsList.appendChild(card);
  });
}

async function loadManualNews() {
  if (isReporter()) return;
  if (!fields.manualNewsList) return;
  try {
    const items = await readPanel("/api/manual-news?all=true&limit=200","Manual CMS की खबरें लोड हो रही हैं…");
    if(!items)return;
    state.manualNews = items;
    renderManualNews();
  } catch (error) {
    const retry=document.createElement('button');
    retry.type='button';
    retry.className='ghost-btn';
    retry.textContent='फिर कोशिश करें';
    retry.onclick=()=>{retry.disabled=true;loadManualNews()};
    fields.manualNewsList.replaceChildren('खबरें लोड नहीं हुईं। '+error.message+' ',retry);
  }
}

async function saveManualNews(event) {
  event.preventDefault();
  try {
    if (waitForPhoto(fields.manualUpload)) return;
    const uploadedUrl = fields.manualUpload?.files?.[0] ? (await uploadImage(fields.manualUpload.files[0])).url : "";
    const id = isReporter()?"":fields.manualId.value;
    const payload=manualPayload(uploadedUrl);
    payload.editInline=true;
    if(isSuperAdmin() && event.submitter===cbField('approveManual'))payload.status='published';
    const saved = await apiRequest(id ? `/api/manual-news/${id}` : "/api/manual-news", {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(payload),
      loadingMessage: "Manual news save ho raha hai..."
    });
    clearRecovery(fields.manualNewsForm);
    if(isReporter()){
      clearManualForm();
      fields.manualNewsForm.startWriting();
      showStatus("खबर सुपर एडमिन को भेज दी गई है। मंज़ूरी बाकी है।","success");
      showToast("समीक्षा के लिए भेजा गया","success",saved.titleHi||saved.title);
      return;
    }
    refreshInbox();
    if ((saved.status || "draft") === "published") {
      showStatus("Manual news published. Homepage priority is active.", "success");
      showToast("Article published successfully", "success", saved.titleHi || saved.title || "");
      announceNewsSync("published", {
        id: saved._id,
        slug: saved.slug,
        categorySlug: saved.categorySlug,
        districtSlug: saved.districtSlug || saved.city || ""
      });
    } else {
      showSavedOutcome(saved, "Manual news saved.");
    }
    clearManualForm();
    await loadManualNews();
    await loadDashboard();
  } catch (error) {
    showStatus(`Manual news save failed: ${error.message}`);
  }
}

function previewMarkupFromText(text = "",lang="hi") {
  return formatBodyHtml(text,lang);
}

function renderPreviewModalLanguage() {
  if (!previewModalState) {
    return;
  }

  const copy = previewModalState.localized?.[previewLanguage]
    || previewModalState.localized?.hi
    || previewModalState.localized?.en
    || {};

  fields.previewTitle.textContent = copy.title || previewModalState.title || "Preview";
  fields.previewSummary.textContent = copy.summary || previewModalState.summary || "";
  fields.previewBody.innerHTML = copy.bodyHtml || previewModalState.bodyHtml || previewMarkupFromText(previewModalState.bodyText || "");
  fields.previewLanguageButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.previewLang === previewLanguage);
  });
}

function setPreviewLanguage(language = "hi") {
  previewLanguage = language === "en" ? "en" : "hi";
  renderPreviewModalLanguage();
}

function previewMetaMarkup(item = {}) {
  const meta = statusMeta(item.status || "pending");
  const district = item.city ? districtLabelFromValue(item.city)||item.city : "";
  const date = item.publishedAt || item.updatedAt || item.createdAt || item.sourcePublishedAt || "";
  const chips = editorial.unique([
    `${meta.icon ? `${meta.icon} ` : ""}${meta.label}`,
    item.category || item.categoryBadge || item.tag || "",
    district,
    date ? formatDateTime(date) : ""
  ]);

  return chips.length
    ? `<div class="preview-meta">${chips.map((chip) => `<span>${escapeHTML(chip)}</span>`).join("")}</div>`
    : "";
}

function openPreviewModal({ credit="", badge = "PREVIEW", image = "", title = "", summary = "", bodyHtml = "", bodyText = "", localized = null, defaultLanguage = "hi", status = "" }) {
  cbField("previewCredit").textContent=credit;
  cbField("previewCredit").hidden=!image||!credit;
  const meta = statusMeta(status || "pending");
  previewModalState = {
    badge,
    image,
    title,
    summary,
    bodyHtml,
    bodyText,
    localized
  };

  fields.previewBadge.textContent = badge;
  fields.previewBadge.className = status ? `preview-status-${meta.key}` : "";
  fields.previewLanguageSwitch.hidden = !localized;

  if (image) {
    fields.previewImage.onerror = () => {
      cbField("previewCredit").hidden=true;
      fields.previewImage.onerror = null;
      fields.previewImage.src = fallbackImage;
      fields.previewImage.alt = "";
      fields.previewImage.classList.add("is-fallback");
    };
    fields.previewImage.classList.remove("is-fallback");
    fields.previewImage.src = image;
    fields.previewImage.alt = "";
    fields.previewImage.hidden = false;
  } else {
    fields.previewImage.onerror = null;
    fields.previewImage.hidden = true;
  }

  setPreviewLanguage(localized ? defaultLanguage : "hi");
  fields.previewModal.querySelector("article").scrollTop=0;
  fields.previewModal.classList.add("open");
  fields.previewModal.setAttribute("aria-hidden", "false");
}

function previewManualNews() {
  const payload = manualPayload();
  const meta = previewMetaMarkup(payload);
  openPreviewModal({
    credit:payload.imageCredit, badge: payload.category || "MANUAL",
    image: photoForPreview(fields.manualUpload,payload.image) || fallbackImage,
    status: payload.status || "pending",
    localized: {
      hi: {
        title: payload.titleHi || payload.title,
        summary: payload.summaryHi || "",
        bodyHtml: `${meta}${previewMarkupFromText(payload.bodyHi || "")}`
      },
      en: {
        title: payload.titleEn || payload.title,
        summary: payload.summaryEn || "",
        bodyHtml: `${meta}${previewMarkupFromText(payload.bodyEn || payload.bodyHi || "", "en")}`
      }
    }
  });
}

function previewNewsDraft() {
  const badge = fields.newsTag.value.trim() || storyTaxonomy("news").category;
  const status = fields.newsStatus.value || "pending";
  const meta = previewMetaMarkup({
    status,
    ...storyTaxonomy("news")
  });

  openPreviewModal({
    credit:cbField("newsCredit").value, badge,
    image: photoForPreview(fields.newsUpload,fields.newsImage.value.trim()) || fallbackImage,
    status,
    localized: {
      hi: {
        title: fields.newsTitleHi.value.trim() || fields.newsTitle.value.trim(),
        summary: fields.newsSummaryHi.value.trim() || fields.newsSummary.value.trim(),
        bodyHtml: `${meta}${previewMarkupFromText(fields.newsBodyHi.value.trim() || fields.newsBody.value.trim())}`
      },
      en: {
        title: fields.newsTitle.value.trim() || fields.newsTitleHi.value.trim(),
        summary: fields.newsSummary.value.trim() || fields.newsSummaryHi.value.trim(),
        bodyHtml: `${meta}${previewMarkupFromText(fields.newsBody.value.trim() || fields.newsBodyHi.value.trim(), "en")}`
      }
    }
  });
}

function previewAdItem(ad = null) {
  const payload = ad || {
    title: fields.adTitle.value.trim() || "Advertisement",
    position: fields.adPosition.value || "homepage",
    target: fields.adTarget.value || "all",
    image: photoForPreview(fields.adUpload,absolutizeBackendUrl(fields.adImage.value.trim())),
    linkUrl: fields.adLinkUrl.value.trim(),
    adsenseCode: fields.adCode.value.trim(),
    enabled: fields.adEnabled.checked
  };
  const bodyHtml = `
    <strong>Position</strong><p>${escapeHTML(payload.position || "homepage")}</p>
    <strong>Target</strong><p>${escapeHTML(payload.target || "all")}</p>
    ${payload.linkUrl ? `<strong>Link</strong><p>${escapeHTML(payload.linkUrl)}</p>` : ""}
    ${payload.title ? `<strong>Text</strong><p>${escapeHTML(payload.title)}</p>` : ""}
    ${payload.image ? "<p>Banner image preview with text active.</p>" : "<p>Text-only ad preview</p>"}
    ${payload.adsenseCode ? `<strong>Ad Code</strong><pre>${escapeHTML(payload.adsenseCode)}</pre>` : ""}
  `;

  openPreviewModal({
    badge: payload.enabled === false ? "DISABLED AD" : "AD PREVIEW",
    image: payload.image || fallbackImage,
    title: payload.title || "Advertisement",
    summary: payload.linkUrl || "Ad banner preview",
    bodyHtml
  });
}

async function deleteCurrentManualNews() {
  if (!requireSuperAdmin("Manual news delete")) {
    return;
  }
  const id = fields.manualId.value;
  if (!id) return clearManualForm();
  await apiRequest(`/api/manual-news/${id}`, { method: "DELETE" });
  showStatus("Manual news deleted.");
  clearManualForm();
  await loadManualNews();
  await loadDashboard();
}

async function loadSubscribers() {
  if (!fields.subscriberList) return;

  try {
    const result = await apiRequest("/api/push/subscribers", {
      loadingMessage: "Subscribers load ho rahe hain..."
    });
    const items = Array.isArray(result.items) ? result.items : [];
    fields.subscriberList.innerHTML = items.length ? "" : `<div class="news-item"><strong>No subscribers yet.</strong><p>Website par notification subscribe hone ke baad list yaha dikhegi.</p></div>`;
    items.slice(0, 80).forEach((item) => {
      const card = document.createElement("article");
      card.className = "news-item";
      card.innerHTML = `
        <span>${item.active ? "ACTIVE" : "INACTIVE"}</span>
        <strong>${escapeHTML(item.platform || "web")} subscriber</strong>
        <div class="news-item-meta">
          <small>${escapeHTML(item.language || "hi")}</small>
          <small>${escapeHTML(item.district || "all districts")}</small>
          <small>${escapeHTML(formatDateTime(item.updatedAt || item.createdAt))}</small>
        </div>`;
      fields.subscriberList.appendChild(card);
    });

  } catch (error) {
    showStatus(`Subscriber load failed: ${error.message}`);
  }
}

async function sendPushNotification(event) {
  event.preventDefault();

  const payload = {
    title: fields.pushTitle.value.trim(),
    body: fields.pushBody.value.trim(),
    url: fields.pushUrl.value.trim() || "/category/breaking",
    district: fields.pushDistrict.value
  };

  if (!payload.title || !payload.body) {
    showStatus("Notification title aur message dono required hain.");
    return;
  }

  try {
    const result = await apiRequest("/api/push/send", {
      method: "POST",
      body: JSON.stringify(payload),
      loadingMessage: "Notification send ho raha hai..."
    });
    showStatus(result.skipped
      ? `Notification skipped: ${result.reason || "Firebase/subscriber setup pending"}`
      : `Notification sent: ${Number(result.sent || 0)} sent, ${Number(result.failed || 0)} failed.`);
    await loadSubscribers();
    await loadDashboard();
  } catch (error) {
    showStatus(`Notification send failed: ${error.message}`);
  }
}

async function loadSiteSettings() {
  if (!fields.weatherSettings) {
    return;
  }

  try {
    renderSiteSettings(await apiRequest("/api/site-settings"));
  } catch (error) {
    showStatus(`Site settings load failed: ${error.message}`);
  }
}

async function saveSiteSettings() {
  const payload = {
    weather: linesToItems(fields.weatherSettings.value, ([city, temp, condition]) => city ? { city, temp, condition } : null),
    market: linesToItems(fields.marketSettings.value, ([name, value, change]) => name ? { name, value, change } : null),
    videos: linesToItems(fields.videoSettings.value, ([title, url, type, thumbnail]) => title ? { title, url, type, thumbnail } : null),
    ads: {
      header: fields.headerAdCode.value,
      sidebar: fields.sidebarAdCode.value,
      inArticle: fields.articleAdCode.value,
      footer: fields.footerAdCode.value
    },
    notification: {
      enabled: true,
      title: fields.notificationTitle.value,
      description: fields.notificationDescription.value
    }
  };

  try {
    renderSiteSettings(await apiRequest("/api/site-settings", {
      method: "PUT",
      body: JSON.stringify(payload)
    }));
    showStatus("Site settings saved. Refresh homepage to see updates.");
  } catch (error) {
    showStatus(`Site settings save failed: ${error.message}`);
  }
}

let automationView = 0;
function lockAutomation() {
  fields.automationEnabled.disabled = fields.saveAutomation.disabled = true;
  fields.runAutomationNow.disabled = fields.runFailedJobs.disabled = true;
  document.getElementById("aiSwitchLabel").textContent = "AI News जाँच रहे हैं…";
}

async function loadAutomationSettings() {
  const view = ++automationView;
  lockAutomation();
  try {
    const settings = await readPanel("/api/automation");
    if (settings && view === automationView) renderAutomationSettings(settings);
  } catch (error) {
    if (view !== automationView) return;
    document.getElementById("aiSwitchLabel").textContent = "स्थिति उपलब्ध नहीं";
    fields.automationStatus.textContent = error.message + " AI Automation फिर से खोलें।";
  }
}

async function saveAutomationSettings(toggle = false) {
  const enabled = fields.automationEnabled.checked;
  if (toggle && enabled && !confirm("AI News ON करें? हर 30 मिनट में अधिकतम 8 ड्राफ्ट बनेंगे। API शुल्क लग सकता है।")) {
    fields.automationEnabled.checked = false;
    return;
  }
  ++automationView;
  lockAutomation();
  try {
    const settings = await apiRequest("/api/automation", {
      method: "PUT",
      body: JSON.stringify(toggle ? { switchAI: true, enabled } : { query: fields.automationQuery.value.trim() })
    });
    ++automationView;
    renderAutomationSettings(settings);
    if (toggle && settings.enabled !== enabled) throw new Error("बदलाव नहीं हुआ।");
    showStatus(toggle ? (enabled ? "AI News ON" : "AI News OFF") : "खोज सेव हो गई।");
  } catch (error) {
    showStatus("सेव की पुष्टि नहीं हुई। " + error.message);
    await loadAutomationSettings();
  }
}

async function runAutomationNow() {
  if(!confirm("अभी अधिकतम 8 AI खबरें बनाने का प्रयास करें? API शुल्क लग सकता है।"))return;
  fields.runAutomationNow.disabled = true;
  showStatus("Running AI news automation now...");

  try {
    const result = await apiRequest("/api/automation/run", {
      method: "POST",
      body: JSON.stringify({ limit: 8 })
    });

    renderAutomationSettings(result.settings);
    showStatus(`AI automation complete. Fetched ${result.fetched || 0}, generated ${result.generated || 0}, pending ${result.pending || result.created || 0}, duplicates ${result.duplicates || result.skipped || 0}, errors ${result.errors.length}.`);

    if (result.errors.length) {
      setAutomationStatusHTML(`
        <div>
          <strong class="status-warn">Completed with errors</strong>
          <span>${escapeHTML(result.errors.slice(0, 2).map(friendlyErrorMessage).join(" | "))}</span>
        </div>
        <div>
          <strong>Pending ${Number(result.pending || result.created || 0)}</strong>
          <span>Review before publishing</span>
        </div>
        <div>
          <strong>Duplicates ${Number(result.duplicates || result.skipped || 0)}</strong>
          <span>Duplicates prevented</span>
        </div>
        <div>
          <strong>Next run</strong>
          <span>Every 30 minutes when enabled</span>
        </div>
      `);
      renderAutomationLogs(result.settings?.logs || []);
    }

    await loadStateFromApi();
  } catch (error) {
    showStatus(`AI automation failed: ${error.message}`);
    await loadAutomationSettings();
  } finally {
    fields.runAutomationNow.disabled = !fields.automationEnabled.checked;
  }
}

async function runLastFailedJobs() {
  if (!fields.runFailedJobs) {
    return;
  }

  if(!window.confirm("पिछले 12 घंटों की अधिकतम 8 फेल खबरों पर फिर कोशिश करें? API शुल्क लग सकता है। खबरें समीक्षा में रहेंगी।"))return;
  fields.runFailedJobs.disabled = true;
  showStatus("Retrying last failed AI jobs...");

  try {
    const result = await apiRequest("/api/automation/run-failed", {
      method: "POST",
      body: JSON.stringify({ limit: 8 })
    });

    renderAutomationSettings(result.settings);
    showStatus(`Failed jobs retry complete. Generated ${result.generated || 0}, pending ${result.pending || result.created || 0}, errors ${result.errors.length}.`);
    await loadStateFromApi();
  } catch (error) {
    showStatus(`Failed jobs retry failed: ${error.message}`);
    await loadAutomationSettings();
  } finally {
    fields.runFailedJobs.disabled = !fields.automationEnabled.checked;
  }
}

function inferCity(value) {
  const text = String(value || "").toLowerCase();
  const cities = CMS_DISTRICTS.map((district) => district.value).filter(Boolean);

  return cities.find((city) => text.includes(city)) || "";
}

function hasHindiText(value) {
  return /[\u0900-\u097F]/.test(String(value || ""));
}

function isLikelyEnglishCopy(value) {
  const text = String(value || "").trim();
  const latin = (text.match(/[A-Za-z]/g) || []).length;
  const hindi = (text.match(/[\u0900-\u097F]/g) || []).length;
  return latin >= Math.max(6, hindi * 3);
}

function sourceLanguageOfNews(item = {}) {
  return item.language || (hasHindiText(`${item.titleHi || item.title || ""} ${item.summaryHi || item.summary || ""} ${item.bodyHi || item.body || ""}`) ? "hi" : "en");
}

function detectCategory(value) {
  const text = String(value || "").toLowerCase();
  const rules = [
    ["Raipur Promotion", ["raipur promotion", "promotion", "sponsored", "advertorial"]],
    ["Market", ["market", "sensex", "nifty", "stock", "share market"]],
    ["Weather", ["weather", "temperature", "rain", "mausam"]],
    ["Viral Videos", ["viral", "video", "reel", "youtube", "shorts"]],
    ["Local News", ["local", "district", "ward", "nagar"]],
    ["MP Shahdol", ["shahdol", "mp shahdol"]],
    ["World", ["world", "global", "international", "foreign", "desh duniya"]],
    ["Sports", ["ipl", "cricket", "football", "match", "tournament", "sports"]],
    ["Crime", ["murder", "police", "theft", "crime", "arrest"]],
    ["Politics", ["government", "minister", "election", "politics"]],
    ["Entertainment", ["film", "movie", "cinema", "actor", "entertainment"]],
    ["Education", ["education", "school", "college", "exam", "admission"]],
    ["Business", ["business", "startup", "industry", "trade"]],
    ["Agriculture", ["agriculture", "farmer", "crop", "mandi", "farming"]],
    ["Technology", ["technology", "digital", "ai", "app", "tech"]],
    ["Lifestyle", ["lifestyle", "fashion", "food", "travel"]],
    ["Health", ["health", "hospital", "doctor", "medical"]],
    ["Jobs", ["job", "jobs", "recruitment", "vacancy"]],
    ...CMS_DISTRICTS
      .filter((district) => district.value)
      .map((district) => [district.label, [district.value, district.label.toLowerCase()]])
  ];
  const directCategory = CMS_CATEGORIES.find((category) => {
    const categoryText = category.toLowerCase();
    const categorySlug = slugifyAdmin(category).replace(/-/g, " ");
    return text.includes(categoryText) || text.includes(categorySlug);
  });
  const match = rules.find(([, keywords]) => keywords.some((keyword) => text.includes(keyword)));

  return directCategory || (match ? match[0] : "Breaking");
}

function apiToAdminItem(news) {
  const sourceLanguage = sourceLanguageOfNews(news);
  const sourceInfo = {
    sourceCredit: news.sourceCredit,
    sourceName: news.sourceName,
    feedSourceName: news.feedSourceName
  };
  return {
    _id: news._id,
    reviewNotes: news.reviewNotes || "",
    sourceNumbers: news.sourceNumbers, sourceTitle: news.sourceTitle, automated: news.automated,
    sourceUrl: news.sourceUrl || "", imageCredit: news.imageCredit || "",
    tag: news.categoryBadge || news.tag || news.category || "UPDATE",
    category: news.category || news.tag || "UPDATE",
    categorySlug: news.categorySlug || "",
    categoryPage: absolutizeBackendUrl(news.categoryPage || ""),
    categoryBadge: news.categoryBadge || news.tag || news.category || "UPDATE",
    city: news.city || "",
    district: news.district || districtLabelFromValue(news.city) || "",
    districtSlug: news.districtSlug || news.city || "",
    districtPage: absolutizeBackendUrl(news.districtPage || ""),
    image: absolutizeBackendUrl(news.image || "") || fallbackImage,
    sourceImage: absolutizeBackendUrl(news.sourceImage || ""),
    optimizedThumbnail: absolutizeBackendUrl(news.optimizedThumbnail || ""),
    aiThumbnail: absolutizeBackendUrl(news.aiThumbnail || ""),
    thumbnailHash: news.thumbnailHash || "",
    thumbnailStatus: news.thumbnailStatus || "",
    title: stripSourceNameFromText(news.title || "", sourceInfo),
    titleEn: stripSourceNameFromText(news.titleEn || (sourceLanguage === "en" ? news.title || "" : ""), sourceInfo),
    titleHi: stripSourceNameFromText(news.titleHi || (sourceLanguage === "hi" ? news.title || "" : ""), sourceInfo),
    summary: stripSourceNameFromText(news.summary || "", sourceInfo),
    summaryEn: stripSourceNameFromText(news.summaryEn || (sourceLanguage === "en" ? news.summary || "" : ""), sourceInfo),
    summaryHi: stripSourceNameFromText(news.summaryHi || (sourceLanguage === "hi" ? news.summary || "" : ""), sourceInfo),
    body: stripSourceNameFromText(news.body || "", sourceInfo),
    bodyEn: stripSourceNameFromText(news.bodyEn || (sourceLanguage === "en" ? news.body || "" : ""), sourceInfo),
    bodyHi: stripSourceNameFromText(news.bodyHi || (sourceLanguage === "hi" ? news.body || "" : ""), sourceInfo),
    status: news.status || "pending",
    breaking: Boolean(news.breaking),
    featured: Boolean(news.featured),
    trending: Boolean(news.trending),
    language: news.language || "en",
    createdAt: news.createdAt,
    publishedAt: news.publishedAt,
    sourceName: news.sourceName || "",
    feedSourceName: news.feedSourceName || "",
    sourceCredit: news.sourceCredit || news.sourceName || news.feedSourceName || "",
    sourcePublishedAt: news.sourcePublishedAt,
    freshnessScore: news.freshnessScore,
    slug: news.slug || "",
    articleUrl: absolutizeBackendUrl(news.articleUrl || ""),
    translationStatus: news.translationStatus || "",
    translationError: news.translationError || ""
  };
}

function apiToTopStory(news) {
  const sourceLanguage = sourceLanguageOfNews(news);
  return {
    _id: news._id,
    enabled: true,
    kicker: news.category || news.tag || "FEATURED",
    kickerHi: "",
    title: news.title || "",
    titleEn: news.titleEn || (sourceLanguage === "en" ? news.title || "" : ""),
    titleHi: news.titleHi || (sourceLanguage === "hi" ? news.title || "" : ""),
    summary: news.summary || "",
    summaryEn: news.summaryEn || (sourceLanguage === "en" ? news.summary || "" : ""),
    summaryHi: news.summaryHi || (sourceLanguage === "hi" ? news.summary || "" : ""),
    body: news.body || "",
    bodyEn: news.bodyEn || (sourceLanguage === "en" ? news.body || "" : ""),
    bodyHi: news.bodyHi || (sourceLanguage === "hi" ? news.body || "" : ""),
    image: absolutizeBackendUrl(news.image || ""),
    status: news.status || "published",
    breaking: Boolean(news.breaking),
    featured: true,
    trending: Boolean(news.trending),
    language: news.language || "en"
  };
}

function newsPayload(item, overrides = {}) {
  const category = overrides.category || item.category || item.tag || "Breaking";
  const language = sourceLanguageOfNews(item);

  return {
    sourceUrl: item.sourceUrl || "", imageCredit: item.imageCredit || "",
    title: item.title || item.titleEn || item.titleHi || "",
    titleEn: item.titleEn || (language === "en" ? item.title : "") || "",
    summary: item.summary || item.summaryEn || item.summaryHi || "",
    summaryEn: item.summaryEn || (language === "en" ? item.summary : "") || "",
    body: item.body || item.bodyEn || item.bodyHi || item.summary || "",
    bodyEn: item.bodyEn || (language === "en" ? item.body : "") || item.summaryEn || "",
    category,
    city: item.city || "",
    image: item.image || fallbackImage,
    sourceImage: item.sourceImage || "",
    optimizedThumbnail: item.optimizedThumbnail || "",
    aiThumbnail: item.aiThumbnail || "",
    thumbnailHash: item.thumbnailHash || "",
    thumbnailStatus: item.thumbnailStatus || "",
    status: item.status || "pending",
    breaking: Boolean(item.breaking),
    featured: Boolean(item.featured),
    trending: Boolean(item.trending),
    language,
    titleHi: item.titleHi || (language === "hi" ? item.title : "") || "",
    summaryHi: item.summaryHi || (language === "hi" ? item.summary : "") || "",
    bodyHi: item.bodyHi || (language === "hi" ? item.body : "") || "",
    tag: item.categoryBadge || item.tag || category,
    categoryBadge: item.categoryBadge || item.tag || category,
    sourceCredit: item.sourceCredit || item.sourceName || item.feedSourceName || "",
    editInline:item.editInline,
    ...overrides
  };
}

async function loadStateFromApi() {
  if (isReporter()) return;
  try {
    const news = await apiRequest("/api/news?all=true&limit=300");
    const featured = news.find((item) => item.featured && item.status === "published");

    if (featured) {
      state.topStory = apiToTopStory(featured);
    } else if (state.topStory?._id) {
      state.topStory = {enabled:false, title:"", kicker:"BREAKING NEWS"};
    }

    state.news = news.map(apiToAdminItem);
    fillTopStory();
    renderNewsList();
    showStatus("News loaded • "+news.length+" items");
    saveLocalState();
  } catch (error) {
    showStatus(`MongoDB API not connected. Using browser fallback. ${error.message}`);
  }
}

async function publishTopStoryToApi() {
  if (!state.topStory.enabled || !state.topStory.title) {
    return;
  }

  const payload = newsPayload(
    {
      ...state.topStory,
      category: state.topStory.kicker || "FEATURED",
      tag: state.topStory.kicker || "FEATURED",
      breaking: true,
      featured: true
    },
    {
      featured: true,
      breaking: true,
      trending: true,
      status: state.topStory.status || "published",
      language: state.topStory.language || "en"
    }
  );

  const saved = state.topStory._id
    ? await apiRequest(`/api/news/${state.topStory._id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      })
    : await apiRequest("/api/news", {
        method: "POST",
        body: JSON.stringify(payload)
      });

  state.topStory = apiToTopStory(saved);
  fillTopStory();
}

function syncTopStory() {
  state.topStory = {
    _id: state.topStory._id,
    enabled: fields.topEnabled.checked,
    kicker: fields.topKicker.value.trim(),
    kickerHi: fields.topKickerHi.value.trim(),
    title: fields.topTitle.value.trim() || fields.topTitleHi.value.trim(),
    titleHi: fields.topTitleHi.value.trim(),
    summary: fields.topSummary.value.trim(),
    summaryHi: "",
    body: fields.topBody.value.trim(),
    bodyHi: "",
    image: fields.topImage.value.trim(),
    status: state.topStory.status || "published",
    breaking: Boolean(state.topStory.breaking),
    featured: Boolean(state.topStory.featured),
    trending: Boolean(state.topStory.trending),
    language: state.topStory.language || "en"
  };
}

function syncTicker() {
  state.ticker = fields.tickerLines.value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({ en: line, hi: line }));
}

function fillTopStory() {
  fields.topEnabled.checked = Boolean(state.topStory.enabled);
  fields.topKicker.value = state.topStory.kicker || "";
  fields.topKickerHi.value = state.topStory.kickerHi || "";
  fields.topTitle.value = state.topStory.title || "";
  fields.topTitleHi.value = state.topStory.titleHi || "";
  fields.topSummary.value = state.topStory.summary || "";
  fields.topBody.value = state.topStory.body || "";
  fields.topImage.value = state.topStory.image || "";
}

function fillTicker() {
  fields.tickerLines.value = state.ticker.map((item) => item.en || item).join("\n");
}

function clearNewsForm() {
  clearSelection(fields.newsUpload);
  closeNewsEditorPanel();
  fields.editingIndex.value = "";
  fields.newsTag.value = "";
  fields.newsCategory.value = "";
  if (fields.newsCity) fields.newsCity.value = "";
  fields.newsStatus.value = "pending";
  cbField("newsCredit").value="";
  fields.newsImage.value = "";
  fields.newsImage.dataset.original = "";
  if (fields.newsUpload) fields.newsUpload.value = "";
  fields.newsTitle.value = "";
  fields.newsTitleHi.value = "";
  fields.newsSummary.value = "";
  fields.newsSummaryHi.value = "";
  fields.newsBody.value = "";
  fields.newsBodyHi.value = "";
  fields.newsBreaking.checked = false;
  fields.newsFeatured.checked = false;
  fields.newsTrending.checked = false;
  showPublishResult(null);
  setReporterFieldAccess();
}

function fillNewsForm(index) {
  clearSelection(fields.newsUpload);
  const item = state.news[index];

  if (!item) {
    return;
  }

  fields.editingIndex.value = String(index);
  fields.newsTag.value = editorial.placeKey(item.categoryBadge)||String(item.categoryBadge||"").toLowerCase()===String(item.category||"").toLowerCase()?"":item.categoryBadge||"";
  loadTaxonomy("news",item);
  fields.newsStatus.value = item.status || "published";
  cbField("newsCredit").value=item.imageCredit||"";
  fields.newsImage.value = item.sourceImage || item.optimizedThumbnail || item.aiThumbnail || item.image || "";
  fields.newsImage.dataset.original = item.sourceImage || item.optimizedThumbnail || item.aiThumbnail || item.image || "";
  fields.newsTitle.value = item.titleEn || (!item.titleHi ? item.title : "") || "";
  fields.newsTitleHi.value = item.titleHi || "";
  fields.newsSummary.value = item.summaryEn || (!item.summaryHi ? item.summary : "") || "";
  fields.newsSummaryHi.value = item.summaryHi || "";
  fields.newsBody.value = item.bodyEn || (!item.bodyHi ? item.body : "") || "";
  fields.newsBodyHi.value = item.bodyHi || "";
  fields.newsBreaking.checked = Boolean(item.breaking);
  fields.newsFeatured.checked = Boolean(item.featured);
  fields.newsTrending.checked = Boolean(item.trending);
  showPublishResult((item.status || "pending") === "published" ? item : null);
  setReporterFieldAccess();
  openNewsEditorPanel("Edit AI news");
  fields.newsTitleHi.focus();
}

async function saveNewsItem(event) {
  event.preventDefault();
  if (waitForPhoto(fields.newsUpload)) return;
  const submitButton = fields.newsFormSubmit;
  const {category,city}=storyTaxonomy("news");
  const titleInput = fields.newsTitleHi.value.trim() || fields.newsTitle.value.trim();
  const summaryInput = fields.newsSummaryHi.value.trim() || fields.newsSummary.value.trim();
  const bodyInput = fields.newsBodyHi.value.trim() || fields.newsBody.value.trim();
  const sourceLanguage = hasHindiText(`${titleInput} ${summaryInput} ${bodyInput}`) ? "hi" : "en";

  const item = {
    tag: fields.newsTag.value.trim() || category,
    categoryBadge: fields.newsTag.value.trim() || category,
    category,
    city,
    image: fields.newsImage.value.trim() || fallbackImage,
    imageCredit: cbField("newsCredit").value.trim(),
    sourceImage: fields.newsImage.value.trim(),
    title: titleInput,
    titleEn: fields.newsTitle.value.trim(),
    titleHi: fields.newsTitleHi.value.trim(),
    summary: summaryInput,
    summaryEn: fields.newsSummary.value.trim(),
    summaryHi: fields.newsSummaryHi.value.trim(),
    editInline:true,
    body: bodyInput,
    bodyEn: fields.newsBody.value.trim(),
    bodyHi: fields.newsBodyHi.value.trim(),
    status: isReporter() ? "pending" : (fields.newsStatus.value || "pending"),
    breaking: isReporter() ? false : fields.newsBreaking.checked,
    featured: isReporter() ? false : fields.newsFeatured.checked,
    trending: isReporter() ? false : fields.newsTrending.checked,
    language: sourceLanguage
  };

  if (sourceLanguage === "hi") {
    item.titleHi = item.titleHi || item.title;
    item.summaryHi = item.summaryHi || item.summary;
    item.bodyHi = item.bodyHi || item.body;
  }

  const errors = validateNewsEditorItem(item);

  if (errors.length) {
    showStatus(errors[0], "error");
    showToast("Publishing failed. Please try again.", "error", errors[0]);
    return;
  }

  const index = Number(fields.editingIndex.value || -1);
  const existing = Number.isInteger(index) && index >= 0 ? state.news[index] : null;
  const currentImage = fields.newsImage.value.trim();
  const originalImage = fields.newsImage.dataset.original || "";
  const imageChanged = Boolean(currentImage) && currentImage !== originalImage;
  const savingPublished = (item.status || "pending") === "published";
  let savedItem = null;

  setButtonLoading(submitButton, true, savingPublished ? "Publishing..." : "Saving...");
  showStatus(savingPublished ? "Publishing article..." : "Saving news item...", "working");

  try {
    const saved = existing?._id
      ? await apiRequest(`/api/news/${existing._id}`, {
          method: "PUT",
          body: JSON.stringify(newsPayload(
            {
              ...existing,
              ...item,
              ...(imageChanged ? {
                optimizedThumbnail: "",
                aiThumbnail: "",
                thumbnailHash: "",
                thumbnailStatus: ""
              } : {})
            }
          ))
        })
      : await apiRequest("/api/news", {
          method: "POST",
          body: JSON.stringify(newsPayload(item))
        });

    clearRecovery(document.getElementById("newsForm"));
    savedItem = apiToAdminItem(saved);
    savedItem.sourceNumbers ??= existing?.sourceNumbers;

    if (existing) {
      state.news[index] = savedItem;
    } else {
      queueFind.value="";pageNumber=0;
      state.news.unshift(savedItem);
    }

    if ((savedItem.status || "pending") === "published") {
      handlePublishedArticleSuccess(savedItem);
    } else {
      showPublishResult(null);
      showSavedOutcome(savedItem, "News saved to MongoDB.");
      announceNewsSync("saved", {
        id: savedItem._id,
        slug: savedItem.slug,
        categorySlug: savedItem.categorySlug,
        districtSlug: savedItem.districtSlug || savedItem.city || ""
      });
    }
    fields.newsImage.dataset.original = savedItem.sourceImage || savedItem.optimizedThumbnail || savedItem.aiThumbnail || savedItem.image || "";
  } catch (error) {
    showPublishResult(null);
    showStatus(`Not saved: ${error.message}`, "error");
    showToast("Publishing failed. Please try again.", "error", error.message);
    renderNewsList();
    saveLocalState();
    setButtonLoading(submitButton, false);
    return;
  }

  clearNewsForm();
  if ((savedItem?.status || "pending") === "published") {
    showPublishResult(savedItem);
  }
  renderNewsList();
  loadDashboard();
  syncTicker();
  saveLocalState();
  setButtonLoading(submitButton, false);
}

async function deleteNewsItem(index) {
  if (!requireSuperAdmin("News delete")) {
    return;
  }

  const item = state.news[index];

  if (!item) {
    return;
  }

  if (item._id) {
    try {
      await apiRequest(`/api/news/${item._id}`, { method: "DELETE" });
      showStatus("News deleted from MongoDB.");
    } catch (error) {
      showStatus(`MongoDB delete failed. Removed locally only: ${error.message}`);
    }
  }

  state.news.splice(index, 1);
  renderNewsList();
  announceNewsSync("deleted", {
    id: item._id,
    slug: item.slug,
    categorySlug: item.categorySlug,
    districtSlug: item.districtSlug || item.city || ""
  });
  syncTicker();
  saveLocalState();
}

async function updateNewsItem(index, overrides, message, options = {}) {
  const superOnlyKeys = ["status", "featured", "breaking", "trending"];
  const needsSuperAdmin = Object.keys(overrides || {}).some((key) => superOnlyKeys.includes(key));
  if (needsSuperAdmin && !requireSuperAdmin(message || "News status update")) {
    return;
  }

  const item = state.news[index];

  if (!item) {
    return;
  }

  const updatedItem = { ...item, ...overrides };
  const targetStatus = updatedItem.status || item.status || "pending";
  const button = options.button || null;

  setButtonLoading(button, true, targetStatus === "published" ? "Publishing..." : "Updating...");
  showStatus(targetStatus === "published" ? "Publishing article..." : "Updating news status...", "working");

  try {
    const saved = item._id
      ? await apiRequest(targetStatus === "published"
        ? `/api/news/${item._id}/approve`
        : `/api/news/${item._id}`, {
          method: targetStatus === "published" ? "POST" : "PUT",
          body: JSON.stringify(newsPayload(updatedItem, overrides))
        })
      : await apiRequest("/api/news", {
          method: "POST",
          body: JSON.stringify(newsPayload(updatedItem, overrides))
        });

    state.news[index] = {...apiToAdminItem(saved),sourceNumbers:saved.sourceNumbers??item.sourceNumbers};

    if (state.news[index].status==="scheduled") showStatus("Scheduled");
    else if ((state.news[index].status || "pending") === "published") {
      handlePublishedArticleSuccess(state.news[index], message);
    } else {
      showPublishResult(null);
      showSavedOutcome(state.news[index], message);
      announceNewsSync("updated", {
        id: state.news[index]._id,
        slug: state.news[index].slug,
        categorySlug: state.news[index].categorySlug,
        districtSlug: state.news[index].districtSlug || state.news[index].city || ""
      });
    }
  } catch (error) {
    showStatus(error.message, "error");
    if (targetStatus === "published") {
      showToast("Publishing failed. Please try again.", "error", error.message);
    }
  } finally {
    setButtonLoading(button, false);
  }

  renderNewsList();
  loadDashboard();
  saveLocalState();
}

function updateReviewTabs() {
  const counts = state.news.reduce((acc, item) => {
    const status = item.status || "pending";
    acc[status] = (acc[status] || 0) + 1;
    return acc;
  }, {});

  document.getElementById("deskDraftCount").textContent=String(counts.draft||0);
  fields.pendingCount.textContent = String(counts.pending || 0);
  fields.publishedCount.textContent = String(counts.published || 0);
  fields.rejectedCount.textContent = String(counts.rejected || 0);
  fields.reviewTabButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.statusFilter === activeStatusFilter);
  });
}

function setReviewTab(status) {
  pageNumber=0;
  activeStatusFilter = status;
  renderNewsList();
}

function previewNewsItem(index) {
  const item = state.news[index];

  if (!item) {
    return;
  }

  const meta = previewMetaMarkup(item);
  const sourceLine = item.sourceName
    ? `${escapeHTML(item.sourceName)}${item.sourcePublishedAt ? ` - ${escapeHTML(formatDateTime(item.sourcePublishedAt))}` : ""}`
    : "";

  openPreviewModal({
    credit:item.imageCredit, badge: item.categoryBadge || item.tag || item.category || "PREVIEW",
    image: item.image || item.optimizedThumbnail || item.aiThumbnail || item.sourceImage || fallbackImage,
    status: item.status || "pending",
    localized: {
      hi: {
        title: item.titleHi || item.title || "Untitled news",
        summary: item.summaryHi || item.summary || "",
        bodyHtml: `
          ${meta}
          ${sourceLine ? `<strong>स्रोत</strong><p>${sourceLine}</p>` : ""}
          <strong>हिंदी कॉपी</strong>
          ${formatBodyHtml(item.bodyHi || item.summaryHi || item.titleHi || "Enter Hindi copy in the editor.")}
        `
      },
      en: {
        title: item.titleEn || item.title || "Untitled news",
        summary: item.summaryEn || item.summary || "",
        bodyHtml: `
          ${meta}
          ${sourceLine ? `<strong>Source</strong><p>${sourceLine}</p>` : ""}
          <strong>English Copy</strong>
          ${formatBodyHtml(item.bodyEn || item.summaryEn || item.titleEn || "English translation is being prepared.", "en")}
        `
      }
    }
  });
}

function closePreview() {
  fields.previewModal.classList.remove("open");
  fields.previewModal.setAttribute("aria-hidden", "true");
  previewModalState = null;
}

async function autoTranslateCurrentNews(event) {
  const button=event.currentTarget;
  if(!isSuperAdmin()||button.disabled)return;
  const manual=button.id==="manualTranslate";
  const prefix=manual?"manual":"news";
  const nodes=lang=>["Title","Summary","Body"].map(key=>fields[prefix+key+lang]);
  const source=nodes("Hi"),target=nodes(manual?"En":"");
  const snapshot=()=>JSON.stringify([manual?fields.manualId.value:fields.editingIndex.value,...source.concat(target).map(n=>n.value)]);
  const original=snapshot();
  try{
    const [title,summary,raw]=source.map(n=>n.value.trim());
    const body=CBMedia.parse(raw).body;
    if(!title||!/[ऀ-ॿ]/.test(body))return showStatus("पहले हिंदी हेडलाइन और पूरी खबर लिखें।","error");
    const previous=target.map(n=>n.value.trim());
    if(CBMedia.parse(previous[2]).items.length)return showStatus("English बॉडी में मीडिया है। पहले उसे सुरक्षित रखें और हटाएँ।","error");
    if(!confirm("इस खबर के English अनुवाद पर API शुल्क लग सकता है। "+(previous.some(Boolean)?"एडिटर की मौजूदा English कॉपी बदल जाएगी। ":"")+"जारी रखें?"))return;
    button.disabled=true;
    const result=await apiRequest("/api/translate-english",{method:"POST",body:JSON.stringify({title,summary,body,confirmed:true}),loadingMessage:"English अनुवाद हो रहा है…"});
    if(snapshot()!==original)return showStatus("खबर बदल गई है। अनुवाद लागू नहीं किया गया।","error");
    const values=[result.title,result.summary,result.body];
    target.forEach((n,i)=>{n.value=values[i]});
    target.forEach(n=>n.dispatchEvent(new Event("input",{bubbles:true})));
    showStatus("English टैब में अनुवाद जाँचकर Save करें।");
  }catch(e){showStatus(e.message,"error")}
  finally{button.disabled=false}
}

async function runThumbnailAction(action) {
  if(action!=="use-source"&&!confirm("AI फोटो बनाने पर API शुल्क लग सकता है। जारी रखें?"))return;
  const index = Number(fields.editingIndex.value || -1);
  const item = Number.isInteger(index) && index >= 0 ? state.news[index] : null;

  if (!item?._id) {
    showStatus("Save this news first, then use thumbnail tools.");
    return;
  }

  const buttons = [fields.useSourceImage, fields.generateAiThumbnail, fields.regenerateThumbnail].filter(Boolean);
  buttons.forEach((button) => {
    button.disabled = true;
  });
  showStatus(action === "use-source" ? "Creating source image thumbnail..." : "Generating AI thumbnail...");

  try {
    const saved = await apiRequest(`/api/news/${item._id}/thumbnail`, {
      method: "POST",
      body: JSON.stringify({
        action,
        sourceImage: fields.newsImage.value.trim() || item.sourceImage || item.image
      }),
      loadingMessage: action === "use-source" ? "Source image thumbnail ban raha hai..." : "AI thumbnail generate ho raha hai..."
    });
    state.news[index] = {...apiToAdminItem(saved),sourceNumbers:saved.sourceNumbers??item.sourceNumbers};
    fillNewsForm(index);
    renderNewsList();
    showStatus(action === "use-source" ? "Source image thumbnail applied." : "AI thumbnail generated.", "success");
    showToast(action === "use-source" ? "Image updated" : "AI thumbnail ready", "success", state.news[index].titleHi || state.news[index].title || "");
  } catch (error) {
    showStatus(`Thumbnail update failed: ${error.message}`, "error");
    showToast("Thumbnail update failed", "error", error.message);
  } finally {
    buttons.forEach((button) => {
      button.disabled = false;
    });
  }
}

async function bulkApprovePending() {
  if (!requireSuperAdmin("Bulk approve")) {
    return;
  }

  const pending = state.news.filter((item) => (item.status || "pending") === "pending" && item._id);

  if (!pending.length) {
    showStatus("No pending articles to approve.");
    return;
  }

  const confirmed = await panelAsk(`समीक्षा के लिए रखे गए सभी ${pending.length} लेख प्रकाशित करें?`);

  if (!confirmed) {
    return;
  }

  try {
    const result = await apiRequest("/api/news/bulk-approve", {
      method: "POST",
      body: JSON.stringify({ ids: pending.map((item) => item._id) })
    });

    showStatus(`Bulk approved ${result.approved || 0} articles.`);
    showToast("Article published successfully", "success", `${result.approved || 0} article(s) approved.`);
    announceNewsSync("bulk-published", { count: result.approved || 0 });
    await loadStateFromApi();
    await loadAutomationSettings();
    await loadDashboard();
  } catch (error) {
    showStatus(`Bulk approve failed: ${error.message}`);
    showToast("Publishing failed. Please try again.", "error", error.message);
  }
}

function needsReport(n) {
  return !String(n.bodyHi || n.body || '').trim() ||
    window.reportCheck.incomplete(n);
}
function pendingOrder(a,b) {
  return Number(needsReport(a.item))-Number(needsReport(b.item)) ||
    (Date.parse(b.item.createdAt)||0)-(Date.parse(a.item.createdAt)||0);
}

function renderNewsList() {
  fields.newsList.innerHTML = "";
  updateReviewTabs();
  const query=queueFind.value.trim().toLowerCase();
  const matches = state.news
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => (item.status || "pending") === activeStatusFilter)
    .filter(({item:n})=>[n.title,n.titleHi,n.city,n.district,n.sourceName,n.category].join(" ").toLowerCase().includes(query));
  if(activeStatusFilter==="pending") matches.sort(pendingOrder);
  const size=queueSize();
  const pages=Math.max(1,Math.ceil(matches.length/size));
  pageNumber=Math.min(pageNumber,pages-1);
  document.querySelector('#queuePage').textContent=(pageNumber+1)+' / '+pages;
  document.querySelector('#prevPage').disabled=pageNumber===0;
  document.querySelector('#nextPage').disabled=pageNumber>=pages-1;
  const visibleNews=matches.slice(pageNumber*size,(pageNumber+1)*size);

  if (!visibleNews.length) {
    fields.newsList.innerHTML = `<div class="news-item"><strong>No ${escapeHTML(activeStatusFilter)} news found.</strong><p>Items will appear here after AI automation or admin edits.</p></div>`;
    return;
  }

  visibleNews.forEach(({ item, index }) => {
    const row = document.createElement("article");
    row.className = "news-item";
    const status = item.status || "pending";
    const articleLink = status === "published" && item.articleUrl
      ? `<a class="ghost-btn" href="${escapeHTML(item.articleUrl)}" target="_blank" rel="noopener"><i class="fa-solid fa-up-right-from-square"></i> View Article</a>`
      : "";
    const districtLabel = item.district || districtLabelFromValue(item.city) || "";
    const superAdminActions = isSuperAdmin()
      ? `
        <button class="primary-btn" type="button" data-approve="${index}"><i class="fa-solid fa-check"></i> Approve & Publish</button>
        <button class="ghost-btn" type="button" data-pending="${index}"><i class="fa-solid fa-clock"></i> Pending</button>
        <button class="danger-btn" type="button" data-reject="${index}"><i class="fa-solid fa-ban"></i> Reject</button>
        <button class="ghost-btn" type="button" data-breaking="${index}"><i class="fa-solid fa-bolt"></i> Breaking</button>
        <button class="ghost-btn" type="button" data-top="${index}"><i class="fa-solid fa-star"></i> Top</button>
        <button class="ghost-btn" type="button" data-trending="${index}"><i class="fa-solid fa-arrow-trend-up"></i> Trend</button>
        <button class="danger-btn" type="button" data-delete="${index}"><i class="fa-solid fa-trash"></i> Delete</button>
      `
      : `<span class="reporter-note"><i class="fa-solid fa-user-pen"></i> Sent for review</span>`;
    row.innerHTML = `
      <span>${escapeHTML(item.categoryBadge || item.tag || item.category || "UPDATE")}</span>
      <div class="news-item-head">
        <strong>${escapeHTML(item.title || item.titleHi || "Untitled news")}</strong>
        ${statusBadgeMarkup(status)}
      </div>
      <div class="news-item-meta">
        ${statusPillMarkup(status)}
        <small>${escapeHTML(item.category || "Breaking")}</small>
        ${districtLabel ? `<small>${escapeHTML(districtLabel)}</small>` : ""}
        ${item.sourceCredit || item.sourceName ? `<small>SOURCE ${escapeHTML(item.sourceCredit || item.sourceName)}</small>` : ""}
        ${item.thumbnailStatus ? `<small>THUMB ${escapeHTML(item.thumbnailStatus.toUpperCase())}</small>` : ""}
        ${item.sourcePublishedAt ? `<small>RSS ${escapeHTML(formatDateTime(item.sourcePublishedAt))}</small>` : ""}
        ${Number.isFinite(Number(item.freshnessScore)) ? `<small>FRESH ${Number(item.freshnessScore)}</small>` : ""}
        ${item.translationStatus ? `<small>TRANS ${escapeHTML(item.translationStatus.toUpperCase())}</small>` : ""}
        ${item.breaking ? "<small>BREAKING</small>" : ""}
        ${item.trending ? "<small>TRENDING</small>" : ""}
        ${item.featured ? "<small>TOP STORY</small>" : ""}
        ${showViews ? `<small>Views ${Number(item.views || 0)}</small><small>Clicks ${Number(item.clicks || 0)}</small>` : ""}
      </div>
      <p>${escapeHTML(item.summaryHi || item.summary || item.body || "No summary added.")}</p>
      <div class="item-actions">
        <button class="ghost-btn" type="button" data-preview="${index}"><i class="fa-solid fa-eye"></i> Preview</button>
        <button class="ghost-btn" type="button" data-edit="${index}"><i class="fa-solid fa-pen"></i> Edit</button>
        ${articleLink}
        ${superAdminActions}
      </div>
    `;
    if(status==="draft"){
      row.querySelector("[data-approve]")?.remove();
      const note=document.createElement("div");
      note.textContent=(item.automated?"AI • ":"")+(item.reviewNotes||"प्रकाशन से पहले स्रोत, तथ्य और चित्र के अधिकार जाँचें।");
      note.style.cssText="padding:8px 12px;color:#673609;background:#fff4d7;line-height:1.55;grid-column:1/-1";
      row.querySelector(".news-item-head").after(note);
    }
    if(status==="pending"){
      const missing=needsReport(item);
      const info=document.createElement("div");
      info.style.cssText="font-size:12px;font-weight:700;line-height:1.5;color:"+(missing?"#a13913":"#075b51");
      info.textContent=(missing?"रिपोर्ट अधूरी":"समीक्षा करें")+(item.createdAt?" · "+formatDateTime(item.createdAt):"");
      row.querySelector(".news-item-head").before(info);
      const head=row.querySelector(".news-item-head");
      const block=document.createElement("div");
      block.style.minWidth="0";
      info.before(block);
      block.append(info,head);
      if(missing)row.querySelector("[data-approve]")?.remove();
    }
    const actions=row.querySelector('.item-actions');
    if(isReporter())actions.querySelector('[data-edit]')?.remove();
    const more=document.createElement('details');
    more.innerHTML='<summary>Details & actions</summary>';
    more.append(row.querySelector('.news-item-meta'),row.querySelector('p'));
    const extras=document.createElement('div');extras.className='item-actions';
    for(const btn of actions.querySelectorAll('[data-breaking],[data-top],[data-trending],[data-delete],[data-pending]'))extras.append(btn);
    if(status==='pending')extras.querySelector('[data-pending]')?.remove();
    if(status==='published')actions.querySelector('[data-approve]')?.remove();
    if(status==='rejected')actions.querySelector('[data-reject]')?.remove();
    if(status==="published")shareActions(extras,item);
    more.append(extras);row.append(more);
    fields.newsList.appendChild(row);
  });
}

async function resetAll() {
  if (!requireSuperAdmin("Reset")) {
    return;
  }

  const confirmed = await panelAsk("इस ब्राउज़र से सभी एडमिन अपडेट हटाएँ?");

  if (!confirmed) {
    return;
  }

  const idsToDelete = [
    state.topStory._id,
    ...state.news.map((item) => item._id)
  ].filter(Boolean);

  await Promise.allSettled(
    idsToDelete.map((id) => apiRequest(`/api/news/${id}`, { method: "DELETE" }))
  );

  localStorage.removeItem(ADMIN_STORAGE_KEY);
  state.topStory = {
    enabled: false,
    kicker: "BREAKING NEWS",
    kickerHi: "",
    title: "",
    titleHi: "",
    summary: "",
    summaryHi: "",
    body: "",
    bodyHi: "",
    image: "",
    status: "published",
    breaking: false,
    featured: false,
    trending: false,
    language: "en"
  };
  state.ticker = [];
  state.news = [];
  fillTopStory();
  fillTicker();
  clearNewsForm();
  renderNewsList();
  showStatus("Reset complete. Refresh index.html to remove admin updates.");
}

async function clearAllPosts() {
  if (!requireSuperAdmin("Delete all posts")) {
    return;
  }

  const confirmed = await panelAsk("MongoDB से सभी AI और मैनुअल खबरें व उनके आँकड़े स्थायी रूप से हटाएँ? इसमें प्रकाशित, लंबित और अस्वीकृत खबरें भी शामिल हैं। यह कार्रवाई वापस नहीं हो सकती।");

  if (!confirmed) {
    return;
  }

  try {
    const result = await apiRequest("/api/admin/clear-posts", {
      method: "POST",
      body: JSON.stringify({ confirm: true }),
      loadingMessage: "Sabhi posts delete ho rahe hain..."
    });

    clearDeskCopies();
    state.topStory = {
      enabled: false,
      kicker: "BREAKING NEWS",
      kickerHi: "",
      title: "",
      titleHi: "",
      summary: "",
      summaryHi: "",
      body: "",
      bodyHi: "",
      image: "",
      status: "published",
      breaking: false,
      featured: false,
      trending: false,
      language: "en"
    };
    state.ticker = [];
    state.news = [];
    state.manualNews = [];
    fillTopStory();
    fillTicker();
    clearNewsForm();
    clearManualForm();
    renderNewsList();
    renderManualNews();
    updateReviewTabs();
    saveLocalState();
    await loadDashboard();
    showStatus(`All posts removed. AI ${result.deletedAi || 0}, manual ${result.deletedManual || 0}.`, "success");
    showToast("All posts removed", "success", `AI ${result.deletedAi || 0}, manual ${result.deletedManual || 0}`);
    announceNewsSync("cleared", { deletedAi: result.deletedAi || 0, deletedManual: result.deletedManual || 0 });
  } catch (error) {
    showStatus(`All posts delete failed: ${error.message}`, "error");
  }
}

function bindEvents() {
  fields.previewLanguageButtons.forEach((button) => {
    if (button.dataset.previewLang === "hi") {
      button.textContent = "हिंदी";
    }
  });

  function selectLogin(mode){
    const report=mode==="report";
    fields.loginForm.dataset.mode=mode;
    fields.loginForm.querySelectorAll('[data-login]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.login===mode)));
    cbField('loginIdLabel').textContent=report?'Reporter ID':'Admin ID';
    fields.loginForm.querySelector('[type=submit]').textContent=report?'Open Manual CMS':'Open Admin Panel';
    fields.loginForm.querySelector('.login-hint').textContent=report?'खबर भेजने के लिए अपनी रिपोर्टर ID डालें।':'एडमिन ID से लॉगिन करें।';
    fields.loginError.textContent='';
    cbField('otpLabel').hidden=true;
    cbField('loginOtp').value='';
  }
  selectLogin(new URLSearchParams(location.search).get('login')==='report'?'report':'admin');
  fields.loginForm.querySelectorAll('[data-login]').forEach(btn=>btn.onclick=()=>{
    if(btn.dataset.login===fields.loginForm.dataset.mode)return;
    fields.loginUsername.value=fields.loginPassword.value='';
    selectLogin(btn.dataset.login);
    const url=new URL(location.href);
    url.searchParams.set('login',btn.dataset.login);
    history.replaceState(null,'',url);
    fields.loginUsername.focus();
  });
  fields.loginForm.addEventListener("submit", handleLogin);
  fields.logoutAdmin.addEventListener("click", logoutAdmin);
  fields.refreshDashboard?.addEventListener("click", loadDashboard);
  document.getElementById("publishAll").addEventListener("click", publishState);
  document.getElementById("resetAll").addEventListener("click", resetAll);
  fields.clearAllPosts?.addEventListener("click", clearAllPosts);
  document.getElementById("addNews").addEventListener("click", () => {
    clearNewsForm();
    openNewsEditorPanel("Add AI news");
  });
  document.getElementById("clearNewsForm").addEventListener("click", clearNewsForm);
  fields.closeNewsEditor?.addEventListener("click", clearNewsForm);
  document.getElementById("newsForm").addEventListener("submit", saveNewsItem);
  fields.newsUpload?.addEventListener("change", () => uploadAndFill(fields.newsUpload, fields.newsImage, "News image"));
  fields.previewNewsDraft?.addEventListener("click", previewNewsDraft);
  document.getElementById("manualTranslate").addEventListener("click",autoTranslateCurrentNews);
  fields.autoTranslateNews.addEventListener("click", autoTranslateCurrentNews);
  fields.useSourceImage?.addEventListener("click", () => runThumbnailAction("use-source"));
  fields.generateAiThumbnail?.addEventListener("click", () => runThumbnailAction("generate-ai"));
  fields.regenerateThumbnail?.addEventListener("click", () => runThumbnailAction("regenerate-ai"));
  fields.saveAutomation.addEventListener("click", () => saveAutomationSettings());
  fields.automationEnabled.addEventListener("change", () => saveAutomationSettings(true));
  fields.runAutomationNow.addEventListener("click", runAutomationNow);
  fields.runFailedJobs?.addEventListener("click", runLastFailedJobs);
  fields.saveSiteSettings?.addEventListener("click", saveSiteSettings);
  fields.adForm?.addEventListener("submit", saveAd);
  fields.adUpload?.addEventListener("change", () => uploadAndFill(fields.adUpload, fields.adImage, "Ad banner"));
  fields.previewAd?.addEventListener("click", () => previewAdItem());
  fields.clearAdForm?.addEventListener("click", clearAdForm);
  fields.deleteAd?.addEventListener("click", deleteCurrentAd);
  fields.manualNewsForm?.addEventListener("submit", saveManualNews);
  fields.manualUpload?.addEventListener("change", () => uploadAndFill(fields.manualUpload, fields.manualImage, "Thumbnail"));
  fields.clearManualForm?.addEventListener("click", clearManualForm);
  fields.previewManual?.addEventListener("click", previewManualNews);
  fields.deleteManual?.addEventListener("click", deleteCurrentManualNews);
  fields.pushForm?.addEventListener("submit", sendPushNotification);
  fields.loadSubscribers?.addEventListener("click", loadSubscribers);
  fields.manualSlug.addEventListener("input",()=>fields.manualSlug.dataset.custom=fields.manualSlug.value?"edited":"");
  fields.manualSlug.addEventListener("blur",()=>{
    if(fields.manualSlug.dataset.custom==="edited")fields.manualSlug.value=editorial.slug(fields.manualSlug.value);
  });
  for(const title of [fields.manualTitleHi,fields.manualTitleEn]) title.addEventListener("input",()=>{
    if(!fields.manualSlug.dataset.custom)fields.manualSlug.value=editorial.slug(fields.manualTitleEn.value.trim()||fields.manualTitleHi.value);
  });
  fields.bulkApprovePending.addEventListener("click", bulkApprovePending);
  fields.closePreview.addEventListener("click", closePreview);
  fields.previewLanguageButtons.forEach((button) => {
    button.addEventListener("click", () => setPreviewLanguage(button.dataset.previewLang));
  });
  fields.previewModal.addEventListener("click", (event) => {
    if (event.target === fields.previewModal) {
      closePreview();
    }
  });
  document.addEventListener("keydown", (event) => {
    if(event.key==="Escape"){
      if(document.querySelector("dialog[open]"))return;
      if(fields.previewModal.classList.contains("open"))return closePreview();
    }
    if (event.key === "Escape" && document.body.classList.contains("news-editor-modal-open")) {
      clearNewsForm();
    }
  });
  fields.reviewTabButtons.forEach((button) => {
    button.addEventListener("click", () => setReviewTab(button.dataset.statusFilter));
  });

  fields.publishResult?.addEventListener("click", (event) => {
    const editButton = event.target.closest("[data-publish-result-edit]");
    if (!editButton) {
      return;
    }

    const index = state.news.findIndex((item) => item._id === editButton.dataset.publishResultEdit);
    if (index >= 0) {
      fillNewsForm(index);
    }
  });

  fields.newsList.addEventListener("click", (event) => {
    const previewButton = event.target.closest("[data-preview]");
    const editButton = event.target.closest("[data-edit]");
    const deleteButton = event.target.closest("[data-delete]");
    const approveButton = event.target.closest("[data-approve]");
    const pendingButton = event.target.closest("[data-pending]");
    const rejectButton = event.target.closest("[data-reject]");
    const breakingButton = event.target.closest("[data-breaking]");
    const topButton = event.target.closest("[data-top]");
    const trendingButton = event.target.closest("[data-trending]");

    if (previewButton) {
      previewNewsItem(Number(previewButton.dataset.preview));
    }

    if (editButton) {
      fillNewsForm(Number(editButton.dataset.edit));
    }

    if (approveButton) {
      updateNewsItem(Number(approveButton.dataset.approve), { status: "published" }, "News approved and published.", { button: approveButton });
    }

    if (pendingButton) {
      updateNewsItem(Number(pendingButton.dataset.pending), { status: "pending" }, "News moved to pending.", { button: pendingButton });
    }

    if (rejectButton) {
      updateNewsItem(Number(rejectButton.dataset.reject), { status: "rejected", featured: false, breaking: false, trending: false }, "News rejected.", { button: rejectButton });
    }

    if (breakingButton) {
      const index = Number(breakingButton.dataset.breaking);
      const item = state.news[index];
      updateNewsItem(index, { breaking: !item.breaking, category: item.breaking ? item.category : item.category || "Breaking" }, "Breaking flag updated.", { button: breakingButton });
    }

    if (topButton) {
      updateNewsItem(Number(topButton.dataset.top), { featured: true, trending: true, status: "published" }, "Top story set.", { button: topButton });
    }

    if (trendingButton) {
      const index = Number(trendingButton.dataset.trending);
      const item = state.news[index];
      updateNewsItem(index, { trending: !item.trending }, "Trending flag updated.", { button: trendingButton });
    }

    if (deleteButton) {
      deleteNewsItem(Number(deleteButton.dataset.delete));
    }
  });

  fields.adList?.addEventListener("click", async (event) => {
    const editButton = event.target.closest("[data-ad-edit]");
    const previewButton = event.target.closest("[data-ad-preview]");
    const deleteButton = event.target.closest("[data-ad-delete]");

    if (editButton) {
      const ad = state.ads.find((item) => item._id === editButton.dataset.adEdit);
      if (ad) fillAdForm(ad);
    }

    if (previewButton) {
      const ad = state.ads.find((item) => item._id === previewButton.dataset.adPreview);
      if (ad) previewAdItem(ad);
    }

    if (deleteButton) {
      if (!requireSuperAdmin("Ad delete")) {
        return;
      }
      await apiRequest(`/api/ads/${deleteButton.dataset.adDelete}`, { method: "DELETE" });
      showStatus("Ad deleted.");
      await loadAds();
    }
  });

  fields.manualNewsList?.addEventListener("click", async (event) => {
    const previewButton = event.target.closest("[data-manual-preview]");
    const editButton = event.target.closest("[data-manual-edit]");
    const deleteButton = event.target.closest("[data-manual-delete]");

    if (previewButton) {
      const item = state.manualNews.find((news) => news._id === previewButton.dataset.manualPreview);
      if (item) {
        fillManualForm(item);
        previewManualNews();
      }
    }

    if (editButton) {
      const item = state.manualNews.find((news) => news._id === editButton.dataset.manualEdit);
      if (item) fillManualForm(item);
    }

    if (deleteButton) {
      if (!requireSuperAdmin("Manual news delete")) {
        return;
      }
      await apiRequest(`/api/manual-news/${deleteButton.dataset.manualDelete}`, { method: "DELETE" });
      showStatus("Manual news deleted.");
      await loadManualNews();
    }
  });
}

// Keep actual input elements mounted across views so files and draft text survive.
function organizeForm(id,groups){
  const form=document.getElementById(id);
  const grid=form.querySelector('.form-grid');
  const tabs=document.createElement('div');
  tabs.className='field-tabs';grid.before(tabs);
  const sections=Object.entries(groups).map(([label,selector])=>{
    const nodes=[...form.querySelectorAll(selector)];
    const button=document.createElement('button');
    button.type='button';button.textContent=label;tabs.append(button);
    return {nodes,button};
  });
  function choose(i){
    sections.forEach(({nodes,button},j)=>{
      for(const node of nodes)node.hidden=i!==j;
      button.setAttribute('aria-pressed',String(i===j));
    });
    form.scrollTop=0;
  }
  sections.forEach(({button,nodes},i)=>{
    button.onclick=()=>choose(i);
    for(const node of nodes)node.addEventListener('invalid',()=>choose(i),true);
  });
  form.startWriting=()=>choose(0);
  choose(0);
}
organizeForm('siteSettings',{
 'Content':'.form-grid>label:has(#weatherSettings,#marketSettings,#videoSettings)',
 'Ad slots':'.form-grid>label:has(#headerAdCode,#sidebarAdCode,#articleAdCode,#footerAdCode)',
 'Alerts':'.form-grid>label:has(#notificationTitle,#notificationDescription)'
});
organizeForm('topStory',{
 'Story':'.form-grid>label:has(#topTitle,#topTitleHi,#topBody,#topSummary)',
 'Image & tags':'.form-grid>label:has(#topKicker,#topKickerHi,#topImage)'
});
organizeForm('newsForm',{
 'हिंदी':'.form-grid>label:has(#newsTitleHi,#newsSummaryHi,#newsBodyHi)',
 'English':'.form-grid>label:has(#newsTitle,#newsSummary,#newsBody)',
 'Photo':'.stock-tools,.thumbnail-tools,.form-grid>label:has(#newsCredit,#newsImage,#newsUpload)',
 'Settings':'.form-grid>label:has(#newsTag,#newsCategory,#newsCity),.inline-checks'
});
organizeForm('manualNewsForm',{
 'हिंदी':'.form-grid>label:has(#manualAuthor,#manualSourceCredit,#manualTitleHi,#manualSummaryHi,#manualBodyHi)',
 'English':'.form-grid>label:has(#manualTitleEn,#manualSummaryEn,#manualBodyEn)',
 'Photo & SEO':'.form-grid>label:has(#manualCredit,#manualImage,#manualUpload,#manualSlug,#manualMetaTitle,#manualMetaDescription)',
 'Settings':'.form-grid>label:has(#manualCategory,#manualCity),.inline-checks'
});
const adGrid=document.querySelector('#adForm .form-grid');
adGrid.append(...document.querySelectorAll('#adForm>label'));
organizeForm('adForm',{
 'Campaign':'.form-grid>label:has(#adTitle,#adPosition,#adTarget,#adEnabled,#adLinkUrl)',
 'Banner':'.form-grid>label:has(#adImage,#adUpload,#adCode)',
 'Billing':'.form-grid>label:has(#clientName,#fee,#paid,#startDay,#endDay)'
});
for(const id of ['manualCms','adManager']){
  const section=document.getElementById(id),form=section.querySelector('.editor-layout form'),list=section.querySelector('.news-list');
  const toggle=document.createElement('button');toggle.className='ghost-btn';
  if(id==='manualCms')toggle.classList.add('manual-list-toggle');
  section.querySelector('.panel-head').append(toggle);
  const view=listing=>{
    form.hidden=listing;list.hidden=!listing;toggle.textContent=listing?'Editor':'List';
    section.querySelector('.editor-layout').classList.toggle('listing',listing);
  };
  toggle.onclick=()=>view(!form.hidden);
  section.querySelector('.panel-head button').addEventListener('click',()=>{view(false);form.startWriting()});
  list.addEventListener('click',e=>{
    if(e.target.closest('[data-ad-edit],[data-manual-edit]')){view(false);form.startWriting()}
  });
  view(false);
}

const picker=document.querySelector('#panelPicker');
const queueFind=document.querySelector('#queueFind');
const queueSize=()=>innerWidth<=760?4:innerWidth<=1000?3:innerHeight<800?4:6;
let previousSize=queueSize(),pageNumber=0;
window.addEventListener('resize',()=>{
  const next=queueSize();
  if(next===previousSize)return;
  pageNumber=Math.floor(pageNumber*previousSize/next);
  previousSize=next;
  if(!document.body.classList.contains('locked'))renderNewsList();
});
queueFind.oninput=()=>{pageNumber=0;renderNewsList()};
document.querySelector('#prevPage').onclick=()=>{pageNumber=Math.max(0,pageNumber-1);renderNewsList()};
document.querySelector('#nextPage').onclick=()=>{pageNumber++;renderNewsList()};
const toggleViewsBtn=document.querySelector('#toggleViews');
toggleViewsBtn.setAttribute('aria-pressed',String(showViews));
toggleViewsBtn.classList.toggle('active',showViews);
toggleViewsBtn.onclick=()=>{
  showViews=!showViews;
  localStorage.setItem('cb-admin-show-views',showViews?'1':'0');
  toggleViewsBtn.setAttribute('aria-pressed',String(showViews));
  toggleViewsBtn.classList.toggle('active',showViews);
  renderNewsList();
  renderManualNews();
};
document.querySelector('#saveNotes').onclick=()=>{syncTicker();saveLocalState('इस टैब में नोट्स सेव हुए।')};
async function refreshInbox(){
  if(!isSuperAdmin())return;
  const list=cbField('reporterRows');
  try{
    const rows=await readPanel('/api/manual-news?reporterQueue=1');
    if(!rows)return;
    cbField('inboxCount').textContent=rows.length?(rows.length===50?'50+':rows.length):'';
    list.textContent=rows.length?'':'अभी कोई खबर समीक्षा के लिए बाकी नहीं है।';
    for(const item of rows){
      const card=document.createElement('article');card.className='news-item';
      const title=document.createElement('strong');title.textContent=item.titleHi||item.title;
      const by=document.createElement('p');by.textContent=[item.submittedBy,item.category,formatDateTime(item.createdAt)].filter(Boolean).join(' · ');
      const edit=document.createElement('button');edit.type='button';edit.className='primary-btn';edit.textContent='समीक्षा करें';
      edit.onclick=async()=>{
        if((fields.manualTitleHi.value||fields.manualBodyHi.value)&&!await panelAsk('एडिटर की मौजूदा सामग्री की जगह यह खबर खोलें?'))return;
        document.querySelector('a[href="#manualCms"]').click();
        cbField('clearManualForm').click();
        fillManualForm(item);
        showStatus('रिपोर्टर • '+item.submittedBy+' | खबर जाँचकर Approve & Publish दबाएँ।');
      };
      card.append(title,by,edit);list.append(card);
    }
  }catch(e){list.textContent=e.message}
}
cbField('reloadInbox').onclick=refreshInbox;
function switchPanel(){
  if(document.body.classList.contains('locked'))return;
  const links=Array.from(document.querySelectorAll('.admin-sidebar nav a')).filter(a=>!a.hidden);
  const selected=links.find(a=>a.hash&&a.hash===location.hash)||links.find(a=>a.hash===(isReporter()?'#manualCms':'#dashboardPanel'));
  if(!selected)return;
  picker.replaceChildren(...links.map(a=>new Option(a.textContent.trim(),a.getAttribute('href'))));
  picker.value=selected.hash;
  if(isSuperAdmin()){
    switch(selected.hash){
      case '#dashboardPanel': loadDashboard(); refreshInbox(); break;
      case '#reporterInbox': refreshInbox(); break;
      case '#manualCms': loadManualNews(); break;
      case '#adManager': loadAds(); break;
      case '#notificationPanel': loadSubscribers(); break;
      case '#siteSettings': loadSiteSettings(); break;
      case '#automationPanel': loadAutomationSettings(); break;
      case '#newsEditor':
      case '#topStory': loadStateFromApi(); break;
    }
  }
  const reportsOpen=isSuperAdmin() && selected.hash==='#reportAccess';
  cbField('marketingTeam').open=reportsOpen;
  if(!reportsOpen){
    cbField('marketingReport').open=false;
    cbField('marketingCreate').reset();
  }
  for(const a of links)a.setAttribute('aria-current',a===selected?'page':'false');
  for(const panel of document.querySelectorAll('.admin-main>.panel'))panel.hidden='#'+panel.id!==selected.hash;
  document.querySelector('.desk-tools').open=false;
  closeNewsEditorPanel();
  window.scrollTo(0,0);

  if(selected.hash==='#ticker'){
    const list=document.querySelector('#liveHeadlines');
    fetch('/updates.json').then(r=>r.json()).then(rows=>list.replaceChildren(...rows.map(n=>{
      const li=document.createElement('li');li.textContent=n.titleHi||n.title;return li;
    }))).catch(()=>list.textContent='Feed unavailable');
  }
}
picker.onchange=()=>location.href=picker.value;
window.addEventListener('hashchange',switchPanel);
document.querySelector('.admin-sidebar nav').onclick=e=>{
  const link=e.target.closest('a');
  if(link?.hash){e.preventDefault();history.pushState(null,'',link.hash);switchPanel()}
};

populateCmsTaxonomy();
setupTaxonomy("manual");setupTaxonomy("news");
bindEvents();
setAccess(false);
try {
  if(sessionStorage.getItem("cb-expired")){
    sessionStorage.removeItem("cb-expired");
    fields.loginError.textContent="सेशन समाप्त हो गया। फिर लॉगिन करें।";
  }
} catch {}
startPanel().catch(error=>{
  setAccess(false);
  if(error.message===panelUnavailable || error instanceof TypeError)fields.loginError.textContent=panelUnavailable;
});

function readableDevice(ua){
  ua=String(ua||'');
  const os=/windows/i.test(ua)?'Windows':/android/i.test(ua)?'Android':/iphone|ipad/i.test(ua)?'iPhone/iPad':/mac os/i.test(ua)?'Mac':/linux/i.test(ua)?'Linux':'';
  const browser=/edg\//i.test(ua)?'Edge':/opr\/|opera/i.test(ua)?'Opera':/chrome\//i.test(ua)?'Chrome':/firefox\//i.test(ua)?'Firefox':/safari\//i.test(ua)?'Safari':'';
  return [browser,os].filter(Boolean).join(' · ')||'अज्ञात डिवाइस';
}
document.getElementById('historyBtn').onclick=async()=>{
  try{
    const rows=await apiRequest('/api/login-history');
    const d=document.createElement('dialog');
    d.className='cb-modal';
    d.innerHTML='<button type="button">बंद करें</button><h2>लॉगिन और सुरक्षा अलर्ट</h2>';
    d.querySelector('button').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    const help=document.createElement('p');
    help.className='security-help';
    help.textContent='हाल की 200 एंट्री • समय IST • नेटवर्क और स्थान अनुमानित हैं। VPN या प्रॉक्सी से बदल सकते हैं।';
    const filter=document.createElement('input');
    filter.type='search';filter.placeholder='ID, IP, डिवाइस या स्थान खोजें';
    filter.className='security-filter';
    addSecurityControls(d);
    const log=document.createElement('div');
    log.className='security-log';
    d.append(help,filter,log);
    const stamp=t=>new Date(t).toLocaleString('hi-IN',{timeZone:'Asia/Kolkata'});
    for(const row of rows){
      const card=document.createElement('section');
      card.className='security-entry';
      const danger=row.event&&row.event!=='success';
      if(danger)card.dataset.tone='danger';
      card.append(Object.assign(document.createElement('span'),{className:'security-entry-dot'}));
      const body=document.createElement('div');
      body.className='security-entry-body';
      const title=document.createElement('strong');
      title.className='security-entry-title';
      const event=({invalid:'गलत ID या लॉगिन विकल्प',blocked:'लॉक के दौरान प्रयास',locked:'6 घंटे लॉक',limited:'बहुत अधिक प्रयास',failed:'लॉगिन असफल',otp:'OTP जाँच',enabled:'2FA चालू',disabled:'2FA बंद',revoked:'सभी डिवाइस से लॉगआउट'})[row.event]||(row.twoFactor?'सफल • 2FA':'सफल');
      title.textContent=[row.username,row.role,event,row.newDevice&&"नया ब्राउज़र",row.recovered&&"रिकवरी कोड",row.count && row.count+'/3'].filter(Boolean).join(' · ');
      body.append(title);
      const meta=document.createElement('div');
      meta.className='security-entry-meta';
      const mail=({pending:'भेजा जा रहा है',accepted:'मेल सेवा ने स्वीकार किया',failed:'भेजने में त्रुटि',unconfigured:'मेल सेवा कॉन्फ़िगर नहीं है'})[row.mail];
      for(const value of [stamp(row.at),row.until&&'लॉक समाप्ति • '+stamp(row.until),row.ip&&'IP • '+row.ip,row.place,readableDevice(row.device),mail&&'ईमेल • '+mail]){
        if(!value)continue;
        const span=document.createElement('span');span.textContent=value;meta.append(span);
      }
      body.append(meta);
      card.append(body);
      log.append(card);
    }
    filter.oninput=()=>log.querySelectorAll('section').forEach(card=>card.hidden=!card.textContent.toLowerCase().includes(filter.value.trim().toLowerCase()));
    if(!rows.length){const empty=document.createElement('p');empty.className='cb-empty';empty.innerHTML='<i class="fa-solid fa-shield-halved" aria-hidden="true"></i>अभी कोई रिकॉर्ड नहीं है।';d.append(empty);}
    document.body.append(d);panelHeader(d);d.showModal();
  }catch(e){showStatus(e.message,'error')}
};

// Reuse uploaded files without loading the full archive into the editor.
for(const prefix of ['news','manual','ad']){
  const file=document.getElementById(prefix+'Upload');
  const field=document.getElementById(prefix+'Image');
  field.addEventListener('input',()=>{
    const photo=selectedPhotos.get(file);
    if(photo && field.value!==photo.url)clearSelection(file);
  });
  const picker=document.createElement('button');
  picker.type='button';picker.className='ghost-btn';
  picker.textContent='Media Library';
  picker.dataset.superadminOnly='';
  file.parentElement.append(picker);
  picker.onclick=async event=>{
    event.preventDefault();
    const dialog=document.createElement('dialog');
    dialog.className='cb-modal';
    dialog.innerHTML='<button type="button">बंद करें</button> <b>Media Library</b><p>फोटो के उपयोग की अनुमति जाँचें।</p><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(115px,1fr));gap:8px"></div><button>‹ पिछला</button> <button>अगला ›</button>';
    document.body.append(dialog);
    const [close,prev,next]=dialog.querySelectorAll('button'),grid=dialog.querySelector('div');
    close.onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.remove();
    let page=0;
    async function load(){
      next.disabled=prev.disabled=true;
      grid.textContent='लोड हो रहा है…';
      try{
        const data=await apiRequest('/api/editor/media?page='+page);
        grid.textContent=data.items.length?'':'कोई फोटो नहीं है।';
        for(const item of data.items){
          const tile=document.createElement('button'),img=new Image();
          img.src=item.url;img.alt=item.name;img.loading='lazy';
          img.style.cssText='width:100%;height:80px;object-fit:contain;display:block';
          tile.style.cssText='background:#eef3fb;overflow-wrap:anywhere;font-size:12px';
          tile.append(img,String(item.name).slice(0,30));
          tile.onclick=()=>{
            clearSelection(file);
            field.value=new URL(item.url,location.origin).href;
            field.dispatchEvent(new Event('input',{bubbles:true}));
            dialog.close();
            showStatus('फोटो चुनी गई। Preview देखकर Save करें।','success');
          };
          grid.append(tile);
        }
        prev.disabled=!page;next.disabled=!data.more;
      }catch(e){grid.textContent=e.message}
    }
    prev.onclick=()=>{page--;load()};
    next.onclick=()=>{page++;load()};
    panelHeader(dialog,'मीडिया लाइब्रेरी');dialog.showModal();load();
  };
}

// Recovery is tab-local and never submits or changes publication status.
function recoveryKey(form){
  const id=form===fields.manualNewsForm?fields.manualId.value:state.news[Number(fields.editingIndex.value||-1)]?._id;
  return ['cb-recovery',currentAdminUser?.username,form.id,id||'new'].join(':');
}
function clearRecovery(form){try{sessionStorage.removeItem(recoveryKey(form))}catch{}}
for(const form of [fields.manualNewsForm,document.getElementById('newsForm')]){
  const recover=document.createElement('button');
  recover.type='button';recover.className='ghost-btn';recover.textContent='Recover';
  recover.title='इसी टैब में सेव हुई आखिरी कॉपी वापस लाएँ';
  form.querySelector('.form-actions').prepend(recover);
  const controls=()=>Array.from(form.querySelectorAll('textarea,input[type=text],input[type=url]')).filter(x=>x.id);
  form.addEventListener('input',()=>{
    if(!currentAdminUser)return;
    try{
      const data=Object.fromEntries(controls().filter(x=>!x.value.startsWith('data:')).map(x=>[x.id,x.value]));
      sessionStorage.setItem(recoveryKey(form),JSON.stringify(data));
    }catch{showStatus('ब्राउज़र में कॉपी सेव नहीं हुई। Save दबाएँ।','error')}
  });
  recover.onclick=async()=>{
    try{
      const data=JSON.parse(sessionStorage.getItem(recoveryKey(form))||'null');
      if(!data)return showStatus('इस खबर की कॉपी इस टैब में नहीं है।');
      if(!await panelAsk('इस टैब में सेव हुई कॉपी से मौजूदा टेक्स्ट बदलें?'))return;
      for(const x of controls())if(typeof data[x.id]==='string')x.value=data[x.id];
      showStatus('कॉपी वापस मिली। जाँचकर Save करें।','success');
    }catch{showStatus('कॉपी नहीं मिल सकी।','error')}
  };
}

function deskStatus(user){
  const menu=document.querySelector('.desk-tools');
  const note=document.getElementById('backupNote');
  if(!menu||!note||user?.role!=='superadmin')return;
  const key='kb24-backup-confirmed';
  function refresh(){
    let last=0;
    try{last=Number(localStorage.getItem(key))}catch{}
    const due=!last||Date.now()-last>=7*86400000;
    menu.querySelector('summary').textContent=due?'More • Backup':'More';
    note.textContent=(user.twoFactor?'2FA चालू':'2FA बंद')+' · '+(due?'इस हफ़्ते कंटेंट बैकअप लें।':'बैकअप की पुष्टि '+new Date(last).toLocaleDateString('hi-IN'));
  }
  refresh();
  const link=menu.querySelector('a[download]');
  link.onclick=()=>{
    if(menu.querySelector('[data-confirm-backup]'))return;
    const done=document.createElement('button');
    done.type='button';done.className='ghost-btn';done.dataset.confirmBackup='1';
    done.textContent='डाउनलोड पूरा हुआ';
    done.onclick=async()=>{
      if(!await panelAsk('क्या फ़ाइल सेव हो गई है और आखिरी लाइन में "complete":true है?'))return;
      try{localStorage.setItem(key,String(Date.now()));refresh();done.remove()}
      catch{note.textContent='इस ब्राउज़र में तारीख सेव नहीं हुई।'}
    };
    note.after(done);
  };
}

async function makeNewsCard(title){
  const logo=new Image();
  logo.src='/assets/Comment_Baaz_Premium.svg';
  await Promise.all([logo.decode(),document.fonts.ready]);
  const canvas=document.createElement('canvas');
  canvas.width=1200;canvas.height=675;
  const c=canvas.getContext('2d');
  const bg=c.createLinearGradient(0,0,1200,675);
  bg.addColorStop(0,'#010a26');bg.addColorStop(1,'#0f3a96');
  c.fillStyle=bg;c.fillRect(0,0,1200,675);
  c.drawImage(logo,62,40,124,124);
  c.fillStyle='#ffc414';c.font='bold 44px Arial, sans-serif';
  c.fillText('Comment बाज़',210,116);
  c.fillRect(66,193,1060,4);
  const lines=[];
  let line='';
  c.font='bold 56px "Noto Sans Devanagari", sans-serif';
  for(const word of title.trim().split(/\s+/)){
    const test=(line+' '+word).trim();
    if(line&&c.measureText(test).width>1050){lines.push(line);line=word}
    else line=test;
  }
  if(line)lines.push(line);
  c.fillStyle='white';
  lines.slice(0,4).forEach((s,i)=>c.fillText(s+(i===3&&lines.length>4?'…':''),66,293+i*78,1060));
  c.fillStyle='#ffc414';c.font='bold 31px Arial,sans-serif';
  c.fillText('हर खबर पर आपकी राय',66,615);
  c.textAlign='right';c.fillText('kb24-news.vercel.app',1132,615);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG unavailable');
  return new File([blob],'KB24-news.png',{type:'image/png'});
}

function shareActions(parent,item){
  if(!parent||item.status!=='published'||!item.articleUrl)return;
  const title=String(item.titleHi||item.title||item.titleEn||'').trim();
  if(!title)return;
  let path;
  try{path=new URL(item.articleUrl,location.origin).pathname}catch{return}
  if(!/^\/[a-z0-9_-]+\//i.test(path))return;
  const text=title+'\nhttps://kb24-news.vercel.app'+path;
  const wa=document.createElement('a');
  wa.href='https://wa.me/?text='+encodeURIComponent(text);
  wa.rel='noopener noreferrer';wa.target='_blank';wa.className='ghost-btn';wa.textContent='WhatsApp लिंक';
  const btn=document.createElement('button');
  btn.type='button';btn.className='ghost-btn';btn.textContent='शेयर कार्ड';
  parent.append(wa,btn);
  btn.onclick=async()=>{
    btn.disabled=true;
    try{
      const file=await makeNewsCard(title);
      const link=document.createElement('a');
      link.className='ghost-btn';link.textContent='PNG सेव करें';link.download=file.name;
      link.onclick=()=>{const url=URL.createObjectURL(file);link.href=url;setTimeout(()=>URL.revokeObjectURL(url),60000)};
      btn.replaceWith(link);
      if(navigator.share&&navigator.canShare?.({files:[file],text})){
        const send=document.createElement('button');
        send.type='button';send.className='primary-btn';send.textContent='कार्ड शेयर करें';
        send.onclick=async()=>{try{await navigator.share({files:[file],text})}catch(e){if(e.name!=='AbortError')showStatus('PNG सेव करके शेयर करें।','error')}};
        link.after(send);
      }
    }catch{btn.disabled=false;showStatus('कार्ड नहीं बना। फिर कोशिश करें।','error')}
  };
}

async function addSecurityControls(dialog){
  const box=document.createElement('div');
  box.style.cssText='padding:14px;border:1px solid #bfcee2;border-radius:12px;background:#f4f8ff';
  dialog.append(box);
  const call=data=>apiRequest('/api/session/security',data?{method:'POST',body:JSON.stringify(data)}:{});
  const status=document.createElement('p');
  status.setAttribute('role','status');
  status.style.color='#92221b';
  const button=(name,fn)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=name;b.style.margin='4px';
    b.onclick=async()=>{
      status.textContent='';
      const buttons=box.querySelectorAll('button');
      buttons.forEach(el=>el.disabled=true);
      try{await fn()}catch(err){status.textContent=err.message}
      finally{buttons.forEach(el=>el.disabled=false)}
    };
    box.append(b);
  };
  const field=(label,max)=>{
    const l=document.createElement('label'),input=document.createElement('input');
    l.textContent=label;input.type='password';input.maxLength=max;input.autocomplete='off';
    l.append(input);box.append(l);
    return input;
  };
  const render=async()=>{
    const state=await call();
    box.replaceChildren();
    const label=document.createElement('strong');
    label.textContent=state.enabled?'Google Authenticator • चालू':'Google Authenticator • बंद';
    box.append(label);
    if(state.external)box.append('2FA की सेटिंग Render से बदलें।');
    else{
      if(state.enabled)box.append('बचे हुए रिकवरी कोड • '+state.remaining+'। Render में पासवर्ड बदलने से पहले 2FA बंद करें और बाद में फिर चालू करें।');
      button(state.enabled?'2FA बंद करें':'2FA सेट करें',async()=>{
        box.replaceChildren(label);
        const password=field('मौजूदा एडमिन पासवर्ड',4096);
        const submit=async(action,code)=>{
          if(!password.value||!code.value.trim())throw Error('पासवर्ड और कोड भरें।');
          const result=await call({action,password:password.value,code:code.value.trim()});
          password.value=code.value='';
          currentAdminUser.twoFactor=result.enabled;
          await render();
          status.textContent='सेटिंग बदल गई। बाकी डिवाइस लॉगआउट हो गए हैं।';
        };
        if(state.enabled){
          const code=field('नया Authenticator कोड या बचा हुआ रिकवरी कोड',20);
          button('बंद करने की पुष्टि करें',()=>submit('disable',code));
        }else button('सेटअप कुंजी बनाएँ',async()=>{
          if(!password.value)throw Error('पासवर्ड भरें।');
          const setup=await call({action:'start',password:password.value});
          box.replaceChildren(label,password.parentElement);
          const guide=document.createElement('p');
          guide.textContent='10 मिनट के अंदर Google Authenticator में + → Enter a setup key चुनें। नाम Comment Baaz और प्रकार Time based रखें। यह कुंजी किसी को न भेजें।';
          const key=document.createElement('strong');key.textContent=setup.secret;
          const codes=document.createElement('pre');
          codes.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px';
          codes.textContent=setup.codes.join('\n');
          const saved=document.createElement('label');
          saved.innerHTML='<input type="checkbox"> मैंने ये एक बार इस्तेमाल होने वाले रिकवरी कोड सुरक्षित रख लिए हैं।';
          box.append(guide,key,'फोन खोने पर लॉगिन के लिए ये कोड अलग सुरक्षित जगह रखें। ये दोबारा नहीं दिखेंगे।',codes,saved);
          const code=field('Authenticator का 6 अंकों का कोड',6);
          code.inputMode='numeric';
          button('2FA चालू करें',async()=>{
            if(!saved.firstChild.checked)throw Error('पहले रिकवरी कोड सुरक्षित रखें।');
            await submit('enable',code);
          });
          button('रद्द करें',render);box.append(status);
        });
        button('रद्द करें',render);box.append(status);
      });
    }
    button('सभी डिवाइस से लॉगआउट',async()=>{
      if(!confirm('इस ब्राउज़र सहित सभी डिवाइस पर Super Admin का लॉगिन समाप्त करें?'))return;
      await call({action:'revoke'});
      await logoutAdmin();
    });
    box.append(status);
  };
  try{await render()}catch(err){box.textContent=err.message}
}

function prepareInlineCopy(item){
  const edited=item.editInline;
  delete item.editInline;
  if(!edited&&!['body','bodyHi','bodyEn'].some(key=>item[key]?.includes('[[CB:')))return;
  const hi=CBMedia.parse(item.bodyHi),en=CBMedia.parse(item.bodyEn);
  item.inlineMedia={hi:hi.items,en:en.items};
  for(const [key,copy] of [['bodyHi',hi],['bodyEn',en]]){
    if(copy.items.length&&!copy.body)throw Error('मीडिया के साथ खबर भी लिखें।');
    if(typeof item[key]==='string')item[key]=copy.body;
  }
  if(typeof item.body==='string')item.body=CBMedia.parse(item.body).body;
}

// Extract only text and supported notation from an inert clipboard fragment.
function articleClipboard(html){
  const template=document.createElement('template');
  template.innerHTML=html;
  const doc=template.content;
  if(!doc.querySelector('table,b,strong,h1,h2,h3,h4,h5,h6,[style*="font-weight"]')||
     doc.querySelector('table table,td[rowspan],th[rowspan],td[colspan],th[colspan],pre'))return '';
  doc.querySelectorAll('style,script,noscript,iframe,object,svg,form').forEach(el=>el.remove());
  function read(el){
    if(el.nodeType===3)return el.data.replace(/\s+/g,' ');
    if(el.nodeType===8)return '';
    const tag=el.tagName;
    if(tag==='BR')return '\n';
    if(tag==='TABLE'){
      const rows=Array.from(el.rows,r=>Array.from(r.cells,c=>read(c).replace(/\s+/g,' ').trim()));
      if(rows.length<2||rows[0].length<2||rows.some(r=>r.length!==rows[0].length))throw Error('Use plain text');
      const tabs=rows.some(r=>r.some(s=>s.includes('|')));return '\n\n'+rows.map(r=>tabs?r.join('\t'):'| '+r.join(' | ')+' |').join('\n')+'\n\n';
    }
    const s=Array.from(el.childNodes,read).join('');
    if(/^H[1-6]$/.test(tag))return '\n\n## '+s.trim()+'\n\n';
    if(tag==='LI')return '\n- '+s.trim()+'\n';
    const weight=el.style?.fontWeight;
    const mark=(tag==='STRONG'||tag==='B'||weight==='bold'||Number(weight)>=600)&&!['normal','400'].includes(weight);
    const value=mark&&/^[^*\n]{1,140}$/.test(s.trim())&&s.trim()?s.replace(s.trim(),()=> '**'+s.trim()+'**'):s;
    return /^(P|DIV|SECTION|ARTICLE|BLOCKQUOTE)$/.test(tag)?'\n'+value.trim()+'\n':value;
  }
  try{return read(doc).replace(/^[ \t]+$/gm,'').replace(/\n{3,}/g,'\n\n').trim()}catch{return ''}
}
function setupTextTools(field,toolbar){
  function replace(value,start,end,a,b){
    field.focus();
    field.setRangeText(value,start,end,'end');
    if(a!=null)field.setSelectionRange(a,b);
    field.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function format(heading){
    const s=field.value;
    let a=field.selectionStart,b=field.selectionEnd;
    if(heading){
      a=s.lastIndexOf('\n',a-1)+1;
      b=s.indexOf('\n',Math.max(a,b-1));
      if(b<0)b=s.length;
      const value=s.slice(a,b).split('\n').map(l=>/^#{2,3} /.test(l)?l.replace(/^#{2,3} /,''):'## '+l).join('\n');
      replace(value,a,b);return;
    }
    if(s.slice(0,a).endsWith('**')&&s.slice(b,b+2)==='**')return replace(s.slice(a,b),a-2,b+2,a-2,b-2);
    const word=s.slice(a,b);
    if(word.length>140||/[\n*]/.test(word))return alert('एक बार में 140 अक्षरों तक का शब्द या वाक्यांश चुनें।');
    replace('**'+word+'**',a,b,a+2,b+2);
  }
  for(const [label,h] of [['B बोल्ड',false],['H2 हेडिंग',true]]){
    const button=toolbar.firstElementChild.cloneNode(false);
    button.textContent=label;
    button.onclick=e=>{e.preventDefault();format(h)};
    toolbar.append(button);
  }
  field.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&!e.altKey&&!e.shiftKey&&e.code==='KeyB'){e.preventDefault();format(false)}
  });
  field.addEventListener('paste',e=>{
    const html=e.clipboardData?.getData('text/html');
    if(!html||e.defaultPrevented)return;
    const value=articleClipboard(html);
    if(!value)return;
    const a=field.selectionStart,b=field.selectionEnd;
    const block=/<(?:table|h[1-6])\b/i.test(html);
    e.preventDefault();
    replace((block&&a&&field.value[a-1]!=='\n'?'\n':'')+value+(block&&field.value[b]&&field.value[b]!=='\n'?'\n':''),a,b);
  });
}
function mountBodyTools(field){
  if(!field)return;
  const names={Photo:'फोटो',Graphic:'ग्राफिक्स',YouTube:'YouTube',Source:'सोर्स लिंक'};
  const toolbar=document.createElement('span');
  toolbar.style.cssText='display:flex;flex-wrap:wrap;gap:6px;margin:6px 0;min-width:0';
  const hint=document.createElement('small');
  hint.textContent='Excel या ChatGPT की टेबल पेस्ट करें। शब्द चुनकर Ctrl+B दबाएँ या लाइन पर H2 लगाएँ। प्रीव्यू देखें। जहाँ मीडिया चाहिए, वहाँ कर्सर रखें। बदलाव के लिए मीडिया की लाइन पर क्लिक करें।';
  hint.style.cssText='display:block;font-size:12px;color:#52617c;line-height:1.5;font-weight:500';
  field.before(toolbar);
  field.after(hint);
  const edit=document.createElement('button');
  edit.type='button';edit.className='ghost-btn';edit.hidden=true;
  edit.textContent='मीडिया बदलें या हटाएँ';
  hint.after(edit);
  function selected(){
    const pos=field.selectionStart;
    const start=field.value.lastIndexOf('[[CB:',pos);
    if(start<0)return;
    const end=field.value.indexOf(']]',start)+2;
    if(end<2||pos>end)return;
    try{
      const item=CBMedia.parse(field.value.slice(start,end)).items[0];
      if(item)return {start,end,item};
    }catch{}
  }
  const refresh=()=>{edit.hidden=!selected()};
  for(const event of ['click','keyup','input','select','focus'])field.addEventListener(event,refresh);
  edit.onclick=e=>{
    e.preventDefault();
    const range=selected();
    if(range)open(range.item.kind,range);
    else refresh();
  };
  for(const kind of Object.keys(names)){
    const b=document.createElement('button');
    b.type='button';b.textContent='+ '+names[kind];
    b.style.cssText='display:inline-flex;align-items:center;background:#eef4ff;border:1px solid #cedcf3;color:#073573;padding:7px 10px;font:600 13px/1.4 system-ui;border-radius:8px;width:auto;min-height:36px;cursor:pointer';
    b.onclick=e=>{e.preventDefault();open(kind)};
    toolbar.append(b);
  }
  setupTextTools(field,toolbar);
  function open(kind,range){
    const old=range?.item;
    const start=range?.start??selected()?.end??field.selectionStart;
    const end=range?.end??start;
    const initial=field.value;
    const photo=['Photo','Graphic'].includes(kind);
    const source=kind==='Source';
    const dialog=document.createElement('dialog');
    dialog.className='cb-modal';
    dialog.style.maxWidth='min(92vw,510px)';
    dialog.innerHTML='<h2></h2><form><label class="pick"></label><img hidden alt="चुनी हुई तस्वीर" style="max-width:100%;max-height:200px;object-fit:contain"><label>'+(source?'लिंक पर दिखने वाला नाम':'कैप्शन')+'<input name="caption" maxlength="220"></label><label>क्रेडिट / श्रेय<input name="credit" maxlength="100"></label><div role="alert" style="color:#9e1d22;margin-bottom:8px"></div><button type="submit">'+(old?'बदलाव रखें':'बॉडी में जोड़ें')+'</button></form>';
    const form=dialog.querySelector('form'),pick=form.querySelector('.pick'),preview=form.querySelector('img');
    const control=document.createElement('input');
    control.type=photo?'file':'url';
    if(photo)control.accept='image/jpeg,image/png,image/webp';
    else control.placeholder=source?'https://…':'https://youtu.be/…';
    control.required=!photo||!old;
    pick.append(photo?(old?'नई फाइल चुनें या पुरानी रखें':'JPG, PNG या WebP चुनें'):(source?'सोर्स का पूरा लिंक':'YouTube वीडियो का लिंक'),control);
    if(old){
      form.elements.caption.value=old.caption;
      form.elements.credit.value=old.credit;
      if(photo){preview.src='/api/uploads/'+old.src;preview.hidden=false}
      else control.value=source?old.src:'https://youtu.be/'+old.src;
    }
    let url,busy=false;
    if(photo)control.onchange=()=>{
      if(url)URL.revokeObjectURL(url);
      const file=control.files[0];
      url=file?URL.createObjectURL(file):null;
      preview.hidden=!url&&!old;
      if(!preview.hidden)preview.src=url||'/api/uploads/'+old.src;
    };
    const submit=form.querySelector('button'),error=form.querySelector('[role=alert]');
    function insert(text){
      if(field.value!==initial)throw Error('खबर बदल गई है। दोबारा जगह चुनें।');
      field.setRangeText(text,start,end,'end');
      field.dispatchEvent(new Event('input',{bubbles:true}));
      dialog.close();
    }
    if(old){
      const remove=document.createElement('button');remove.type='button';remove.textContent='हटाएँ';
      remove.style.cssText='margin-left:10px;background:#ffebeb;color:#9e1d22';
      remove.onclick=()=>{if(!busy)insert('')};
      form.append(remove);
    }
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      busy=true;error.textContent='';
      const controls=[...form.elements];
      controls.forEach(el=>el.disabled=true);
      const previous=submit.textContent;
      try{
        let src=photo?old?.src:control.value.trim();
        if(photo&&control.files[0]){
          submit.textContent='अपलोड हो रहा है…';
          const result=await uploadImage(control.files[0]);
          src=new URL(result.apiUrl||result.url,location.href).pathname.match(/^\/api\/uploads\/([a-f0-9]{24})$/i)?.[1];
          if(!src)throw Error('फोटो अपलोड की पुष्टि नहीं हुई। फिर कोशिश करें।');
        }
        const token=CBMedia.mark({kind,src,caption:form.elements.caption.value,credit:form.elements.credit.value});
        if(!old&&CBMedia.parse(field.value).items.length>=20)throw Error('एक भाषा में अधिकतम 20 आइटम जोड़ें।');
        if(dialog.open)insert(old?token:'\n\n'+token+'\n\n');
      }catch(err){error.textContent=err.message}
      finally{busy=false;controls.forEach(el=>el.disabled=false);submit.textContent=previous}
    };
    document.body.append(dialog);
    panelHeader(dialog,names[kind]+(old?' बदलें':' जोड़ें'));
    dialog.onclose=()=>{if(url)URL.revokeObjectURL(url);dialog.remove();field.focus();refresh()};
    dialog.showModal();
  }
}
for(const id of ['newsBodyHi','newsBody','manualBodyHi','manualBodyEn'])mountBodyTools(document.getElementById(id));
