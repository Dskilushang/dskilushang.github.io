import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://uqamxvqfyhghakztqyrz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6eEikGvrbsBfWsEctT_7Aw_MO8yDUW5';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
});

const loginPanel = document.querySelector('#login-panel');
const dashboard = document.querySelector('#dashboard');
const loginForm = document.querySelector('#login-form');
const loginStatus = document.querySelector('#login-status');
const dashboardStatus = document.querySelector('#dashboard-status');
const stats = document.querySelector('#stats');

function showLogin(message = '') {
  loginPanel.hidden = false;
  dashboard.hidden = true;
  loginStatus.textContent = message;
}
function showDashboard(email) {
  loginPanel.hidden = true;
  dashboard.hidden = false;
  document.querySelector('#admin-email').textContent = email || 'Session propriétaire';
}
function reportError(target, error) {
  console.error(error);
  target.textContent = error?.message || 'Une erreur est survenue. Réessaie.';
}
async function loadDashboard(user) {
  const { data: isAdmin, error: roleError } = await supabase.rpc('is_site_admin');
  if (roleError) throw roleError;
  if (isAdmin !== true) {
    await supabase.auth.signOut();
    showLogin('Ce compte ne possède pas les droits administrateur.');
    return;
  }

  showDashboard(user.email);
  dashboardStatus.textContent = 'Droits propriétaire confirmés. Lecture des indicateurs…';

  const tables = ['projects', 'services', 'media_assets', 'navigation_items'];
  const results = await Promise.all(tables.map((table) =>
    supabase.from(table).select('*', { count: 'exact', head: true })
  ));
  const failed = results.find((result) => result.error);
  if (failed) throw failed.error;

  ['projects-count','services-count','media-count','navigation-count'].forEach((id, index) => {
    document.getElementById(id).textContent = String(results[index].count ?? 0);
  });
  stats.hidden = false;
  dashboardStatus.textContent = 'Connexion sécurisée et lecture des données réussies.';
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  loginStatus.textContent = 'Connexion en cours…';
  const email = new FormData(loginForm).get('email').toString().trim();
  const password = new FormData(loginForm).get('password').toString();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  button.disabled = false;
  if (error) return reportError(loginStatus, error);
  try {
    await loadDashboard(data.user);
  } catch (err) {
    reportError(loginStatus, err);
  }
});

document.querySelector('#forgot-password').addEventListener('click', async () => {
  const email = document.querySelector('#email').value.trim();
  if (!email) {
    loginStatus.textContent = 'Saisis ton adresse e-mail avant de demander la réinitialisation.';
    return;
  }
  loginStatus.textContent = 'Envoi de la demande…';
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: 'https://dskilushang.github.io/admin.html'
  });
  loginStatus.textContent = error ? error.message : 'Si cette adresse correspond à un compte, un e-mail de réinitialisation sera envoyé.';
});

document.querySelector('#logout').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();
  if (error) return reportError(dashboardStatus, error);
  showLogin('Session fermée.');
});

supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT') showLogin('Session fermée.');
  if (event === 'PASSWORD_RECOVERY') {
    showLogin('Lien de récupération détecté. La mise à jour du mot de passe sera ajoutée dans une prochaine étape.');
  }
});

const { data: { session }, error: sessionError } = await supabase.auth.getSession();
if (sessionError) reportError(loginStatus, sessionError);
else if (session?.user) {
  try { await loadDashboard(session.user); }
  catch (err) { reportError(loginStatus, err); }
} else {
  showLogin();
}