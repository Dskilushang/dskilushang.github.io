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
const projectForm = document.querySelector('#project-form');
const projectList = document.querySelector('#projects-list');
const projectStatus = document.querySelector('#projects-status');
const projectFormStatus = document.querySelector('#project-form-status');
const serviceForm = document.querySelector('#service-form');
const serviceList = document.querySelector('#services-list');
const serviceStatus = document.querySelector('#services-status');
const serviceFormStatus = document.querySelector('#service-form-status');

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
  target.classList.remove('is-success');
  target.classList.add('is-error');
  target.textContent = error?.message || 'Une erreur est survenue. Réessaie.';
}
function setStatus(target, message, success = false) {
  target.classList.toggle('is-success', success);
  target.classList.toggle('is-error', !success);
  target.textContent = message;
}
function slugify(value) {
  return value.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

async function loadProjects() {
  projectList.replaceChildren();
  const { data, error } = await supabase.from('projects')
    .select('id,title,slug,summary,description,category,is_published,position,created_at,updated_at')
    .order('position', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;

  if (!data?.length) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = 'Aucun projet enregistré. Utilise « Nouveau projet » pour ajouter le premier.';
    projectList.append(empty);
    return;
  }

  for (const project of data) {
    const row = document.createElement('article');
    row.className = 'project-row';

    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = project.title;
    const meta = document.createElement('div');
    meta.className = 'project-meta-line';
    const category = document.createElement('p');
    category.textContent = [project.category || 'Sans catégorie', '/' + project.slug, 'Position ' + project.position].join(' · ');
    const state = document.createElement('span');
    state.className = 'project-state' + (project.is_published ? ' is-published' : '');
    state.textContent = project.is_published ? 'Publié' : 'Brouillon';
    meta.append(category, state);
    const summary = document.createElement('p');
    summary.textContent = project.summary || 'Aucun résumé';
    info.append(title, meta, summary);

    const actions = document.createElement('div');
    actions.className = 'project-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Modifier';
    edit.addEventListener('click', () => beginEdit(project));
    const publish = document.createElement('button');
    publish.type = 'button';
    publish.textContent = project.is_published ? 'Dépublier' : 'Publier';
    publish.addEventListener('click', () => togglePublish(project));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'danger';
    remove.textContent = 'Supprimer';
    remove.addEventListener('click', () => deleteProject(project));
    actions.append(edit, publish, remove);
    row.append(info, actions);
    projectList.append(row);
  }
}

function resetProjectForm() {
  projectForm.reset();
  document.querySelector('#project-id').value = '';
  document.querySelector('#project-position').value = '0';
  document.querySelector('#project-slug').dataset.manual = 'false';
  projectForm.hidden = true;
  setStatus(projectFormStatus, '', true);
}
function beginEdit(project) {
  document.querySelector('#project-id').value = project.id;
  document.querySelector('#project-title').value = project.title;
  document.querySelector('#project-slug').value = project.slug;
  document.querySelector('#project-slug').dataset.manual = 'true';
  document.querySelector('#project-category').value = project.category || '';
  document.querySelector('#project-position').value = String(project.position ?? 0);
  document.querySelector('#project-summary').value = project.summary || '';
  document.querySelector('#project-description').value = project.description || '';
  document.querySelector('#project-published').checked = project.is_published;
  projectForm.hidden = false;
  setStatus(projectFormStatus, 'Modification du projet : ' + project.title, true);
  projectForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function togglePublish(project) {
  const { error } = await supabase.from('projects')
    .update({ is_published: !project.is_published })
    .eq('id', project.id);
  if (error) return reportError(projectStatus, error);
  setStatus(projectStatus, project.is_published ? 'Projet dépublié.' : 'Projet publié.', true);
  try { await refreshProjectData(); } catch (err) { reportError(projectStatus, err); }
}
async function deleteProject(project) {
  const accepted = window.confirm('Supprimer définitivement le projet « ' + project.title + ' » ? Cette action est irréversible.');
  if (!accepted) return;
  const { error } = await supabase.from('projects').delete().eq('id', project.id);
  if (error) return reportError(projectStatus, error);
  setStatus(projectStatus, 'Projet supprimé.', true);
  if (document.querySelector('#project-id').value === project.id) resetProjectForm();
  try { await refreshProjectData(); } catch (err) { reportError(projectStatus, err); }
}
async function refreshProjectData() {
  const { count, error } = await supabase.from('projects').select('*', { count: 'exact', head: true });
  if (error) throw error;
  document.querySelector('#projects-count').textContent = String(count ?? 0);
  await loadProjects();
}

projectForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = projectForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  setStatus(projectFormStatus, 'Enregistrement en cours…', true);
  const id = document.querySelector('#project-id').value;
  const payload = {
    title: document.querySelector('#project-title').value.trim(),
    slug: slugify(document.querySelector('#project-slug').value),
    category: document.querySelector('#project-category').value.trim(),
    position: Number.parseInt(document.querySelector('#project-position').value || '0', 10),
    summary: document.querySelector('#project-summary').value.trim(),
    description: document.querySelector('#project-description').value.trim(),
    is_published: document.querySelector('#project-published').checked
  };
  if (!payload.title || !payload.slug || !Number.isInteger(payload.position) || payload.position < 0) {
    submit.disabled = false;
    return setStatus(projectFormStatus, 'Vérifie le titre, le slug et la position.', false);
  }

  const query = id
    ? supabase.from('projects').update(payload).eq('id', id)
    : supabase.from('projects').insert(payload);
  const { error } = await query;
  submit.disabled = false;
  if (error) return reportError(projectFormStatus, error);
  resetProjectForm();
  setStatus(projectStatus, id ? 'Projet modifié avec succès.' : 'Projet créé avec succès.', true);
  try { await refreshProjectData(); } catch (err) { reportError(projectStatus, err); }
});

document.querySelector('#new-project').addEventListener('click', () => {
  resetProjectForm();
  projectForm.hidden = false;
  document.querySelector('#project-title').focus();
  projectForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.querySelector('#cancel-project').addEventListener('click', resetProjectForm);
document.querySelector('#project-title').addEventListener('input', (event) => {
  const slug = document.querySelector('#project-slug');
  if (slug.dataset.manual !== 'true') slug.value = slugify(event.target.value);
});
document.querySelector('#project-slug').addEventListener('input', (event) => {
  event.target.dataset.manual = 'true';
});


async function loadServices() {
  serviceList.replaceChildren();
  const { data, error } = await supabase.from('services')
    .select('id,title,slug,description,is_visible,position,created_at,updated_at')
    .order('position', { ascending: true })
    .order('created_at', { ascending: false });
  if (error) throw error;

  if (!data?.length) {
    const empty = document.createElement('p');
    empty.className = 'muted small';
    empty.textContent = 'Aucun service enregistré. Utilise « Nouveau service » pour ajouter le premier.';
    serviceList.append(empty);
    return;
  }

  for (const service of data) {
    const row = document.createElement('article');
    row.className = 'service-row';
    const info = document.createElement('div');
    const title = document.createElement('h3');
    title.textContent = service.title;
    const meta = document.createElement('div');
    meta.className = 'project-meta-line';
    const details = document.createElement('p');
    details.textContent = ['/' + service.slug, 'Position ' + service.position].join(' · ');
    const state = document.createElement('span');
    state.className = 'project-state' + (service.is_visible ? ' is-published' : '');
    state.textContent = service.is_visible ? 'Visible' : 'Masqué';
    meta.append(details, state);
    const description = document.createElement('p');
    description.textContent = service.description || 'Aucune description';
    info.append(title, meta, description);

    const actions = document.createElement('div');
    actions.className = 'service-actions';
    const edit = document.createElement('button');
    edit.type = 'button';
    edit.textContent = 'Modifier';
    edit.addEventListener('click', () => beginServiceEdit(service));
    const visibility = document.createElement('button');
    visibility.type = 'button';
    visibility.textContent = service.is_visible ? 'Masquer' : 'Afficher';
    visibility.addEventListener('click', () => toggleServiceVisibility(service));
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'danger';
    remove.textContent = 'Supprimer';
    remove.addEventListener('click', () => deleteService(service));
    actions.append(edit, visibility, remove);
    row.append(info, actions);
    serviceList.append(row);
  }
}

function resetServiceForm() {
  serviceForm.reset();
  document.querySelector('#service-id').value = '';
  document.querySelector('#service-position').value = '0';
  document.querySelector('#service-visible').checked = true;
  document.querySelector('#service-slug').dataset.manual = 'false';
  serviceForm.hidden = true;
  setStatus(serviceFormStatus, '', true);
}
function beginServiceEdit(service) {
  document.querySelector('#service-id').value = service.id;
  document.querySelector('#service-title').value = service.title;
  document.querySelector('#service-slug').value = service.slug;
  document.querySelector('#service-slug').dataset.manual = 'true';
  document.querySelector('#service-position').value = String(service.position ?? 0);
  document.querySelector('#service-description').value = service.description || '';
  document.querySelector('#service-visible').checked = service.is_visible;
  serviceForm.hidden = false;
  setStatus(serviceFormStatus, 'Modification du service : ' + service.title, true);
  serviceForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
}
async function refreshServiceData() {
  const { count, error } = await supabase.from('services').select('*', { count: 'exact', head: true });
  if (error) throw error;
  document.querySelector('#services-count').textContent = String(count ?? 0);
  await loadServices();
}
async function toggleServiceVisibility(service) {
  const { error } = await supabase.from('services')
    .update({ is_visible: !service.is_visible })
    .eq('id', service.id);
  if (error) return reportError(serviceStatus, error);
  setStatus(serviceStatus, service.is_visible ? 'Service masqué.' : 'Service affiché.', true);
  try { await refreshServiceData(); } catch (err) { reportError(serviceStatus, err); }
}
async function deleteService(service) {
  const accepted = window.confirm('Supprimer définitivement le service « ' + service.title + ' » ? Cette action est irréversible.');
  if (!accepted) return;
  const { error } = await supabase.from('services').delete().eq('id', service.id);
  if (error) return reportError(serviceStatus, error);
  setStatus(serviceStatus, 'Service supprimé.', true);
  if (document.querySelector('#service-id').value === service.id) resetServiceForm();
  try { await refreshServiceData(); } catch (err) { reportError(serviceStatus, err); }
}

serviceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const submit = serviceForm.querySelector('button[type="submit"]');
  submit.disabled = true;
  setStatus(serviceFormStatus, 'Enregistrement en cours…', true);
  const id = document.querySelector('#service-id').value;
  const payload = {
    title: document.querySelector('#service-title').value.trim(),
    slug: slugify(document.querySelector('#service-slug').value),
    description: document.querySelector('#service-description').value.trim(),
    position: Number.parseInt(document.querySelector('#service-position').value || '0', 10),
    is_visible: document.querySelector('#service-visible').checked
  };
  if (!payload.title || !payload.slug || !Number.isInteger(payload.position) || payload.position < 0) {
    submit.disabled = false;
    return setStatus(serviceFormStatus, 'Vérifie le nom, le slug et la position.', false);
  }
  const query = id
    ? supabase.from('services').update(payload).eq('id', id)
    : supabase.from('services').insert(payload);
  const { error } = await query;
  submit.disabled = false;
  if (error) return reportError(serviceFormStatus, error);
  resetServiceForm();
  setStatus(serviceStatus, id ? 'Service modifié avec succès.' : 'Service créé avec succès.', true);
  try { await refreshServiceData(); } catch (err) { reportError(serviceStatus, err); }
});

document.querySelector('#new-service').addEventListener('click', () => {
  resetServiceForm();
  serviceForm.hidden = false;
  document.querySelector('#service-title').focus();
  serviceForm.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.querySelector('#cancel-service').addEventListener('click', resetServiceForm);
document.querySelector('#service-title').addEventListener('input', (event) => {
  const slug = document.querySelector('#service-slug');
  if (slug.dataset.manual !== 'true') slug.value = slugify(event.target.value);
});
document.querySelector('#service-slug').addEventListener('input', (event) => {
  event.target.dataset.manual = 'true';
});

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
  await loadProjects();
  await loadServices();
  dashboardStatus.textContent = 'Connexion sécurisée et lecture des données réussies.';
}

loginForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const button = loginForm.querySelector('button[type="submit"]');
  button.disabled = true;
  loginStatus.textContent = 'Connexion en cours…';
  const formData = new FormData(loginForm);
  const email = formData.get('email').toString().trim();
  const password = formData.get('password').toString();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  button.disabled = false;
  if (error) return reportError(loginStatus, error);
  try { await loadDashboard(data.user); }
  catch (err) { reportError(loginStatus, err); }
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

supabase.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_OUT') showLogin('Session fermée.');
  if (event === 'PASSWORD_RECOVERY') {
    showLogin('Lien de récupération détecté. Le changement de mot de passe sera traité dans une prochaine étape.');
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
