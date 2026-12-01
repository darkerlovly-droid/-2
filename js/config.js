// إعدادات الاتصال بـ Supabase - مكتب تواصل العقاري
const SUPABASE_URL = 'https://qoglmvqnpinovpckerqq.supabase.co
';
const SUPABASE_ANON_KEY = 'sb_publishable__oJCOLrbYbP9Sqfc75-ztg_cR3FuE4-';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// دالة تنسيق الأرقام والعملة
function formatMoney(val) {
  if (val === null || val === undefined || val === '') return '—';
  return Number(val).toLocaleString('ar-SA') + ' ريال';
}

// دالة تنسيق التاريخ والوقت في أعمدة منفصلة
function splitDateTime(isoString) {
  if (!isoString) return { date: '—', time: '—' };
  const d = new Date(isoString);
  return {
    date: d.toLocaleDateString('ar-SA'),
    time: d.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' })
  };
}

// إظهار التنبيهات
function showToast(msg, isError = false) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.style.backgroundColor = isError ? '#b91c1c' : '#15803d';
  el.style.display = 'block';
  setTimeout(() => { el.style.display = 'none'; }, 3500);
}
