const SUPABASE_URL = 'https://qoglmvqnpinovpckerqq.supabase.co
';

const SUPABASE_ANON_KEY = 'sb_publishable__oJCOLrbYbP9Sqfc75-ztg_cR3FuE4-';

const supabaseClient =
window.supabase.createClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY
);

const DB = {

  clients: [],

  contacts: [],

  listings: [],

  requests: [],

  deals: [],

  locations: []

};

function v(id) {

  return document
    .getElementById(id)
    ?.value
    ?.trim() || "";

}

function n(id) {

  return Number(
    document
      .getElementById(id)
      ?.value || 0
  );

}

function go(screen) {

  document
    .querySelectorAll(".view")
    .forEach(v =>
      v.classList.remove(
        "active"
      )
    );

  document
    .getElementById(
      "v-" + screen
    )
    ?.classList.add(
      "active"
    );

}

async function loadData() {

  const clients =
    await supabaseClient
      .from("clients")
      .select("*");

  const contacts =
    await supabaseClient
      .from("client_contacts")
      .select("*");

  const listings =
    await supabaseClient
      .from("listings")
      .select("*");

  const requests =
    await supabaseClient
      .from("requests")
      .select("*");

  const deals =
    await supabaseClient
      .from("deals")
      .select("*");

  const locations =
    await supabaseClient
      .from("locations")
      .select("*");

  DB.clients =
    clients.data || [];

  DB.contacts =
    contacts.data || [];

  DB.listings =
    listings.data || [];

  DB.requests =
    requests.data || [];

  DB.deals =
    deals.data || [];

  DB.locations =
    locations.data || [];
}

window.addEventListener(
  "load",
  loadData
);
