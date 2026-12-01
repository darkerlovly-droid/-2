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
async function refreshData(btn) {
  const originalText = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = 'جاري التحديث...';
  try {
    if (typeof loadClients === 'function') await loadClients();
    if (typeof loadListings === 'function') await loadListings();
    if (typeof loadRequests === 'function') await loadRequests();
    if (typeof loadDeals === 'function') await loadDeals();
    if (typeof loadLocations === 'function') await loadLocations();
    if (typeof loadDashboard === 'function') await loadDashboard();
    showToast('تم تحديث البيانات من السحابة');
  } finally {
    btn.disabled = false;
    btn.innerHTML = originalText;
  }
}
