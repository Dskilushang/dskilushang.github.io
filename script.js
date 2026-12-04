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

// Portfolio filters: the active state is also exposed to assistive technologies.
document.querySelectorAll('.filter-btn').forEach((button) => {
  button.addEventListener('click', () => {
    const filter = button.dataset.filter;

    document.querySelectorAll('.filter-btn').forEach((filterButton) => {
      const active = filterButton === button;
      filterButton.classList.toggle('is-active', active);
      filterButton.setAttribute('aria-pressed', String(active));
    });

    document.querySelectorAll('.project-card').forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.category !== filter;
    });
  });
});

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

document.querySelectorAll('.project-image').forEach((project) => {
  project.addEventListener('click', () => {
    if (!lightbox || !lightboxImage) return;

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
