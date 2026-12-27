import { translate } from './i18n.js';
/**
 * Modern Navigation Suite:
 * 1. Native modal <dialog> swipe navigation drawer with scroll-snap + fallbacks
 * 2. Legacy bookmark support
 * 3. Compositor-only scroll-progress scaleX fallback when animation-timeline is unsupported
 */
export function initNavigation() {
  initSwipeDrawer();
  // Keep bookmarks from the former single-page site working.
  function followBookmark() {
    if (!document.getElementById('hero')) return;
    const id = location.hash.slice(1);
    if (id === 'hero-terminal') location.replace('about.html#cli-input');
    else if (id.startsWith('faq-')) location.replace('faq.html' + location.hash);
    else if (['about', 'research', 'skills', 'projects', 'training', 'faq', 'contact'].includes(id)) {
      location.replace(id + '.html');
    }
  }
  followBookmark();
  window.addEventListener('hashchange', followBookmark);
  initFAQ();
  initScrollProgressFallback();
}

function initSwipeDrawer() {
  const drawer = document.getElementById('mobile-drawer');
  const openBtn = document.getElementById('drawer-open');
  if (!drawer || !openBtn) return;

  const scroller = drawer.querySelector('.Drawer-scroller');
  const sheet = drawer.querySelector('.Drawer-sheet');
  const closeBtn = document.getElementById('drawer-close');
  if (!scroller || !sheet) return;

  // Move the existing controls so their state and listeners survive resizing.
  const settings = document.createElement('div');
  settings.className = 'drawer-settings';
  sheet.querySelector('.Drawer-footer').prepend(settings);
  const controls = document.querySelectorAll('.nav-actions .hud-toggle-btn');
  const narrow = matchMedia('(max-width: 540px)');
  function placeControls() {
    if (narrow.matches) settings.append(...controls);
    else openBtn.parentElement.prepend(...controls);
  }
  narrow.addEventListener('change', placeControls);
  placeControls();

  function openDrawer() {
    drawer.showModal();
    openBtn.setAttribute('aria-expanded', 'true');
    scroller.scrollTo({ left: 0, behavior: 'instant' });
  }

  function closeDrawer() {
    drawer.close();
  }

  drawer.addEventListener('close', () => {
    openBtn.setAttribute('aria-expanded', 'false');
  });
  // Native Escape and explicit close work independently of swipe geometry.
  scroller.addEventListener('scroll', () => {
    if (drawer.open && scroller.scrollLeft >= sheet.offsetWidth - 1) closeDrawer();
  }, { passive: true });

  openBtn.addEventListener('click', openDrawer);
  if (closeBtn) closeBtn.addEventListener('click', closeDrawer);

  // Light-dismiss when tapping outside the sheet (without using closedby="any")
  drawer.addEventListener('click', (event) => {
    if (!sheet.contains(event.target)) {
      closeDrawer();
    }
  });

  // Navigating via any link inside the drawer closes it cleanly
  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      closeDrawer();
    });
  });

  // Backdrop opacity fallback when scroll-driven animations are not supported
  if (!CSS.supports('animation-timeline: scroll()')) {
    scroller.addEventListener(
      'scroll',
      () => {
        const width = sheet.offsetWidth || 1;
        const ratio = Math.max(0, Math.min(1, 1 - scroller.scrollLeft / width));
        drawer.style.setProperty('--drawer-backdrop', ratio.toFixed(3));
      },
      { passive: true }
    );
  }
}

function initScrollProgressFallback() {
  const progressBar = document.getElementById('scroll-progress');
  if (!progressBar) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (CSS.supports('animation-timeline', 'scroll()')) return;

  let rafId = 0;
  function update() {
    rafId = 0;
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const ratio = scrollable > 0 ? Math.max(0, Math.min(1, window.scrollY / scrollable)) : 0;
    progressBar.style.transform = `scaleX(${ratio.toFixed(4)})`;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!rafId) rafId = requestAnimationFrame(update);
    },
    { passive: true }
  );
  update();
}

function initFAQ() {
  const toggle = document.getElementById('faq-toggle');
  const entries = [...document.querySelectorAll('.faq-item')];
  if (!toggle || !entries.length) return;
  function sync() {
    toggle.textContent = entries.every(item => item.open)
      ? translate('Collapse all −', 'सभी बंद करें −')
      : translate('Expand all +', 'सभी खोलें +');
  }
  toggle.addEventListener('click', () => {
    const expand = !entries.every(item => item.open);
    entries.forEach(item => { item.open = expand; });
    sync();
  });
  entries.forEach(item => item.addEventListener('toggle', sync));
  document.addEventListener('portfolio-language', sync);
  sync();
  toggle.hidden = false;
}
