import { translate } from './i18n.js';
import { bindCopy } from './clipboard.js';

/**
 * Accessible Contact Form Controller:
 * - Replaces broken mailto: POST with Web3Forms AJAX submission when configured
 * - When unconfigured (static preview), gracefully prepares a copyable payload +
 *   verified Email / WhatsApp dispatch buttons so messages never silently vanish
 * - Includes honeypot spam check, ValidityState focus routing, and role="status" announcements
 */
export function initContactForm(profile, audio) {
  const form = document.getElementById('contact-form');
  const submitBtn = document.getElementById('contact-submit-btn');
  const submitLabel = document.getElementById('contact-submit-label');
  const statusEl = document.getElementById('contact-form-status');
  const fallbackActions = document.getElementById('contact-fallback-actions');
  if (!form || !statusEl) return;

  // Enable custom JS validation messaging while preserving native validation when JS is unavailable
  form.noValidate = true;
  const fields = Array.from(form.querySelectorAll('input[required], textarea[required]'));

  const subjectInput = form.elements.namedItem('subject');
  const topics = form.querySelector('.topic-options');
  if (topics && subjectInput) {
    topics.hidden = false;
    topics.addEventListener('click', event => {
      const choice = event.target.closest('button');
      if (!choice) return;
      subjectInput.value = choice.textContent;
      subjectInput.dispatchEvent(new Event('input', { bubbles: true }));
      subjectInput.focus();
    });
  }

  const isValid = (field) => field.value.trim() !== '' && field.checkValidity();

  function validate(field) {
    const error = document.getElementById(field.id + '-error');
    if (isValid(field)) {
      field.removeAttribute('aria-invalid');
      error.textContent = '';
      return;
    }
    field.setAttribute('aria-invalid', 'true');
    const messages = {
      name: translate('Enter your name.', 'अपना नाम लिखें।'),
      email: translate('Enter a valid email address.', 'सही ईमेल पता लिखें।'),
      message: translate('Write a message before sending.', 'भेजने से पहले संदेश लिखें।'),
    };
    error.textContent = messages[field.name];
  }

  fields.forEach((field) => {
    const error = document.createElement('span');
    error.id = field.id + '-error';
    error.className = 'field-error';
    field.setAttribute('aria-describedby', error.id);
    field.after(error);
    field.addEventListener('blur', () => {
      if (field.value) validate(field);
    });
    field.addEventListener('input', () => {
      if (field.hasAttribute('aria-invalid')) validate(field);
    });
  });

  document.addEventListener('portfolio-language', () => {
    fields.filter(field => field.hasAttribute('aria-invalid')).forEach(validate);
  });

  form.addEventListener('input', () => {
    // A previously prepared message must never send stale details.
    fallbackActions?.replaceChildren();
    statusEl.replaceChildren();
  });

  function setStatus(kind, message) {
    statusEl.className = `form-status ${kind}`;
    statusEl.textContent = message;
  }

  function renderDirectFallback(name, email, subject, message) {
    if (!fallbackActions) return;
    const formatted = `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\n\n${message}`;
    const mailtoHref =
      `mailto:${profile.contact.email}?subject=${encodeURIComponent(`[VIPHACKER.100] ${subject}`)}` +
      `&body=${encodeURIComponent(formatted)}`;
    const waHref = `${profile.contact.whatsappUrl}?text=${encodeURIComponent(
      `Hi Aryan (${subject}) — from ${name} (${email}):\n${message}`
    )}`;

    const mailLink = document.createElement('a');
    mailLink.className = 'btn btn-secondary btn-sm';
    mailLink.href = mailtoHref;
    mailLink.textContent = translate('Open in Email App', 'ईमेल ऐप खोलें');

    const waLink = document.createElement('a');
    waLink.className = 'btn btn-primary btn-sm';
    waLink.href = waHref;
    waLink.target = '_blank';
    waLink.rel = 'noopener noreferrer';
    waLink.textContent = translate('Send via WhatsApp', 'WhatsApp पर भेजें');

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'btn btn-outline btn-sm';
    copyBtn.textContent = translate('Copy Message', 'संदेश कॉपी करें');
    bindCopy(copyBtn, statusEl.id, formatted, translate('Message copied.', 'संदेश कॉपी हो गया।'), audio);

    fallbackActions.replaceChildren(mailLink, waLink, copyBtn);
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitBtn?.disabled) return;
    if (fallbackActions) fallbackActions.replaceChildren();

    // Honeypot check (checkbox or text)
    const botField = form.querySelector('input[name="botcheck"]');
    if (botField && (botField.type === 'checkbox' ? botField.checked : botField.value.trim() !== '')) {
      setStatus('success', '[+] Transmission acknowledged.');
      form.reset();
      return;
    }

    // Native constraint validation + focus first invalid field
    const firstInvalid = fields.find((f) => !isValid(f));
    if (firstInvalid) {
      fields.forEach(validate);
      setStatus('error', translate('[!] Please complete all required fields with a valid email address.', 'सभी ज़रूरी फ़ील्ड भरें और सही ईमेल पता दें।'));
      firstInvalid.focus();
      audio.error();
      return;
    }

    const formData = new FormData(form);
    const name = String(formData.get('name') || '').trim();
    const email = String(formData.get('email') || '').trim();
    const subject = String(formData.get('subject') || '').trim() || 'Portfolio Inquiry';
    const message = String(formData.get('message') || '').trim();

    const accessKey = String(
      formData.get('access_key') || profile.contact.web3formsAccessKey || ''
    ).trim();
    if (!accessKey) {
      setStatus(
        'info',
        translate('[+] Message prepared! Choose WhatsApp, your Email App, or Copy below to dispatch immediately.', 'संदेश तैयार है। WhatsApp, ईमेल या कॉपी चुनें।')
      );
      renderDirectFallback(name, email, subject, message);
      audio.success();
      return;
    }

    if (submitBtn) submitBtn.disabled = true;
    if (submitLabel) submitLabel.textContent = translate('Transmitting...', 'भेज रहे हैं…');

    try {
      // Use FormData (CORS simple request, no OPTIONS preflight) per Web3Forms best practice
      const payload = new FormData();
      payload.append('access_key', accessKey);
      payload.append('name', name);
      payload.append('from_name', name);
      payload.append('email', email);
      payload.append('subject', `[VIPHACKER.100] ${subject}`);
      payload.append('message', message);

      const response = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        body: payload,
        signal: AbortSignal.timeout(10000),
      });

      const result = await response.json();
      if (response.ok && result.success) {
        setStatus('success', translate('[+] Transmission delivered! Aryan will respond via email or WhatsApp.', 'संदेश भेज दिया गया।'));
        form.reset();
        fields.forEach((f) => f.removeAttribute('aria-invalid'));
        audio.success();
      } else {
        throw new Error(result.message || 'Relay rejected payload');
      }
    } catch {
      setStatus(
        'error',
        translate('[!] Direct relay unavailable right now. Dispatch instantly via WhatsApp or Email below:', 'संदेश नहीं भेजा जा सका। नीचे WhatsApp या ईमेल चुनें।')
      );
      renderDirectFallback(name, email, subject, message);
      audio.error();
    } finally {
      if (submitBtn) submitBtn.disabled = false;
      if (submitLabel) submitLabel.textContent = translate('Send message', 'संदेश भेजें');
    }
  });
}
