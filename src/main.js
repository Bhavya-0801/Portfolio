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

initArm();
initCopy();
initForm();
