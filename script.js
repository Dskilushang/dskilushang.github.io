const menuToggle = document.querySelector('.menu-toggle');
const siteNav = document.querySelector('.site-nav');

menuToggle?.addEventListener('click', () => {
  const open = siteNav.classList.toggle('is-open');
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
});

document.querySelectorAll('.site-nav a').forEach((link) => {
  link.addEventListener('click', () => {
    siteNav?.classList.remove('is-open');
    menuToggle?.setAttribute('aria-expanded', 'false');
    menuToggle?.setAttribute('aria-label', 'Ouvrir le menu');
  });
});

document.querySelectorAll('.filter-btn').forEach((button) => {
  button.addEventListener('click', () => {
    document.querySelector('.filter-btn.active')?.classList.remove('active');
    button.classList.add('active');
    const filter = button.dataset.filter;

    document.querySelectorAll('.project-card').forEach((card) => {
      card.hidden = filter !== 'all' && card.dataset.category !== filter;
    });
  });
});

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
  lastFocusedProject?.focus();
}

document.querySelectorAll('.project-image').forEach((project) => {
  project.addEventListener('click', () => {
    lastFocusedProject = project;
    lightboxImage.src = project.dataset.image;
    lightboxImage.alt = project.dataset.title || 'Aperçu du projet';
    lightboxTitle.textContent = project.dataset.title || '';
    lightboxDescription.textContent = project.dataset.description || '';
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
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
  whatsappLink.className = 'button button-dark';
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
