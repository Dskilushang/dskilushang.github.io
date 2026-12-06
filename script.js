import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = 'https://uqamxvqfyhghakztqyrz.supabase.co';
const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_6eEikGvrbsBfWsEctT_7Aw_MO8yDUW5';
const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false }
});

const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

function closeMenu() {
  siteNav?.classList.remove('is-open');
  menuToggle?.setAttribute('aria-expanded', 'false');
  menuToggle?.setAttribute('aria-label', 'Ouvrir le menu');
}

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') !== 'true';
  siteNav?.classList.toggle('is-open', isOpen);
  menuToggle.setAttribute('aria-expanded', String(isOpen));
  menuToggle.setAttribute('aria-label', isOpen ? 'Fermer le menu' : 'Ouvrir le menu');
});

document.querySelectorAll('.site-nav a').forEach((link) => {
  link.addEventListener('click', closeMenu);
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu();
});

// Portfolio filters: keep the controls synchronized with visible project cards.
const filterBar = document.querySelector('.filter-bar');

function applyPortfolioFilter(filter, activeButton) {
  filterBar?.querySelectorAll('.filter-btn').forEach((filterButton) => {
    const active = filterButton === activeButton;
    filterButton.classList.toggle('is-active', active);
    filterButton.setAttribute('aria-pressed', String(active));
  });
  document.querySelectorAll('.project-card').forEach((card) => {
    card.hidden = filter !== 'all' && card.dataset.category !== filter;
  });
}

function categoryKey(value) {
  return String(value || '').normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
    .toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'autres';
}

filterBar?.querySelectorAll('.filter-btn').forEach((button) => {
  button.addEventListener('click', () => applyPortfolioFilter(button.dataset.filter, button));
});

async function loadPublishedProjects() {
  const grid = document.querySelector('.portfolio-grid');
  if (!grid) return;

  const { data: projects, error: projectsError } = await supabase.from('projects')
    .select('id,title,slug,summary,description,category,position,cover_media_id,created_at')
    .eq('is_published', true)
    .order('position', { ascending: true })
    .order('created_at', { ascending: false });
  if (projectsError) throw projectsError;
  if (!projects?.length) return;

  const mediaIds = [...new Set(projects.map((project) => project.cover_media_id).filter(Boolean))];
  if (!mediaIds.length) return;

  const { data: media, error: mediaError } = await supabase.from('media_assets')
    .select('id,storage_path,file_name,mime_type,alt_text,visibility')
    .in('id', mediaIds)
    .eq('visibility', 'public')
    .like('mime_type', 'image/%');
  if (mediaError) throw mediaError;

  const mediaById = new Map((media || []).map((asset) => [asset.id, asset]));
  const existingCategories = new Set(
    [...(filterBar?.querySelectorAll('.filter-btn') || [])].map((button) => button.dataset.filter)
  );
  let rendered = 0;

  for (const project of projects) {
    const asset = mediaById.get(project.cover_media_id);
    if (!asset) continue;

    const [bucket, ...pathParts] = String(asset.storage_path || '').split('/');
    const objectPath = pathParts.join('/');
    if (bucket !== 'portfolio-public' || !objectPath) continue;

    const imageUrl = supabase.storage.from(bucket).getPublicUrl(objectPath).data.publicUrl;
    const category = project.category || 'Autres';
    const key = categoryKey(category);

    if (!existingCategories.has(key) && filterBar) {
      const filterButton = document.createElement('button');
      filterButton.className = 'filter-btn';
      filterButton.type = 'button';
      filterButton.dataset.filter = key;
      filterButton.setAttribute('aria-pressed', 'false');
      filterButton.textContent = category;
      filterButton.addEventListener('click', () => applyPortfolioFilter(key, filterButton));
      filterBar.append(filterButton);
      existingCategories.add(key);
    }

    const card = document.createElement('article');
    card.className = 'project-card project-card-dynamic reveal';
    card.dataset.category = key;

    const imageButton = document.createElement('button');
    imageButton.className = 'project-image';
    imageButton.type = 'button';
    imageButton.dataset.image = imageUrl;
    imageButton.dataset.title = project.title || 'Projet';
    imageButton.dataset.description = project.summary || project.description || '';
    imageButton.setAttribute('aria-label', 'Agrandir le projet ' + (project.title || ''));

    const image = document.createElement('img');
    image.src = imageUrl;
    image.alt = asset.alt_text || project.title || asset.file_name;
    image.loading = 'lazy';

    const openLabel = document.createElement('span');
    openLabel.className = 'image-open';
    openLabel.setAttribute('aria-hidden', 'true');
    openLabel.textContent = 'Voir le projet ↗';
    imageButton.append(image, openLabel);

    const meta = document.createElement('div');
    meta.className = 'project-meta';
    const info = document.createElement('div');
    const type = document.createElement('span');
    type.className = 'project-type';
    type.textContent = String(category);
    const title = document.createElement('h3');
    title.textContent = project.title || 'Projet sans titre';
    info.append(type, title);

    const arrow = document.createElement('span');
    arrow.className = 'project-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    arrow.textContent = '↗';
    meta.append(info, arrow);
    card.append(imageButton, meta);
    grid.append(card);
    rendered += 1;

    if (window.portfolioRevealObserver) window.portfolioRevealObserver.observe(card);
    else card.classList.add('is-visible');
  }

  const count = filterBar?.querySelector('.filter-btn[data-filter="all"] span');
  if (count) count.textContent = String(2 + rendered).padStart(2, '0');
}

// Progressive reveal. Content remains visible when IntersectionObserver is unavailable.
const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-visible');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });

  revealItems.forEach((item) => revealObserver.observe(item));
  window.portfolioRevealObserver = revealObserver;
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

// Accessible project lightbox.
const lightbox = document.getElementById('lightbox');
const lightboxImage = document.getElementById('lightbox-img');
const lightboxTitle = document.getElementById('lightbox-title');
const lightboxDescription = document.getElementById('lightbox-description');
const lightboxClose = document.querySelector('.lightbox-close');
let lastFocusedProject = null;

function closeLightbox() {
  if (!lightbox?.classList.contains('is-open')) return;

  lightbox.classList.remove('is-open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('no-scroll');
  lastFocusedProject?.focus();
}

document.addEventListener('click', (event) => {
  const project = event.target.closest('.project-image');
  if (!project || !lightbox || !lightboxImage) return;

  lastFocusedProject = project;
  lightboxImage.src = project.dataset.image || '';
  lightboxImage.alt = project.dataset.title || 'Aperçu du projet';
  lightboxTitle.textContent = project.dataset.title || '';
  lightboxDescription.textContent = project.dataset.description || '';
  lightbox.classList.add('is-open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.classList.add('no-scroll');
  lightboxClose?.focus();
});

lightboxClose?.addEventListener('click', closeLightbox);
lightbox?.addEventListener('click', (event) => {
  if (event.target === lightbox) closeLightbox();
});

document.addEventListener('keydown', (event) => {
  if (!lightbox?.classList.contains('is-open')) return;

  if (event.key === 'Escape') {
    closeLightbox();
    return;
  }

  if (event.key === 'Tab') {
    event.preventDefault();
    lightboxClose?.focus();
  }
});

// Contact: preserve the validated WhatsApp and email hand-off workflow.
const contactForm = document.getElementById('contact-form');
const contactActions = document.getElementById('contact-actions');
const contactStatus = contactForm?.querySelector('.form-status');
const contactEmail = 'danielkilusisa@gmail.com';
const contactWhatsApp = '244945125149';

contactForm?.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!contactForm.reportValidity()) return;

  const formData = new FormData(contactForm);
  const name = String(formData.get('name') || '').trim();
  const email = String(formData.get('email') || '').trim();
  const message = String(formData.get('message') || '').trim();

  const subject = `Demande de projet — ${name}`;
  const body = [
    'Bonjour DSKILUSHANG DESIGNER,',
    '',
    `Nom : ${name}`,
    `E-mail : ${email}`,
    '',
    'Projet :',
    message
  ].join('\n');

  const encodedMessage = encodeURIComponent(body);
  const whatsappUrl = `https://wa.me/${contactWhatsApp}?text=${encodedMessage}`;
  const emailUrl = `mailto:${contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodedMessage}`;

  contactActions.replaceChildren();

  const whatsappLink = document.createElement('a');
  whatsappLink.className = 'button button-orange';
  whatsappLink.href = whatsappUrl;
  whatsappLink.target = '_blank';
  whatsappLink.rel = 'noopener noreferrer';
  whatsappLink.textContent = 'Continuer sur WhatsApp ↗';

  const emailLink = document.createElement('a');
  emailLink.className = 'button button-outline';
  emailLink.href = emailUrl;
  emailLink.textContent = 'Préparer un e-mail ↗';

  contactActions.append(whatsappLink, emailLink);
  contactActions.hidden = false;
  contactStatus.textContent = 'Votre message est prêt. Choisissez WhatsApp ou e-mail, puis confirmez son envoi dans l’application ouverte.';
  whatsappLink.focus();
});

// Keep the footer year current without requiring another annual edit.
const yearElement = document.getElementById('current-year');
if (yearElement) yearElement.textContent = String(new Date().getFullYear());


// Load CMS projects after the static portfolio is ready. Existing showcase cards remain as fallback.
loadPublishedProjects().catch((error) => {
  console.warn('La galerie dynamique n’a pas pu être chargée ; les réalisations statiques restent visibles.', error);
});
