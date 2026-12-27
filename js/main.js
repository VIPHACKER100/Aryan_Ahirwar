import { CyberAudio, initAudioControls } from './audio.js';
import { initWebGLController } from './webgl.js';
import { initNavigation } from './navigation.js';
import { initTerminal } from './terminal.js';
import { initReposDeck } from './repos.js';
import { initContactForm } from './contact.js';
import { initPractice } from './practice.js';
import { initI18n } from './i18n.js';
import { bindCopy, bindCitations } from './clipboard.js';

function start(init, ...args) {
  try {
    return init(...args);
  } catch (error) {
    console.error(`Failed to initialize ${init.name}`, error);
  }
}

const profile = JSON.parse(document.getElementById('profile-data').textContent);
start(initAudioControls);
start(initNavigation);
start(initWebGLController);
const i18n = start(initI18n);
start(initTerminal, profile, CyberAudio, i18n);
start(initReposDeck, profile);
start(initPractice);
start(initContactForm, profile, CyberAudio);

bindCopy('copy-phone-trigger', 'copy-phone-toast', profile.contact.phoneHref, 'Phone number copied.', CyberAudio);
bindCopy('copy-email-trigger', 'copy-toast', profile.contact.email, 'Email address copied.', CyberAudio);
bindCitations(profile.research, CyberAudio);

document.getElementById('terminal-link').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  document.getElementById('hero-terminal').scrollIntoView({ block: 'center' });
  document.getElementById('cli-input').focus({ preventScroll: true });
});

const clock = document.getElementById('local-time');
const indiaTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit',
});
function updateClock() {
  const now = new Date();
  clock.dateTime = now.toISOString();
  clock.textContent = `${indiaTime.format(now)} IST`;
  setTimeout(updateClock, 60000 - now.getTime() % 60000);
}
updateClock();
