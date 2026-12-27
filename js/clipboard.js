import { translate } from './i18n.js';
const timers = new WeakMap();

export function bindCopy(button, statusId, value, message, audio) {
  const trigger = typeof button === 'string' ? document.getElementById(button) : button;
  const status = document.getElementById(statusId);
  if (!trigger || !status) return;
  trigger.addEventListener('click', async () => {
    clearTimeout(timers.get(status));
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      const field = document.createElement('textarea');
      field.className = 'manual-copy';
      field.readOnly = true;
      field.value = value;
      field.setAttribute('aria-label', translate('Copy manually', 'खुद कॉपी करें'));
      status.replaceChildren(translate('Clipboard unavailable. Copy the selected text manually.', 'क्लिपबोर्ड उपलब्ध नहीं है। चुना हुआ टेक्स्ट कॉपी करें।'), field);
      field.focus();
      field.select();
      return;
    }
    status.textContent = translate(message, 'कॉपी हो गया।');
    const notice = status.firstChild;
    timers.set(status, setTimeout(() => {
      if (notice === status.firstChild) status.replaceChildren();
    }, 3200));
    audio?.success();
  });
}

export function bindCitations(research, audio) {
  bindCopy('copy-bibtex-btn', 'citation-status', research.bibtex, 'BibTeX copied.', audio);
  bindCopy('copy-apa-btn', 'citation-status', research.apa, 'APA citation copied.', audio);
  const year = document.getElementById('year-span');
  if (year) year.textContent = String(new Date().getFullYear());
}
