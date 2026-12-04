const SUPABASE_URL = 'https://qoglmvqnpinovpckerqq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__oJCOLrbYbP9Sqfc75-ztg_cR3FuE4-';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// --- أدوات آمنة للتخزين المحلي دون تعطل في وضع الحماية ---
const memoryStorageFallback = {};
function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (_) {
    return Object.prototype.hasOwnProperty.call(memoryStorageFallback, key) ? memoryStorageFallback[key] : null;
  }
}
function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch (_) {
    memoryStorageFallback[key] = String(value);
  }
}

// --- تهيئة الوضع الليلي تلقائياً ---
(function initDarkMode() {
  const savedTheme = safeStorageGet('theme');
  if (savedTheme === 'dark') {
    document.body.classList.add('dark-mode');
  }
})();

// --- إشعارات منبثقة (Toast) ---
function showToast(msg, isError = false) {
  const t = document.getElementById('toast');
  if (!t) {
    alert(msg);
    return;
  }
  t.textContent = msg;
  t.style.background = isError ? '#dc2626' : '#16a34a';
  t.style.display = 'block';
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    t.style.display = 'none';
  }, 3600);
}

// --- تحويل الأرقام العربية إلى إنجليزية وتنظيف الجوال السعودي (05xxxxxxxx) ---
function sanitizeSaudiDigits(val) {
  if (val === null || val === undefined) return '';
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  let out = String(val).trim();
  for (let i = 0; i < 10; i++) {
    out = out.replace(new RegExp(arabicDigits[i], 'g'), String(i));
    out = out.replace(new RegExp(persianDigits[i], 'g'), String(i));
  }
  out = out.replace(/\D/g, '');
  if (out.startsWith('009665')) out = '05' + out.slice(6);
  else if (out.startsWith('9665')) out = '05' + out.slice(4);
  else if (out.startsWith('5') && out.length === 9) out = '0' + out;
  return out.slice(0, 10);
}

// --- تحويل آمن للنصوص والأرقام ---
function toTextOrNull(v) {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s === '' ? null : s;
}

function cleanLocText(v) {
  return toTextOrNull(v) || '';
}

function toNumberOrNull(v) {
  if (v === null || v === undefined || v === '') return null;
  const arabicDigits = '٠١٢٣٤٥٦٧٨٩';
  const persianDigits = '۰۱۲۳۴۵۶۷۸۹';
  let s = String(v).trim().replace(/,/g, '');
  for (let i = 0; i < 10; i++) {
    s = s.replace(new RegExp(arabicDigits[i], 'g'), String(i));
    s = s.replace(new RegExp(persianDigits[i], 'g'), String(i));
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

// --- توحيد مفاتيح المطابقة للمناطق والمدن والأحياء والأسماء ---
function normalizeLocKey(v) {
  const s = cleanLocText(v);
  if (!s) return '';
  return s
    .replace(/[إأآا]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .replace(/[\u064B-\u065F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

// --- تنسيق المبالغ بالريال السعودي ---
function formatMoney(v) {
  const n = toNumberOrNull(v);
  if (n === null) return '—';
  return `${n.toLocaleString('ar-SA')} ريال`;
}

// --- زر التواصل / الاتصال الموحّد ---
function renderPhoneTriggerButton(phone, name = '') {
  const cleanPhone = sanitizeSaudiDigits(phone);
  if (!cleanPhone) return '—';
  const safeName = (name || '').replace(/'/g, "\\'");
  return `<button type="button" class="btn" style="padding:3px 8px;font-size:12px;" onclick="openContactActionModal('${cleanPhone}', '${safeName}')" dir="ltr">${cleanPhone} 📞</button>`;
}

function openContactActionModal(phone, name = '') {
  const cleanPhone = sanitizeSaudiDigits(phone);
  if (!cleanPhone) return;

  const intlPhone = cleanPhone.startsWith('05')
    ? '966' + cleanPhone.slice(1)
    : cleanPhone;

  let modal = document.getElementById('contact-choice-modal');
  if (!modal) {
    modal = document.createElement('div');
    modal.id = 'contact-choice-modal';
    modal.style.cssText = `
      position: fixed; inset: 0; background: rgba(15,23,42,0.55);
      display: flex; align-items: center; justify-content: center; z-index: 10001; padding: 16px;
    `;
    modal.innerHTML = `
      <div id="contact-choice-box" style="
        background: #fff; color: #0f172a; border-radius: 12px; padding: 18px;
        width: 100%; max-width: 340px; text-align: center; box-shadow: 0 20px 40px rgba(0,0,0,0.25);
      ">
        <div id="contact-choice-title" style="font-weight: bold; font-size: 15px; margin-bottom: 6px;"></div>
        <div id="contact-choice-phone" dir="ltr" style="font-size: 14px; margin-bottom: 14px; color: #334155;"></div>
        <div style="display: flex; gap: 8px; justify-content: center; flex-wrap: wrap;">
          <a id="contact-call-link" class="btn btn-primary" style="text-decoration: none;">اتصال 📞</a>
          <a id="contact-wa-link" target="_blank" rel="noopener noreferrer" class="btn" style="background: #16a34a; color: #fff; text-decoration: none;">واتساب 💬</a>
          <button type="button" id="contact-copy-btn" class="btn">نسخ</button>
          <button type="button" id="contact-close-btn" class="btn btn-danger">إغلاق</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.style.display = 'none';
    });
    document.getElementById('contact-close-btn').onclick = () => {
      modal.style.display = 'none';
    };
  }

  const isDark = document.body.classList.contains('dark-mode');
  const box = document.getElementById('contact-choice-box');
  box.style.background = isDark ? '#1e293b' : '#ffffff';
  box.style.color = isDark ? '#f8fafc' : '#0f172a';

  document.getElementById('contact-choice-title').textContent = name || 'التواصل مع العميل';
  document.getElementById('contact-choice-phone').textContent = cleanPhone;
  document.getElementById('contact-call-link').href = `tel:${cleanPhone}`;
  document.getElementById('contact-wa-link').href = `https://wa.me/${intlPhone}`;
  document.getElementById('contact-copy-btn').onclick = () => {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(cleanPhone).then(() => showToast('تم نسخ رقم الجوال'));
    }
    modal.style.display = 'none';
  };

  modal.style.display = 'flex';
}
// --- مزامنة تصنيف العميل تلقائياً بأمان تام ---
async function syncClientTypeInDB(clientId, phone, name) {
  try {
    const cleanPhone = sanitizeSaudiDigits(phone);
    const cleanName = normalizeLocKey(name);
    if (!clientId && !cleanPhone && !cleanName) return;

    const [listingsRes, requestsRes] = await Promise.all([
      db.from('listings').select('*').range(0, 4999),
      db.from('requests').select('*').range(0, 4999)
    ]);

    // حماية: إذا فشل أي استعلام لا تغيّر تصنيف العميل أبداً
    if (listingsRes.error || requestsRes.error) {
      console.error('syncClientTypeInDB aborted due to query error:', listingsRes.error || requestsRes.error);
      return;
    }

    const listings = Array.isArray(listingsRes.data) ? listingsRes.data : [];
    const requests = Array.isArray(requestsRes.data) ? requestsRes.data : [];

    const hasSeller = listings.some(l => {
      const lPhones = [l.owner_phone, l.phone].map(sanitizeSaudiDigits).filter(Boolean);
      const notesDigits = l.notes ? sanitizeSaudiDigits(l.notes) : '';
      return (
        (clientId && (toNumberOrNull(l.client_id) === toNumberOrNull(clientId) || toNumberOrNull(l.owner_id) === toNumberOrNull(clientId))) ||
        (cleanPhone && (lPhones.includes(cleanPhone) || (notesDigits && notesDigits.includes(cleanPhone)))) ||
        (cleanName && normalizeLocKey(l.owner_name) === cleanName)
      );
    });

    const hasBuyer = requests.some(r => {
      const rPhones = [r.client_phone, r.phone].map(sanitizeSaudiDigits).filter(Boolean);
      const notesDigits = r.notes ? sanitizeSaudiDigits(r.notes) : '';
      return (
        (clientId && toNumberOrNull(r.client_id) === toNumberOrNull(clientId)) ||
        (cleanPhone && (rPhones.includes(cleanPhone) || (notesDigits && notesDigits.includes(cleanPhone)))) ||
        (cleanName && normalizeLocKey(r.client_name) === cleanName)
      );
    });

    let nextType = 'جديد';
    if (hasSeller && hasBuyer) nextType = 'بائع ومشتري';
    else if (hasSeller) nextType = 'بائع';
    else if (hasBuyer) nextType = 'مشتري';

    if (clientId) {
      await db.from('clients').update({ client_type: nextType }).eq('id', Number(clientId));
    } else if (cleanPhone) {
      await db.from('clients').update({ client_type: nextType }).eq('phone', cleanPhone);
    } else if (name) {
      await db.from('clients').update({ client_type: nextType }).eq('name', String(name).trim());
    }
  } catch (err) {
    console.error('syncClientTypeInDB exception:', err);
  }
}

// --- ذاكرة المواقع الموحّدة (المناطق، المدن، الأحياء) ---
let systemLocationsCache = [];

async function fetchAllSystemLocations(forceRefresh = false) {
  if (!forceRefresh && Array.isArray(systemLocationsCache) && systemLocationsCache.length > 0) {
    return systemLocationsCache;
  }
  try {
    const { data, error } = await db
      .from('locations')
      .select('*')
      .order('id', { ascending: true })
      .range(0, 4999);
    if (!error && Array.isArray(data)) {
      systemLocationsCache = data;
    }
  } catch (_) {}
  return systemLocationsCache;
}

function fillRegionSelect(selectEl, locations, placeholderText = 'اختر المنطقة') {
  if (!selectEl) return;
  const current = selectEl.value;
  const map = new Map();
  for (const row of (locations || [])) {
    const reg = cleanLocText(row.region);
    if (reg && !map.has(normalizeLocKey(reg))) {
      map.set(normalizeLocKey(reg), reg);
    }
  }
  const list = Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'ar'));
  selectEl.innerHTML = `<option value="">${placeholderText}</option>` +
    list.map(r => `<option value="${r}">${r}</option>`).join('');
  if (current && [...selectEl.options].some(o => o.value === current)) {
    selectEl.value = current;
  }
}

function fillCitySelect(selectEl, regionVal, locations, placeholderText = 'اختر المدينة') {
  if (!selectEl) return;
  const current = selectEl.value;
  const regKey = normalizeLocKey(regionVal);
  const map = new Map();
  for (const row of (locations || [])) {
    const rowReg = cleanLocText(row.region);
    const city = cleanLocText(row.city);
    if (!city) continue;
    if (regKey && normalizeLocKey(rowReg) !== regKey) continue;
    if (!map.has(normalizeLocKey(city))) {
      map.set(normalizeLocKey(city), city);
    }
  }
  const list = Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'ar'));
  selectEl.innerHTML = `<option value="">${placeholderText}</option>` +
    list.map(c => `<option value="${c}">${c}</option>`).join('');
  if (current && [...selectEl.options].some(o => o.value === current)) {
    selectEl.value = current;
  }
}

function fillDistrictSelect(selectEl, regionVal, cityVal, locations, placeholderText = 'اختر الحي') {
  if (!selectEl) return;
  const current = selectEl.value;
  const regKey = normalizeLocKey(regionVal);
  const cityKey = normalizeLocKey(cityVal);
  const map = new Map();
  for (const row of (locations || [])) {
    const rowReg = cleanLocText(row.region);
    const rowCity = cleanLocText(row.city);
    const dist = cleanLocText(row.district);
    if (!dist) continue;
    if (regKey && normalizeLocKey(rowReg) !== regKey) continue;
    if (cityKey && normalizeLocKey(rowCity) !== cityKey) continue;
    if (!map.has(normalizeLocKey(dist))) {
      map.set(normalizeLocKey(dist), dist);
    }
  }
  const list = Array.from(map.values()).sort((a, b) => a.localeCompare(b, 'ar'));
  selectEl.innerHTML = `<option value="">${placeholderText}</option>` +
    list.map(d => `<option value="${d}">${d}</option>`).join('');
  if (current && [...selectEl.options].some(o => o.value === current)) {
    selectEl.value = current;
  }
}

// --- فحص ارتباط العميل بأي عروض أو طلبات أو صفقات قبل الحذف ---
async function getClientRelationsSummary(client) {
  const cId = toNumberOrNull(client?.id);
  const cPhone = sanitizeSaudiDigits(client?.phone);
  const cName = normalizeLocKey(client?.name);

  const [listingsRes, requestsRes, dealsRes] = await Promise.all([
    db.from('listings').select('*').range(0, 4999),
    db.from('requests').select('*').range(0, 4999),
    db.from('deals').select('*').range(0, 4999)
  ]);

  const listings = Array.isArray(listingsRes.data) ? listingsRes.data : [];
  const requests = Array.isArray(requestsRes.data) ? requestsRes.data : [];
  const deals = Array.isArray(dealsRes.data) ? dealsRes.data : [];

  const matchesRecord = (row, nameKeys = [], phoneKeys = [], idKeys = [], includeNotes = false) => {
    if (cId !== null) {
      for (const ik of idKeys) {
        if (toNumberOrNull(row[ik]) === cId) return true;
      }
    }
    if (cPhone) {
      for (const pk of phoneKeys) {
        if (sanitizeSaudiDigits(row[pk]) === cPhone) return true;
      }
      if (includeNotes && row.notes && sanitizeSaudiDigits(row.notes).includes(cPhone)) {
        return true;
      }
    }
    if (cName) {
      for (const nk of nameKeys) {
        if (normalizeLocKey(row[nk]) === cName) return true;
      }
    }
    return false;
  };

  const linkedListings = listings.filter(l =>
    matchesRecord(l, ['owner_name'], ['owner_phone', 'phone'], ['client_id', 'owner_id'], true)
  );
  const linkedRequests = requests.filter(r =>
    matchesRecord(r, ['client_name'], ['client_phone', 'phone'], ['client_id'], false)
  );
  const linkedDeals = deals.filter(d =>
    matchesRecord(
      d,
      ['buyer_name', 'seller_name', 'client_name'],
      ['buyer_phone', 'seller_phone', 'client_phone', 'phone'],
      ['buyer_id', 'seller_id', 'client_id'],
      false
    )
  );

  const total = linkedListings.length + linkedRequests.length + linkedDeals.length;
  return {
    hasRelations: total > 0,
    listingsCount: linkedListings.length,
    requestsCount: linkedRequests.length,
    dealsCount: linkedDeals.length,
    total
  };
}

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
  for (const [, list] of map.entries()) {
    if (list.length > 1) {
      groups.push({ primary: list[0], duplicates: list.slice(1), all: list });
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

    const deletableClientDupIds = [];
    for (const g of clientGroups) {
      for (const dup of g.duplicates) {
        if (!clientHasActivity(dup)) deletableClientDupIds.push(Number(dup.id));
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
        if (!confirm(`سيتم حذف ${totalDeletable} سجل مكرر غير مرتبط، مع حماية أي عميل له عروض أو طلبات أو صفقات. هل تريد المتابعة؟`)) return;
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

// --- ضبط الهيدر: "مكتب تواصل" فقط + تصغير تحديث البيانات والمكررات + وضع المتطابقات بجانبهما ---
(function setupHeaderToolbar() {
  function applyHeaderTweaks() {
    const h1 = document.querySelector('header h1');
    if (h1) {
      h1.textContent = 'مكتب تواصل';
    }

    const nav = document.querySelector('header nav');
    if (!nav) return;

    if (!document.getElementById('tawasul-compact-nav-css')) {
      const style = document.createElement('style');
      style.id = 'tawasul-compact-nav-css';
      style.textContent = `
        header nav {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 6px;
        }
        header nav .tawasul-mini-btn {
          padding: 3px 8px !important;
          font-size: 11.5px !important;
          line-height: 1.25 !important;
          border-radius: 6px !important;
          margin: 0 !important;
          height: auto !important;
          min-height: 0 !important;
        }
      `;
      document.head.appendChild(style);
    }

    let refreshBtn = document.getElementById('global-refresh-btn');
    if (!refreshBtn) {
      refreshBtn = document.createElement('button');
      refreshBtn.id = 'global-refresh-btn';
      refreshBtn.type = 'button';
      refreshBtn.className = 'btn tawasul-mini-btn';
      refreshBtn.innerHTML = 'تحديث البيانات 🔄';
      refreshBtn.onclick = async () => {
        refreshBtn.disabled = true;
        try {
          await fetchAllSystemLocations(true);
          if (typeof loadDashboard === 'function') await loadDashboard();
          if (typeof loadClients === 'function') await loadClients();
          if (typeof loadListings === 'function') await loadListings();
          if (typeof loadRequests === 'function') await loadRequests();
          if (typeof loadDeals === 'function') await loadDeals();
          if (typeof loadLocations === 'function') await loadLocations();
          showToast('تم تحديث البيانات');
        } finally {
          refreshBtn.disabled = false;
        }
      };
      nav.appendChild(refreshBtn);
    } else {
      refreshBtn.classList.add('tawasul-mini-btn');
    }

    let dedupBtn = document.getElementById('global-dedup-btn');
    if (!dedupBtn) {
      dedupBtn = document.createElement('button');
      dedupBtn.id = 'global-dedup-btn';
      dedupBtn.type = 'button';
      dedupBtn.className = 'btn btn-accent tawasul-mini-btn';
      dedupBtn.innerHTML = 'المكررات 🔍';
      dedupBtn.onclick = () => inspectAllSystemDuplicates(dedupBtn);
      nav.appendChild(dedupBtn);
    } else {
      dedupBtn.innerHTML = 'المكررات 🔍';
      dedupBtn.classList.add('tawasul-mini-btn');
    }

    if (!document.getElementById('global-matches-btn')) {
      const matchesBtn = document.createElement('button');
      matchesBtn.id = 'global-matches-btn';
      matchesBtn.type = 'button';
      matchesBtn.className = 'btn btn-primary tawasul-mini-btn';
      matchesBtn.innerHTML = 'المتطابقات 🎯';
      matchesBtn.onclick = () => {
        const card = document.getElementById('matches-card');
        if (card) {
          card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        } else {
          window.location.href = 'index.html#matches-card';
        }
      };
      nav.appendChild(matchesBtn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(applyHeaderTweaks, 50));
  } else {
    setTimeout(applyHeaderTweaks, 50);
  }
})();
