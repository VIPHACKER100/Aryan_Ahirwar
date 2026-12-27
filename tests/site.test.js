import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import axe from 'axe-core';

let browser;
before(async () => { browser = await chromium.launch(); });
after(async () => { await browser?.close(); });

async function visit(t, { width = 1440, path = '', blocked = false, mock } = {}) {
  const page = await browser.newPage({
    viewport: { width, height: 800 }, reducedMotion: 'reduce', isMobile: width <= 540, hasTouch: true,
  });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  t.after(async () => {
    await page.close();
    assert.deepEqual(errors, []);
  });
  page.setDefaultTimeout(8000);
  await page.addInitScript(blocked => {
    if (blocked) Object.defineProperty(window, 'localStorage', {
      get() { throw new DOMException('Storage denied', 'SecurityError'); },
    });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
  }, blocked);
  // All external requests are intercepted, including form submissions.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return mock?.(route, url) ?? route.abort();
    const file = url.pathname.slice(1) || 'index.html';
    if (!existsSync(file)) {
      errors.push(file);
      return route.abort();
    }
    return route.fulfill({ path: file });
  });
  await page.goto('http://localhost/' + path);
  return page;
}

for (const path of ['', 'about.html', 'research.html', 'skills.html', 'projects.html', 'training.html', 'faq.html', 'contact.html', 'research/smart-energy-iot.html']) {
  test('links, structured data, accessible markup and manual copy on /' + path, async t => {
    const page = await visit(t, { path });
    if (path === 'about.html') assert.equal(await page.locator('#certificates li').count(), 6);
    if (path === 'projects.html') assert.deepEqual(
      await page.locator('#featured-projects h3').allTextContents(), ['Inkflow ↗', 'DarkWin']);
    const links = await page.evaluate(() => {
      document.querySelectorAll('script[type="application/ld+json"]').forEach(el => JSON.parse(el.textContent));
      return [...document.links].filter(a => a.origin === location.origin).map(a => a.href);
    });
    for (const href of links) {
      const { pathname, hash } = new URL(href);
      assert.ok(existsSync(pathname.slice(1) || 'index.html'), href);
      if (hash && pathname === '/' + path) assert.equal(await page.locator(hash).count(), 1, href);
    }
    await page.evaluate(axe.source);
    const issues = await page.evaluate(async () =>
      (await axe.run()).violations.map(v => [v.id, v.nodes[0].target]));
    assert.deepEqual(issues, []);
    assert.equal(await page.locator('main h1').count(), 1);
    if (!path.startsWith('research/')) {
      assert.equal(await page.locator('main > section').count(), 1);
      assert.equal(await page.getAttribute('header a[aria-current]', 'href'), path || 'index.html');
      await page.setViewportSize({ width: 320, height: 800 });
      await page.click('#drawer-open');
      await page.click('#lang-toggle');
      await page.keyboard.press('Escape');
      if (path === 'faq.html') assert.match(await page.textContent('#faq summary'), /आर्यन/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      await page.click('#drawer-open');
      await page.click('#lang-toggle');
      await page.keyboard.press('Escape');
      if (path !== 'research.html') return;
    } else {
      await page.setViewportSize({ width: 320, height: 800 });
      await page.click('#lang-toggle');
      assert.match(await page.textContent('.research-abstract'), /कक्षा/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    }
    await page.click('#copy-bibtex-btn');
    assert.match(await page.inputValue('.manual-copy'), /@article/);
    await page.click('#copy-apa-btn');
    assert.match(await page.inputValue('.manual-copy'), /doi.org/);
  });
}

test('touch navigation, language switching and content fit', async t => {
  const page = await visit(t, { width: 320 });
  for (const width of [320, 360, 390, 430, 540, 541, 768, 820, 1024, 1100, 1101, 1280, 1321, 1440, 1601]) {
    await page.setViewportSize({ width, height: 800 });
    if (width === 320) {
      await page.tap('#drawer-open');
      await page.tap('.Drawer-links a[href="projects.html"]');
      await page.waitForURL('**/projects.html');
      assert.equal(await page.isVisible('#mobile-drawer'), false);
      await page.tap('#drawer-open');
      await page.locator('.Drawer-scroller').evaluate(el => el.scrollTo({ left: el.scrollWidth, behavior: 'instant' }));
      await page.waitForSelector('#mobile-drawer', { state: 'hidden' });
    }
    if (width <= 1100) {
      await page.tap('#drawer-open');
      assert.equal(await page.getAttribute('#drawer-open', 'aria-expanded'), 'true');
      if (width <= 540) {
        await page.tap('#lang-toggle');
        assert.ok(await page.isVisible('#audio-toggle'));
        assert.equal(await page.getAttribute('html','lang'), 'hi');
        await page.tap('#lang-toggle');
        assert.ok(await page.locator('#repo-search-input').count());
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('#mobile-drawer', { state: 'hidden' });
    }
    await page.waitForFunction(() => document.querySelector('header').offsetHeight <= 88);
    const overflow = await page.evaluate(width => {
      for (const section of document.querySelectorAll('section')) section.style.contentVisibility = 'visible';
      return [...document.querySelectorAll('header button, header a, main article, main input, main button, main a')]
        .filter(el => el.getBoundingClientRect().right > width + 1).map(el => el.id || el.className);
    }, width);
    assert.deepEqual(overflow, [], 'overflow at ' + width + ': ' + overflow);
  }
});

test('blocked storage, offline search, keyboard focus and contact validation', async t => {
  let submissions = 0;
  const page = await visit(t, { path: 'projects.html', blocked: true, mock(route, url) {
    if (url.hostname === 'api.web3forms.com') submissions++;
    return route.abort();
  } });
  assert.equal(await page.locator('.repo-card').count(), 9);
  await page.fill('#repo-search-input', 'ReconMaster');
  assert.equal(await page.locator('.repo-card').count(), 1);
  assert.equal(await page.isVisible('#repo-show-more'), false);
  await page.goto('http://localhost/about.html');
  await page.fill('#cli-input', 'hel');
  await page.keyboard.press('Tab');
  assert.equal(await page.inputValue('#cli-input'), 'help');
  for (const key of ['Tab', 'Shift+Tab']) {
    await page.focus('#cli-input');
    await page.keyboard.press(key);
    assert.notEqual(await page.evaluate(() => document.activeElement.id), 'cli-input');
  }
  await page.click('#lang-toggle');
  assert.equal(await page.getAttribute('html', 'lang'), 'hi');
  await page.fill('#cli-input', 'bibtex');
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('#term-screen'), /उद्धरण चुनकर/);
  await page.goto('http://localhost/contact.html');
  await page.click('#lang-toggle');
  await page.fill('#contact-name', '  ');
  await page.fill('#contact-email', 'test@example.org');
  await page.fill('#contact-message', '  ');
  await page.click('#contact-submit-btn');
  assert.equal(await page.locator('#contact-form [aria-invalid=true]').count(), 2);
  assert.equal(submissions, 0);
  assert.equal(await page.locator('.field-error:not(:empty)').count(), 2);
  assert.match(await page.textContent('#contact-message-error'), /संदेश/);
  await page.fill('#contact-name', 'Test');
  await page.fill('#contact-message', 'Local test');
  await page.click('#contact-submit-btn');
  await page.click('#contact-fallback-actions button');
  assert.match(await page.inputValue('.manual-copy'), /Local test/);
  assert.equal(submissions, 1);
  await page.fill('#contact-message', 'New draft');
  assert.equal(await page.locator('#contact-fallback-actions a').count(), 0);
  assert.equal(await page.locator('.field-error:not(:empty)').count(), 0);
});

test('pagination, zero stars, show all and cache', async t => {
  const pages = [];
  const page = await visit(t, { path: 'projects.html', mock(route, url) {
    if (url.hostname !== 'api.github.com') return route.abort();
    if (!url.pathname.endsWith('/repos')) return route.fulfill({ json: { public_repos: 101, followers: 0 } });
    const n = Number(url.searchParams.get('page'));
    pages.push(n);
    return route.fulfill({ json: Array.from({ length: n === 1 ? 100 : 1 }, (_, i) => ({
      name: 'example-' + n + '-' + i, html_url: 'https://github.com/example/repo', stargazers_count: 0,
    })) });
  } });
  await page.waitForSelector('#repo-show-more');
  assert.equal(await page.textContent('#stat-stars'), '0');
  assert.equal(await page.textContent('#stat-followers'), '0');
  await page.click('#repo-show-more');
  assert.equal(await page.locator('.repo-card').count(), 101);
  await page.reload();
  assert.match(await page.textContent('#repo-sync-status'), /CACHED/);
  assert.deepEqual(pages, [1, 2]);
});

test('successful relay clears fields and rejected clipboard offers manual copy', async t => {
  const page = await visit(t, { path: 'contact.html', mock(route, url) {
    if (url.hostname === 'api.web3forms.com') {
      return route.fulfill({ json: { success: true }, headers: { 'access-control-allow-origin': '*' } });
    }
    return route.abort();
  } });
  await page.fill('#contact-name', 'Test');
  await page.fill('#contact-email', 'test@example.org');
  await page.fill('#contact-message', 'Local test');
  await page.click('#contact-submit-btn');
  await page.waitForSelector('#contact-form-status.success');
  assert.equal(await page.inputValue('#contact-message'), '');
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: async () => { throw new Error('Denied'); } },
  }));
  await page.click('#copy-email-trigger');
  assert.match(await page.inputValue('.manual-copy'), /@/);
});

test('hero art, terminal shortcut and unavailable 3D fallback', async t => {
  const page = await visit(t);
  assert.ok(await page.locator('.identity-visual img').evaluate(img => img.naturalWidth > 0));
  await page.click('#webgl-toggle');
  await page.waitForSelector('#webgl-toggle[aria-pressed="false"]');
  assert.equal(await page.locator('.identity-visual img').evaluate(img => getComputedStyle(img).opacity), '1');
  await page.click('#terminal-link');
  await page.waitForURL('**/about.html#cli-input');
  await page.waitForSelector('#cli-input:focus');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'cli-input');
  await page.keyboard.type('help');
  await page.keyboard.press('Enter');
  assert.match(await page.textContent('#term-screen'), /Available Commands/);
});

test('bilingual quiz keeps progress, explains answers and restarts', async t => {
  const page = await visit(t);
  await page.click('#primary-nav a[href="training.html"]');
  await page.waitForSelector('#primary-nav a[href="training.html"][aria-current="page"]');
  assert.equal(await page.locator('#primary-nav [aria-current]').count(), 1);
  const options = page.locator('#practice-choices button');
  await options.nth(1).click();
  assert.match(await page.textContent('#practice-feedback'), /Correct/);
  await page.click('#lang-toggle');
  assert.match(await page.textContent('#practice-feedback'), /सही जवाब/);
  await page.click('#practice-next');
  await options.nth(2).click();
  assert.equal(await page.locator('#practice-choices .incorrect').count(), 1);
  await page.click('#practice-next');
  await options.nth(2).click();
  assert.match(await page.textContent('#practice-feedback'), /2\/3/);
  await page.click('#practice-next');
  assert.equal(await page.textContent('#practice-count'), '01 / 03');
  assert.equal(await page.locator('#practice-choices button:enabled').count(), 3);
  await page.setViewportSize({ width: 320, height: 700 });
  await options.first().click();
  assert.ok(await page.locator('#practice-next').evaluate(el => {
    const rect = el.getBoundingClientRect();
    return rect.right <= innerWidth && rect.top >= 0 && rect.bottom <= innerHeight;
  }));
});

test('resetting an empty search restores the catalog and input focus', async t => {
  const page = await visit(t, { path: 'projects.html', width: 390 });
  await page.click('[data-filter="tools"]');
  await page.fill('#repo-search-input', 'no-such-project-123');
  await page.click('.reset-search');
  assert.equal(await page.locator('.repo-card').count(), 9);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'repo-search-input');
  assert.equal(await page.getAttribute('[data-filter="all"]', 'aria-pressed'), 'true');
});

test('skills, terminal help, FAQ and contact shortcuts work from the keyboard', async t => {
  const page = await visit(t);
  await page.click('#primary-nav a[href="about.html"]');
  await page.click('.terminal-help');
  assert.match(await page.textContent('#term-screen'), /Available Commands/);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'cli-input');
  await page.click('#primary-nav a[href="skills.html"]');
  await page.locator('.skill-row summary').nth(2).press('Enter');
  assert.equal(await page.locator('.skill-row[open]').count(), 1);
  assert.equal(await page.getAttribute('.skill-row[open] progress', 'value'), '88');
  await page.goto('http://localhost/#faq');
  await page.waitForURL('**/faq.html');
  await page.click('#faq-toggle');
  assert.equal(await page.locator('.faq-item[open]').count(), 5);
  await page.click('#faq-toggle');
  assert.equal(await page.locator('.faq-item[open]').count(), 0);
  await page.click('#faq-contact summary');
  await page.click('#faq-contact .faq-jump');
  await page.waitForURL('**/contact.html');
  await page.fill('#contact-message', 'My existing draft');
  await page.click('[data-i18n="topic.training"]');
  assert.equal(await page.inputValue('#contact-subject'), 'Hindi workshop');
  assert.equal(await page.inputValue('#contact-message'), 'My existing draft');
  await page.click('.footer-top');
  await page.waitForURL('**/contact.html#page-top');
});

test('mobile project view persists and preview restores focus', async t => {
  const page = await visit(t, {path: 'projects.html', width: 390});
  await page.click('[data-view="list"]');
  await page.reload();
  assert.equal(await page.getAttribute('[data-view="list"]', 'aria-pressed'), 'true');
  await page.fill('#repo-search-input', 'ReconMaster');
  await page.click('.preview-project');
  assert.equal(await page.textContent('#project-name'), 'ReconMaster');
  assert.match(await page.getAttribute('#project-source', 'href'), /github.com.*ReconMaster/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
  await page.keyboard.press('Escape');
  assert.equal(await page.isVisible('#project-dialog'), false);
  assert.equal(await page.evaluate(() => document.activeElement.className), 'preview-project');
  await page.click('[data-view="grid"]');
  assert.equal(await page.locator('.repo-card').count(), 1);
});

test('paper citation export matches the profile and prints without controls', async t => {
  const page = await visit(t, {path: 'research/smart-energy-iot.html'});
  const { research } = JSON.parse(readFileSync('data/profile.json', 'utf8'));
  assert.equal(await page.textContent('#citation-preview'), research.apa);
  const exported = page.waitForEvent('download');
  await page.click('#export-bibtex');
  const file = await exported;
  assert.equal(file.suggestedFilename(), 'smart-energy-iot.bib');
  assert.equal(readFileSync(await file.path(), 'utf8').trim(), research.bibtex.trim());
  await page.emulateMedia({media: 'print'});
  assert.equal(await page.isVisible('#print-paper'), false);
  assert.equal(await page.isVisible('#citation-preview'), true);
});
