const SUPABASE_URL = 'https://qoglmvqnpinovpckerqq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__oJCOLrbYbP9Sqfc75-ztg_cR3FuE4-';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- دوال ضبط الأنواع: الأرقام أرقاماً حقيقية والنصوص نصوصاً صافية ---
function toNumberOrNull(val) {
  if (val === null || val === undefined || val === '') return null;
  const cleaned = String(val).replace(/,/g, '').trim();
  if (cleaned === '') return null;
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function toTextOrNull(val) {
  if (val === null || val === undefined) return null;
  const str = String(val).trim().replace(/\s+/g, ' ');
  return str.length > 0 ? str : null;
}

function formatMoney(val) {
  const num = toNumberOrNull(val);
  if (num === null) return '—';
  return num.toLocaleString('ar-SA') + ' ريال';
}

function splitDateTime(isoString) {
  if (!isoString) return { date: '—', time: '—' };
  const d = new Date(isoString);
  return {
    date: d.toLocaleDateString('ar-SA'),
    time: d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
  };
}

function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = String(msg);
  el.style.backgroundColor = isError ? '#b91c1c' : '#15803d';
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 3500);
}

// --- أدوات مشتركة لجلب المواقع وتعبئة المناطق والمدن والأحياء ---
let systemLocationsCache = [];

function cleanLocText(val) {
  return (val || '').toString().trim().replace(/\s+/g, ' ');
}

function normalizeLocKey(str) {
  return cleanLocText(str)
    .replace(/^منطقة\s+/u, '')
    .replace(/[أإآ]/gu, 'ا')
    .replace(/ة/gu, 'ه')
    .replace(/ى/gu, 'ي');
}

async function fetchAllSystemLocations(forceRefresh = false) {
  if (!forceRefresh && Array.isArray(systemLocationsCache) && systemLocationsCache.length > 0) {
    return systemLocationsCache;
  }

  const pageSize = 1000;
  let from = 0;
  let all = [];

  while (true) {
    const { data, error } = await db
      .from('locations')
      .select('*')
      .order('id', { ascending: false })
      .range(from, from + pageSize - 1);

    if (error) {
      showToast('خطأ في تحميل المواقع: ' + error.message, true);
      break;
    }

    if (!data || data.length === 0) break;
    all = all.concat(data);
    if (data.length < pageSize) break;
    from += pageSize;
  }

  systemLocationsCache = all;
  return systemLocationsCache;
}

function fillRegionSelect(selectEl, locations = systemLocationsCache, defaultLabel = 'اختر المنطقة') {
  if (!selectEl) return;
  const prev = selectEl.value;
  const regions = [...new Set(
    locations.map(x => cleanLocText(x.region)).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'ar'));

  selectEl.innerHTML = `<option value="">${defaultLabel}</option>` +
    regions.map(r => `<option value="${r}">${r}</option>`).join('');

  if ([...selectEl.options].some(o => o.value === prev)) {
    selectEl.value = prev;
  }
}

function fillCitySelect(selectEl, regionValue = '', locations = systemLocationsCache, defaultLabel = 'اختر المدينة') {
  if (!selectEl) return;
  const prev = selectEl.value;
  const filtered = regionValue
    ? locations.filter(x => normalizeLocKey(x.region) === normalizeLocKey(regionValue))
    : locations;

  const cities = [...new Set(
    filtered.map(x => cleanLocText(x.city)).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'ar'));

  selectEl.innerHTML = `<option value="">${defaultLabel}</option>` +
    cities.map(c => `<option value="${c}">${c}</option>`).join('');

  if ([...selectEl.options].some(o => o.value === prev)) {
    selectEl.value = prev;
  } else {
    selectEl.value = '';
  }
}

function fillDistrictSelect(selectEl, regionValue = '', cityValue = '', locations = systemLocationsCache, defaultLabel = 'اختر الحي') {
  if (!selectEl) return;
  const prev = selectEl.value;
  const filtered = locations.filter(x => {
    const matchRegion = !regionValue || normalizeLocKey(x.region) === normalizeLocKey(regionValue);
    const matchCity = !cityValue || normalizeLocKey(x.city) === normalizeLocKey(cityValue);
    return matchRegion && matchCity;
  });

  const districts = [...new Set(
    filtered.map(x => cleanLocText(x.district)).filter(Boolean)
  )].sort((a, b) => a.localeCompare(b, 'ar'));

  selectEl.innerHTML = `<option value="">${defaultLabel}</option>` +
    districts.map(d => `<option value="${d}">${d}</option>`).join('');

  if ([...selectEl.options].some(o => o.value === prev)) {
    selectEl.value = prev;
  } else {
    selectEl.value = '';
  }
}

// --- مزامنة تصنيف العميل تلقائياً في جدول clients عند إضافة/حذف عرض أو طلب ---
async function syncClientTypeInDB(clientId, phone, name) {
  const cleanDigits = (v) => (v || '').toString().replace(/\D+/g, '').slice(0, 10);
  const targetPhone = cleanDigits(phone);
  const targetName = normalizeLocKey(name);
  const targetIdNum = toNumberOrNull(clientId);

  if (targetIdNum === null && !targetPhone && !targetName) return;

  const [clientsRes, listingsRes, requestsRes] = await Promise.all([
    db.from('clients').select('*').range(0, 2999),
    db.from('listings').select('*').range(0, 2999),
    db.from('requests').select('*').range(0, 2999)
  ]);

  const clients = clientsRes.data || [];
  const listings = listingsRes.data || [];
  const requests = requestsRes.data || [];

  const matchedClients = clients.filter(c => {
    if (targetIdNum !== null && toNumberOrNull(c.id) === targetIdNum) return true;
    if (targetPhone && cleanDigits(c.phone) === targetPhone) return true;
    if (targetName && normalizeLocKey(c.name) === targetName) return true;
    return false;
  });

  for (const c of matchedClients) {
    if (cleanLocText(c.client_type) === 'مكتب عقاري') continue;

    const cPhone = cleanDigits(c.phone);
    const cName = normalizeLocKey(c.name);
    const cIdNum = toNumberOrNull(c.id);

    const hasOffer = listings.some(l =>
      (l.client_id !== null && toNumberOrNull(l.client_id) === cIdNum) ||
      (cPhone && cleanDigits(l.owner_phone || l.phone) === cPhone) ||
      (cName && normalizeLocKey(l.owner_name || l.client_name) === cName)
    );

    const hasRequest = requests.some(r =>
      (r.client_id !== null && toNumberOrNull(r.client_id) === cIdNum) ||
      (cPhone && cleanDigits(r.client_phone || r.phone) === cPhone) ||
      (cName && normalizeLocKey(r.client_name || r.name) === cName)
    );

    const newType = (hasOffer && hasRequest)
      ? 'بائع ومشتري'
      : hasOffer
        ? 'بائع'
        : hasRequest
          ? 'مشتري'
          : 'جديد';

    if (cleanLocText(c.client_type) !== newType) {
      await db.from('clients').update({ client_type: String(newType) }).eq('id', cIdNum);
    }
  }
}

// --- نافذة التواصل المشتركة (اتصال أم واتساب) لجميع صفحات النظام ---
function sanitizeSaudiDigits(v) {
  return (v || '').toString().replace(/\D+/g, '').slice(0, 10);
}

function toSaudiWhatsAppUrl(phoneStr) {
  const digits = sanitizeSaudiDigits(phoneStr);
  if (!digits) return '#';
  const intl = digits.startsWith('05') ? '966' + digits.slice(1) : digits;
  return `https://wa.me/${intl}`;
}

function ensureGlobalContactModal() {
  if (!document.getElementById('global-contact-style')) {
    const style = document.createElement('style');
    style.id = 'global-contact-style';
    style.textContent = `
      .phone-trigger {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 4px 10px;
        border-radius: 8px;
        background: #f1f5f9;
        border: 1px solid #cbd5e1;
        color: #0f172a;
        font-weight: bold;
        font-size: 13px;
        cursor: pointer;
        transition: background 0.15s;
      }
      .phone-trigger:hover {
        background: #e0f2fe;
        border-color: #38bdf8;
        color: #0369a1;
      }
      body.dark-mode .phone-trigger {
        background: #1e293b;
        border-color: #475569;
        color: #f8fafc;
      }
      .contact-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.55);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 9999;
        padding: 16px;
      }
      .contact-modal-backdrop.open {
        display: flex;
      }
      .contact-modal-box {
        background: #ffffff;
        color: #0f172a;
        width: 100%;
        max-width: 380px;
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
        text-align: center;
      }
      body.dark-mode .contact-modal-box {
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
      }
      .contact-modal-title {
        font-size: 17px;
        font-weight: bold;
        margin-bottom: 6px;
      }
      .contact-modal-sub {
        font-size: 14px;
        color: #64748b;
        margin-bottom: 16px;
        direction: ltr;
      }
      body.dark-mode .contact-modal-sub {
        color: #94a3b8;
      }
      .contact-modal-actions {
        display: flex;
        flex-direction: column;
        gap: 10px;
      }
      .btn-call-choice {
        background: #0284c7;
        color: #fff;
        border: none;
        padding: 11px 14px;
        border-radius: 10px;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
      }
      .btn-call-choice:hover { background: #0369a1; }
      .btn-wa-choice {
        background: #16a34a;
        color: #fff;
        border: none;
        padding: 11px 14px;
        border-radius: 10px;
        font-size: 15px;
        font-weight: bold;
        cursor: pointer;
      }
      .btn-wa-choice:hover { background: #15803d; }
      .btn-cancel-choice {
        background: #e2e8f0;
        color: #334155;
        border: none;
        padding: 9px 14px;
        border-radius: 10px;
        font-size: 14px;
        font-weight: bold;
        cursor: pointer;
      }
      body.dark-mode .btn-cancel-choice {
        background: #334155;
        color: #e2e8f0;
      }
    `;
    document.head.appendChild(style);
  }

  let modal = document.getElementById('global-contact-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'global-contact-modal';
    modal.className = 'contact-modal-backdrop';
    modal.innerHTML = `
      <div class="contact-modal-box">
        <div class="contact-modal-title" id="global-contact-title">اختر طريقة التواصل</div>
        <div class="contact-modal-sub" id="global-contact-sub"></div>
        <div class="contact-modal-actions" id="global-contact-actions"></div>
      </div>
    `;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeGlobalContactModal();
    });
    document.body.appendChild(modal);
  }
  return modal;
}

function closeGlobalContactModal() {
  const modal = document.getElementById('global-contact-modal');
  if (modal) modal.classList.remove('open');
}

function openGlobalContactChoice(phoneStr, waStr, personName) {
  const phone = sanitizeSaudiDigits(phoneStr);
  const wa = sanitizeSaudiDigits(waStr) || phone;
  if (!phone) return;

  const modal = ensureGlobalContactModal();
  const titleEl = document.getElementById('global-contact-title');
  const subEl = document.getElementById('global-contact-sub');
  const actionsEl = document.getElementById('global-contact-actions');

  titleEl.textContent = personName ? `التواصل مع: ${personName}` : 'اختر طريقة التواصل';
  subEl.textContent = wa !== phone ? `جوال: ${phone} | واتساب: ${wa}` : phone;
  actionsEl.innerHTML = '';

  const callBtn = document.createElement('button');
  callBtn.type = 'button';
  callBtn.className = 'btn-call-choice';
  callBtn.textContent = `📞 اتصال (${phone})`;
  callBtn.onclick = () => {
    const label = personName ? `${personName} (${phone})` : phone;
    if (confirm(`متأكد أنك تريد الاتصال بالرقم ${label}؟`)) {
      closeGlobalContactModal();
      window.location.href = `tel:${phone}`;
    }
  };
  actionsEl.appendChild(callBtn);

  const waBtn = document.createElement('button');
  waBtn.type = 'button';
  waBtn.className = 'btn-wa-choice';
  waBtn.textContent = `💬 واتساب (${wa})`;
  waBtn.onclick = () => {
    closeGlobalContactModal();
    window.open(toSaudiWhatsAppUrl(wa), '_blank', 'noopener');
  };
  actionsEl.appendChild(waBtn);

  const cancelBtn = document.createElement('button');
  cancelBtn.type = 'button';
  cancelBtn.className = 'btn-cancel-choice';
  cancelBtn.textContent = 'إلغاء';
  cancelBtn.onclick = closeGlobalContactModal;
  actionsEl.appendChild(cancelBtn);

  modal.classList.add('open');
}

function renderPhoneTriggerButton(phoneStr, personName = '') {
  const phone = sanitizeSaudiDigits(phoneStr);
  if (!phone) return '';
  const safeName = (personName || '').toString().replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  return `<button type="button" class="phone-trigger" onclick="openGlobalContactChoice('${phone}', '${phone}', '${safeName}')" title="اضغط للاختيار: اتصال أو واتساب">📱 <span dir="ltr">${phone}</span></button>`;
}

async function refreshData(btn) {
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = 'جاري التحديث...';
  try {
    await fetchAllSystemLocations(true);
    if (typeof loadClients === 'function') await loadClients();
    if (typeof loadListings === 'function') await loadListings();
    if (typeof loadRequests === 'function') await loadRequests();
    if (typeof loadDeals === 'function') await loadDeals();
    if (typeof loadLocations === 'function') await loadLocations();
    if (typeof loadDashboard === 'function') await loadDashboard();
    if (typeof initPage === 'function' && typeof loadListings !== 'function' && typeof loadRequests !== 'function') await initPage();
    showToast('تم تحديث البيانات من السحابة');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('header nav');
  if (nav && !document.getElementById('global-refresh-btn')) {
    const btn = document.createElement('button');
    btn.id = 'global-refresh-btn';
    btn.type = 'button';
    btn.className = 'btn btn-accent';
    btn.style.marginRight = '10px';
    btn.innerHTML = 'تحديث البيانات 🔄';
    btn.onclick = () => refreshData(btn);
    nav.appendChild(btn);
  }
});
// --- نافذة فحص وعرض المكررات في: العملاء، الطلبات، العروض، الصفقات ---
function ensureDuplicatesModal() {
  if (!document.getElementById('duplicates-modal-style')) {
    const style = document.createElement('style');
    style.id = 'duplicates-modal-style';
    style.textContent = `
      .dup-modal-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(15, 23, 42, 0.6);
        display: none;
        align-items: center;
        justify-content: center;
        z-index: 10000;
        padding: 16px;
      }
      .dup-modal-backdrop.open {
        display: flex;
      }
      .dup-modal-box {
        background: #ffffff;
        color: #0f172a;
        width: 100%;
        max-width: 820px;
        max-height: 86vh;
        overflow-y: auto;
        border-radius: 14px;
        padding: 20px;
        box-shadow: 0 24px 48px rgba(0, 0, 0, 0.3);
      }
      body.dark-mode .dup-modal-box {
        background: #1e293b;
        color: #f8fafc;
        border: 1px solid #334155;
      }
      .dup-modal-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 14px;
        border-bottom: 1px solid #e2e8f0;
        padding-bottom: 10px;
      }
      body.dark-mode .dup-modal-header {
        border-color: #334155;
      }
      .dup-summary-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
        gap: 8px;
        margin-bottom: 14px;
      }
      .dup-stat-card {
        background: #f8fafc;
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 10px;
        font-size: 13px;
      }
      body.dark-mode .dup-stat-card {
        background: #0f172a;
        border-color: #475569;
      }
      .dup-section-title {
        font-size: 15px;
        font-weight: bold;
        margin: 14px 0 8px;
      }
      .dup-group-card {
        border: 1px solid #cbd5e1;
        border-radius: 10px;
        padding: 10px 12px;
        margin-bottom: 8px;
        background: #ffffff;
        font-size: 13px;
      }
      body.dark-mode .dup-group-card {
        background: #0f172a;
        border-color: #475569;
      }
      .dup-tag-keep {
        background: #dcfce7;
        color: #166534;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: bold;
      }
      .dup-tag-protected {
        background: #fef3c7;
        color: #92400e;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: bold;
      }
      .dup-tag-dup {
        background: #fee2e2;
        color: #991b1b;
        padding: 2px 7px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: bold;
      }
      .dup-modal-footer {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
        justify-content: flex-end;
        margin-top: 16px;
        padding-top: 12px;
        border-top: 1px solid #e2e8f0;
      }
      body.dark-mode .dup-modal-footer {
        border-color: #334155;
      }
    `;
    document.head.appendChild(style);
  }

  let modal = document.getElementById('duplicates-report-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'duplicates-report-modal';
    modal.className = 'dup-modal-backdrop';
    modal.innerHTML = `
      <div class="dup-modal-box">
        <div class="dup-modal-header">
          <h3 style="margin:0;">تقرير المكررات (العملاء — الطلبات — العروض — الصفقات)</h3>
          <button type="button" class="btn" onclick="closeDuplicatesModal()">إغلاق ✕</button>
        </div>
        <div id="duplicates-report-body">جاري الفحص...</div>
        <div class="dup-modal-footer" id="duplicates-report-footer"></div>
      </div>
    `;
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeDuplicatesModal();
    });
    document.body.appendChild(modal);
  }
  return modal;
}

function closeDuplicatesModal() {
  const modal = document.getElementById('duplicates-report-modal');
  if (modal) modal.classList.remove('open');
}

function groupDuplicateRecords(rows, keyFn) {
  const map = new Map();
  for (const r of (rows || [])) {
    const k = keyFn(r);
    if (!k) continue;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(r);
  }
  const groups = [];
  for (const [key, list] of map.entries()) {
    if (list.length > 1) {
      groups.push({ key, primary: list[0], duplicates: list.slice(1), all: list });
    }
  }
  return groups;
}

async function inspectAllSystemDuplicates(btn) {
  const originalText = btn ? btn.innerHTML : '';
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = 'جاري الفحص...';
  }

  try {
    const [clientsRes, requestsRes, listingsRes, dealsRes] = await Promise.all([
      db.from('clients').select('*').order('id', { ascending: true }).range(0, 4999),
      db.from('requests').select('*').order('id', { ascending: true }).range(0, 4999),
      db.from('listings').select('*').order('id', { ascending: true }).range(0, 4999),
      db.from('deals').select('*').order('id', { ascending: true }).range(0, 4999)
    ]);

    const clients = Array.isArray(clientsRes.data) ? clientsRes.data : [];
    const requests = Array.isArray(requestsRes.data) ? requestsRes.data : [];
    const listings = Array.isArray(listingsRes.data) ? listingsRes.data : [];
    const deals = Array.isArray(dealsRes.data) ? dealsRes.data : [];

    const clientHasActivity = (c) => {
      const cId = toNumberOrNull(c.id);
      const cPhone = sanitizeSaudiDigits(c.phone);
      const cName = normalizeLocKey(c.name);

      const inListings = listings.some(l =>
        (cId !== null && (toNumberOrNull(l.client_id) === cId || toNumberOrNull(l.owner_id) === cId)) ||
        (cPhone && (sanitizeSaudiDigits(l.owner_phone) === cPhone || sanitizeSaudiDigits(l.phone) === cPhone || (l.notes && sanitizeSaudiDigits(l.notes).includes(cPhone)))) ||
        (cName && normalizeLocKey(l.owner_name) === cName)
      );
      if (inListings) return true;

      const inRequests = requests.some(r =>
        (cId !== null && toNumberOrNull(r.client_id) === cId) ||
        (cPhone && (sanitizeSaudiDigits(r.client_phone) === cPhone || sanitizeSaudiDigits(r.phone) === cPhone)) ||
        (cName && normalizeLocKey(r.client_name) === cName)
      );
      if (inRequests) return true;

      const inDeals = deals.some(d =>
        (cId !== null && (toNumberOrNull(d.client_id) === cId || toNumberOrNull(d.buyer_id) === cId || toNumberOrNull(d.seller_id) === cId)) ||
        (cPhone && [d.buyer_phone, d.seller_phone, d.client_phone, d.phone].some(p => sanitizeSaudiDigits(p) === cPhone)) ||
        (cName && [d.buyer_name, d.seller_name, d.client_name].some(n => normalizeLocKey(n) === cName))
      );
      return inDeals;
    };

    const clientGroups = groupDuplicateRecords(clients, (c) => {
      const p = sanitizeSaudiDigits(c.phone);
      const n = normalizeLocKey(c.name);
      const ct = normalizeLocKey(c.city);
      if (p) return `P:${p}`;
      if (n) return `N:${n}|C:${ct}`;
      return '';
    });

    const requestGroups = groupDuplicateRecords(requests, (r) => {
      const p = sanitizeSaudiDigits(r.client_phone || r.phone);
      const t = normalizeLocKey(r.title || r.name);
      const ct = normalizeLocKey(r.city);
      const ds = normalizeLocKey(r.district);
      if (!p && !t) return '';
      return `R:${p}|${t}|${ct}|${ds}`;
    });

    const listingGroups = groupDuplicateRecords(listings, (l) => {
      const t = normalizeLocKey(l.title || l.name);
      const ct = normalizeLocKey(l.city);
      const ds = normalizeLocKey(l.district);
      const ar = toNumberOrNull(l.area) ?? '';
      const pr = toNumberOrNull(l.price) ?? '';
      if (!t && !ct) return '';
      return `L:${t}|${ct}|${ds}|${ar}|${pr}`;
    });

    const dealGroups = groupDuplicateRecords(deals, (d) => {
      const t = normalizeLocKey(d.title || d.name || d.deal_type || d.type);
      const p = sanitizeSaudiDigits(d.buyer_phone || d.seller_phone || d.client_phone || d.phone);
      const amt = toNumberOrNull(d.amount || d.price || d.value) ?? '';
      if (!t && !p) return '';
      return `D:${t}|${p}|${amt}`;
    });

    const protectedClientDupIds = [];
    const deletableClientDupIds = [];
    for (const g of clientGroups) {
      for (const dup of g.duplicates) {
        if (clientHasActivity(dup)) protectedClientDupIds.push(Number(dup.id));
        else deletableClientDupIds.push(Number(dup.id));
      }
    }

    const totalClientDups = clientGroups.reduce((s, g) => s + g.duplicates.length, 0);
    const totalRequestDups = requestGroups.reduce((s, g) => s + g.duplicates.length, 0);
    const totalListingDups = listingGroups.reduce((s, g) => s + g.duplicates.length, 0);
    const totalDealDups = dealGroups.reduce((s, g) => s + g.duplicates.length, 0);

    const modal = ensureDuplicatesModal();
    const bodyEl = document.getElementById('duplicates-report-body');
    const footerEl = document.getElementById('duplicates-report-footer');

    let html = `
      <div class="dup-summary-grid">
        <div class="dup-stat-card"><strong>العملاء:</strong> ${totalClientDups} مكرر (${clientGroups.length} مجموعة)</div>
        <div class="dup-stat-card"><strong>الطلبات:</strong> ${totalRequestDups} مكرر (${requestGroups.length} مجموعة)</div>
        <div class="dup-stat-card"><strong>العروض:</strong> ${totalListingDups} مكرر (${listingGroups.length} مجموعة)</div>
        <div class="dup-stat-card"><strong>الصفقات:</strong> ${totalDealDups} مكرر (${dealGroups.length} مجموعة)</div>
      </div>
    `;

    // 1) قسم العملاء
    html += `<div class="dup-section-title">1. مكررات العملاء (${totalClientDups})</div>`;
    if (clientGroups.length === 0) {
      html += `<div class="dup-group-card">لا توجد مكررات في العملاء.</div>`;
    } else {
      html += clientGroups.map(g => {
        const itemsHtml = g.all.map((row, idx) => {
          const isPrimary = idx === 0;
          const isProtected = !isPrimary && clientHasActivity(row);
          const tag = isPrimary
            ? `<span class="dup-tag-keep">أساسي (يبقى)</span>`
            : isProtected
              ? `<span class="dup-tag-protected">محمي (له معاملات)</span>`
              : `<span class="dup-tag-dup">مكرر غير مرتبط</span>`;
          return `<div>#${Number(row.id)} — <strong>${cleanLocText(row.name) || '—'}</strong> | جوال: <span dir="ltr">${sanitizeSaudiDigits(row.phone) || '—'}</span> | مدينة: ${cleanLocText(row.city) || '—'} ${tag}</div>`;
        }).join('');
        return `<div class="dup-group-card">${itemsHtml}</div>`;
      }).join('');
    }

    // 2) قسم الطلبات
    html += `<div class="dup-section-title">2. مكررات الطلبات (${totalRequestDups})</div>`;
    if (requestGroups.length === 0) {
      html += `<div class="dup-group-card">لا توجد مكررات في الطلبات.</div>`;
    } else {
      html += requestGroups.map(g => {
        const itemsHtml = g.all.map((row, idx) => {
          const tag = idx === 0 ? `<span class="dup-tag-keep">الأقدم</span>` : `<span class="dup-tag-dup">مكرر</span>`;
          return `<div>#${Number(row.id)} — <strong>${cleanLocText(row.title || row.name) || '—'}</strong> | العميل: ${cleanLocText(row.client_name) || '—'} | مدينة: ${cleanLocText(row.city) || '—'} ${tag}</div>`;
        }).join('');
        return `<div class="dup-group-card">${itemsHtml}</div>`;
      }).join('');
    }

    // 3) قسم العروض
    html += `<div class="dup-section-title">3. مكررات العروض (${totalListingDups})</div>`;
    if (listingGroups.length === 0) {
      html += `<div class="dup-group-card">لا توجد مكررات في العروض.</div>`;
    } else {
      html += listingGroups.map(g => {
        const itemsHtml = g.all.map((row, idx) => {
          const tag = idx === 0 ? `<span class="dup-tag-keep">الأقدم</span>` : `<span class="dup-tag-dup">مكرر</span>`;
          return `<div>#${Number(row.id)} — <strong>${cleanLocText(row.title || row.name) || '—'}</strong> | مدينة: ${cleanLocText(row.city) || '—'} | السعر: ${formatMoney(row.price)} ${tag}</div>`;
        }).join('');
        return `<div class="dup-group-card">${itemsHtml}</div>`;
      }).join('');
    }

    // 4) قسم الصفقات
    html += `<div class="dup-section-title">4. مكررات الصفقات (${totalDealDups})</div>`;
    if (dealGroups.length === 0) {
      html += `<div class="dup-group-card">لا توجد مكررات في الصفقات.</div>`;
    } else {
      html += dealGroups.map(g => {
        const itemsHtml = g.all.map((row, idx) => {
          const tag = idx === 0 ? `<span class="dup-tag-keep">الأقدم</span>` : `<span class="dup-tag-dup">مكرر</span>`;
          const title = cleanLocText(row.title || row.name || row.deal_type || row.type) || 'صفقة';
          const amt = formatMoney(row.amount || row.price || row.value);
          return `<div>#${Number(row.id)} — <strong>${title}</strong> | القيمة: ${amt} ${tag}</div>`;
        }).join('');
        return `<div class="dup-group-card">${itemsHtml}</div>`;
      }).join('');
    }

    bodyEl.innerHTML = html;

    const deletableReqIds = requestGroups.flatMap(g => g.duplicates.map(r => Number(r.id)));
    const deletableLstIds = listingGroups.flatMap(g => g.duplicates.map(r => Number(r.id)));
    const deletableDealIds = dealGroups.flatMap(g => g.duplicates.map(r => Number(r.id)));
    const totalDeletable = deletableClientDupIds.length + deletableReqIds.length + deletableLstIds.length + deletableDealIds.length;

    footerEl.innerHTML = '';
    if (totalDeletable > 0) {
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'btn btn-danger';
      delBtn.textContent = `حذف المكررات غير المرتبطة (${totalDeletable})`;
      delBtn.onclick = async () => {
        if (!confirm(`سيتم حذف ${totalDeletable} سجل مكرر غير مرتبط، مع الإبقاء على السجلات الأساسية وحماية العملاء المرتبطين بعروض/طلبات/صفقات. هل تريد المتابعة؟`)) return;
        if (deletableClientDupIds.length > 0) await db.from('clients').delete().in('id', deletableClientDupIds);
        if (deletableReqIds.length > 0) await db.from('requests').delete().in('id', deletableReqIds);
        if (deletableLstIds.length > 0) await db.from('listings').delete().in('id', deletableLstIds);
        if (deletableDealIds.length > 0) await db.from('deals').delete().in('id', deletableDealIds);

        showToast('تم حذف المكررات غير المرتبطة بنجاح');
        closeDuplicatesModal();
        if (typeof loadClients === 'function') await loadClients();
        if (typeof loadRequests === 'function') await loadRequests();
        if (typeof loadListings === 'function') await loadListings();
        if (typeof loadDeals === 'function') await loadDeals();
        if (typeof loadDashboard === 'function') await loadDashboard();
      };
      footerEl.appendChild(delBtn);
    }

    modal.classList.add('open');
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = originalText;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  const nav = document.querySelector('header nav');
  if (nav && !document.getElementById('global-dedup-btn')) {
    const dedupBtn = document.createElement('button');
    dedupBtn.id = 'global-dedup-btn';
    dedupBtn.type = 'button';
    dedupBtn.className = 'btn btn-accent';
    dedupBtn.style.marginRight = '8px';
    dedupBtn.innerHTML = 'فحص المكررات 🔍';
    dedupBtn.onclick = () => inspectAllSystemDuplicates(dedupBtn);
    nav.appendChild(dedupBtn);
  }
});
