import { initArm } from './arm.js';

const EMAIL = 'bhavyajindal830@gmail.com';
const WEB3FORMS_KEY = 'b71eef2f-3372-4b6a-b440-5973caaa6494'; // public form key, safe in the browser

function initCopy() {
  const button = document.getElementById('copy');
  const label = button.textContent;
  button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      button.textContent = 'Email address copied';
    } catch {
      button.textContent = 'Copy blocked, select the address above';
    }
    setTimeout(() => { button.textContent = label; }, 3000);
  });
}

function initForm() {
  const form = document.getElementById('contact-form');
  const status = document.getElementById('form-status');
  const submit = form.querySelector('[type=submit]');
  const problems = {
    name: 'Add your name.',
    email: 'Add an email address I can reply to, like name@example.com.',
    message: 'Write a message.',
  };

  form.addEventListener('input', (e) => e.target.removeAttribute('aria-invalid'));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { name, email, topic, message } = form.elements;
    const wrong = [name, email, message].filter((f) => !f.value.trim() || !f.checkValidity());
    [name, email, message].forEach((f) => f.toggleAttribute('aria-invalid', false));
    if (wrong.length) {
      wrong.forEach((f) => f.setAttribute('aria-invalid', 'true'));
      status.textContent = problems[wrong[0].id];
      wrong[0].focus();
      return;
    }

    submit.disabled = true;
    submit.textContent = 'Sending';
    status.textContent = '';
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: WEB3FORMS_KEY,
          subject: `Portfolio: ${topic.value}, from ${name.value.trim()}`,
          from_name: 'Bhavya Portfolio',
          name: name.value.trim(),
          email: email.value.trim(),
          message: message.value.trim(),
        }),
      });
      if (!(await res.json()).success) throw new Error('rejected');
      form.reset();
      status.textContent = 'Message sent. I’ll reply by email.';
    } catch {
      status.textContent = `Your message wasn't sent. Try again, or email ${EMAIL}.`;
    } finally {
      submit.disabled = false;
      submit.textContent = 'Send message';
    }
  });
}

function initFilters() {
  const buttons = [...document.querySelectorAll('.filters button')];
  const items = [...document.querySelectorAll('#work [data-kind]')];
  buttons.forEach((button) => button.addEventListener('click', () => {
    const kind = button.dataset.filter;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
    items.forEach((el) => { el.hidden = kind !== 'all' && !el.dataset.kind.split(' ').includes(kind); });
  }));
}

// Each project has its own address (#sajag, #offerline), so a project can be
// linked to directly and the browser's Back button closes it.
function initSheets() {
  const sheets = [...document.querySelectorAll('.sheet')];
  const slug = (sheet) => sheet.id.replace('sheet-', '');
  let openedHere = false;

  const close = () => {
    if (openedHere) history.back();
    else { history.replaceState(null, '', '#work'); sync(); }
    openedHere = false;
  };

  function sync() {
    const wanted = sheets.find((s) => `#${slug(s)}` === location.hash);
    sheets.forEach((s) => { if (s !== wanted && s.open) s.close(); });
    if (wanted && !wanted.open) { wanted.showModal(); wanted.scrollTop = 0; }
  }

  sheets.forEach((sheet, i) => {
    const next = sheets[(i + 1) % sheets.length];
    const bar = document.createElement('div');
    bar.className = 'sheet-bar';
    const [shut, forward] = ['Close', `Next: ${next.querySelector('h2').textContent}`].map((label) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      bar.append(b);
      return b;
    });
    sheet.prepend(bar);
    shut.addEventListener('click', close);
    forward.addEventListener('click', () => { history.replaceState(null, '', `#${slug(next)}`); sync(); });
    sheet.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
    sheet.addEventListener('click', (e) => { if (e.target === sheet) close(); });
  });

  document.querySelectorAll('[data-open]').forEach((tile) => tile.addEventListener('click', () => { openedHere = sheets.some((s) => `#${slug(s)}` === tile.getAttribute('href')); }));
  addEventListener('hashchange', sync);
  addEventListener('popstate', sync);
  sync();
}

function initNav() {
  const links = [...document.querySelectorAll('.panel nav a')];
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  const mark = () => {
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 4;
    let current = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * 0.45) current = i; });
    if (atEnd) current = links.length - 1;
    links.forEach((a, i) => (i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
  };
  addEventListener('scroll', mark, { passive: true });
  mark();
}

// The 3D gallery loads after the page, and only where it can run well.
// Without it the introduction is a normal section and nothing is lost.
async function initTour() {
  const section = document.querySelector('.tour');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!document.createElement('canvas').getContext('webgl2')) return;
  try {
    const { startTour, SCREENS } = await import('./tour.js');
    const jump = scrollY > innerHeight * 0.5 ? document.documentElement.scrollHeight : 0;
    section.style.setProperty('--screens', SCREENS + 1);
    section.classList.add('live');
    if (jump) scrollBy({ top: document.documentElement.scrollHeight - jump, behavior: 'instant' });
    const get = (id) => document.getElementById(id);
    await startTour({ section, view: get('view'), hero: section.querySelector('.hero'), ui: { room: get('room'), open: get('open'), bar: get('track'), fade: get('fade') } });
  } catch (error) {
    section.classList.remove('live');
    console.error('Gallery unavailable', error);
  }
}

initArm();
initTour();
initCopy();
initForm();
initFilters();
initSheets();
initNav();
