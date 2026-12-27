import { initI18n } from './i18n.js';
import { bindCitations } from './clipboard.js';

const citations = JSON.parse(document.getElementById('profile-data').textContent);
bindCitations(citations);
initI18n();
document.getElementById('citation-preview').textContent = citations.apa;

const download = document.getElementById('export-bibtex');
download.hidden = false;
download.addEventListener('click', () => {
  const file = new Blob([citations.bibtex + '\n'], { type: 'application/x-bibtex;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'smart-energy-iot.bib';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
});

const print = document.getElementById('print-paper');
print.hidden = false;
print.addEventListener('click', () => window.print());
