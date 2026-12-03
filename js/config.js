const SUPABASE_URL = 'https://qoglmvqnpinovpckerqq.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable__oJCOLrbYbP9Sqfc75-ztg_cR3FuE4-';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

function formatMoney(val) {
  if (val === null || val === undefined || val === '') return '—';
  return Number(val).toLocaleString('ar-SA') + ' ريال';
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
  el.textContent = msg;
  el.style.backgroundColor = isError ? '#b91c1c' : '#15803d';
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 3500);
}

// --- أدوات مشتركة لجلب المواقع وتعبئة المناطق والمدن والأحياء في كل الصفحات ---
let systemLocationsCache = [];

function cleanLocText(val) {
  return (val || '').trim().replace(/\s+/g, ' ');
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

// حقن زر التحديث تلقائياً في شريط التنقل (Header) لجميع الصفحات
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
