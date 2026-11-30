const SUPABASE_URL =
  'https://xxxxxxxx.supabase.co';

const SUPABASE_ANON_KEY =
  'xxxxxxxxxxxxxxxxxxxxxxxx';

const supabaseClient =
  window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
