import { readPreference, savePreference } from './preferences.js';
import { translate } from './i18n.js';

/**
 * GitHub repository cards:
 * - Zero innerHTML: builds every card strictly via DOM nodes & textContent
 * - Validates https:// URLs before assigning href
 * - Unified category resolution between filter & badge
 * - 30-minute localStorage TTL cache + AbortSignal.timeout(6000)
 * - Immediate curated snapshot, then live updates
 */
const CACHE_TTL_MS = 30 * 60 * 1000;
const INITIAL_VISIBLE_LIMIT = 9;

function isSafeHttpsUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function createSvgIcon(paths, size = 14, stroke = 'currentColor', fill = 'none') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('fill', fill);
  svg.setAttribute('stroke', stroke);
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');

  paths.forEach(({ tag, attrs }) => {
    const el = document.createElementNS(ns, tag);
    Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, String(v)));
    svg.appendChild(el);
  });
  return svg;
}

export function initReposDeck(profile) {
  const container = document.getElementById('repos-container');
  const syncStatus = document.getElementById('repo-sync-status');
  const searchInput = document.getElementById('repo-search-input');
  const sortSelect = document.getElementById('repo-sort-select');
  const filterBtns = document.querySelectorAll('#project-filters .filter-btn');
  const showMoreBtn = document.getElementById('repo-show-more');
  const showMoreWrap = document.getElementById('repo-show-more-wrap');
  const resultsLive = document.getElementById('repo-results-live');

  if (!container) return;

  const { blockList, featuredOrder, descriptions, categoryMap, fallback } = profile.repos;
  const cacheKey = `vh_github_cache_v3_${profile.identity.githubUser}`;
  const blockSet = new Set(blockList);
  const featuredRank = new Map(featuredOrder.map((name, idx) => [name, idx]));

  let currentRepoList = [...fallback];
  let currentFilter = 'all';
  let currentSearch = '';
  let currentSort = 'featured';
  let showAll = false;

  const switcher = document.querySelector('.view-switch');
  const dialog = document.getElementById('project-dialog');
  function setLayout(layout) {
    container.classList.toggle('list-view', layout === 'list');
    for (const button of switcher.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', String(button.dataset.view === layout));
    }
  }
  setLayout(readPreference('vh_projects_layout') === 'list' ? 'list' : 'grid');
  switcher.hidden = false;
  switcher.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    setLayout(button.dataset.view);
    savePreference('vh_projects_layout', button.dataset.view);
  });

  function preview(repo, description, url) {
    dialog.querySelector('#project-name').textContent = repo.name;
    dialog.querySelector('#project-description').textContent = description;
    dialog.querySelector('#project-source').href = url;
    const facts = dialog.querySelector('dl');
    facts.replaceChildren();
    const updated = Date.parse(repo.updated_at);
    const entries = [
      [translate('Language', 'भाषा'), repo.language],
      [translate('Stars', 'स्टार'), repo.stargazers_count],
      [translate('Forks', 'फ़ोर्क'), repo.forks_count],
      [translate('Last update', 'आखिरी अपडेट'), Number.isFinite(updated)
        ? new Date(updated).toLocaleDateString(document.documentElement.lang, { dateStyle: 'medium' })
        : null],
    ];
    for (const [key, value] of entries) {
      if (value == null) continue;
      const label = document.createElement('dt');
      const detail = document.createElement('dd');
      label.textContent = key;
      detail.textContent = String(value);
      facts.append(label, detail);
    }
    dialog.showModal();
  }

  // Single unified category resolver used by BOTH filtering and badge rendering
  function getRepoCategory(repo) {
    if (Object.hasOwn(categoryMap, repo.name)) {
      return categoryMap[repo.name];
    }
    const text = `${repo.name} ${repo.description || ''}`.toLowerCase();
    if (/(osint|recon|dork|subdomain|spider|enum)/.test(text)) return 'recon';
    if (/(ai|llm|ml|phish|vision|agent|neural|gpt)/.test(text)) return 'ai';
    return 'tools';
  }

  let lastStatus;
  function setStatusText(prefix, highlightText, highlightColor, suffix) {
    if (!syncStatus) return;
    lastStatus = [prefix, highlightText, highlightColor, suffix];
    if (document.documentElement.lang === 'hi') {
      const labels = {
        'CURATED SNAPSHOT': ['चुनिंदा प्रोजेक्ट', 'GitHub से आँकड़े लाए जा रहे हैं…'],
        'CACHED LIVE SYNC': ['सहेजी गई सूची', `${currentRepoList.length} प्रोजेक्ट`],
        'LIVE SYNC ACTIVE': ['GitHub से अपडेट', `${currentRepoList.length} प्रोजेक्ट`],
        'OFFLINE SNAPSHOT': ['ऑफ़लाइन सूची', 'GitHub से संपर्क नहीं हो सका।'],
      };
      [highlightText, suffix] = labels[highlightText];
    }
    const badge = document.createElement('span');
    badge.style.color = highlightColor;
    badge.textContent = highlightText;
    syncStatus.replaceChildren(
      document.createTextNode(`${prefix} `),
      badge,
      document.createTextNode(` • ${suffix}`)
    );
  }

  function buildRepoCard(repo) {
    const category = getRepoCategory(repo);
    const desc =
      repo.description ||
      descriptions[repo.name] ||
      'Security engineering module built by VIPHACKER.100.';
    const lang = repo.language || 'Code';
    const stars = Number.isFinite(repo.stargazers_count) ? repo.stargazers_count : 0;
    const isFeatured = featuredRank.has(repo.name);
    const safeUrl = isSafeHttpsUrl(repo.html_url)
      ? repo.html_url
      : `https://github.com/${profile.identity.githubUser}`;

    const card = document.createElement('article');
    card.className = 'surface-card repo-card';
    card.dataset.category = category;

    // Top block
    const top = document.createElement('div');
    top.className = 'repo-card-top';

    const header = document.createElement('div');
    header.className = 'repo-card-header';

    const title = document.createElement('h2');
    title.className = 'repo-title';
    title.appendChild(
      createSvgIcon(
        [
          { tag: 'path', attrs: { d: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20' } },
          {
            tag: 'path',
            attrs: { d: 'M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z' },
          },
        ],
        16,
        'var(--cyber-emerald)'
      )
    );
    title.appendChild(document.createTextNode(repo.name));

    if (isFeatured && !repo.fork) {
      const fBadge = document.createElement('span');
      fBadge.className = 'repo-badge featured-badge';
      fBadge.textContent = translate('Featured', 'प्रमुख');
      title.appendChild(fBadge);
    } else if (repo.fork) {
      const forkBadge = document.createElement('span');
      forkBadge.className = 'repo-badge';
      forkBadge.textContent = 'FORK';
      title.appendChild(forkBadge);
    }

    const starsEl = document.createElement('span');
    starsEl.className = 'repo-stars';
    starsEl.setAttribute('aria-label', `${stars} GitHub stars`);
    starsEl.appendChild(
      createSvgIcon(
        [
          {
            tag: 'polygon',
            attrs: {
              points:
                '12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2',
            },
          },
        ],
        13,
        'none',
        'currentColor'
      )
    );
    starsEl.appendChild(document.createTextNode(String(stars)));

    header.append(title, starsEl);

    const descEl = document.createElement('p');
    descEl.className = 'repo-desc';
    descEl.textContent = desc;
    descEl.lang = 'en';

    top.append(header, descEl);

    // Bottom block
    const bottom = document.createElement('div');
    bottom.className = 'repo-card-bottom';

    const tags = document.createElement('div');
    tags.className = 'repo-tags';
    [lang, category.toUpperCase()].forEach((tagText) => {
      const tag = document.createElement('span');
      tag.className = 'repo-tag';
      tag.textContent = tagText;
      tags.appendChild(tag);
    });

    const linksRow = document.createElement('div');
    linksRow.className = 'repo-links';

    const link = document.createElement('a');
    link.href = safeUrl;
    link.className = 'repo-link';
    link.target = '_blank';
    link.rel = 'noopener noreferrer';

    const linkText = document.createElement('span');
    linkText.textContent = translate('View on GitHub', 'सोर्स कोड देखें');
    const srContext = document.createElement('span');
    srContext.className = 'visually-hidden';
    srContext.textContent = ` for ${repo.name} on GitHub`;
    link.append(
      linkText,
      srContext,
      createSvgIcon([
        { tag: 'line', attrs: { x1: 7, y1: 17, x2: 17, y2: 7 } },
        { tag: 'polyline', attrs: { points: '7 7 17 7 17 17' } },
      ])
    );

    const details = document.createElement('button');
    details.className = 'preview-project';
    details.type = 'button';
    details.setAttribute('aria-haspopup', 'dialog');
    details.setAttribute('aria-label', translate(`Details for ${repo.name}`, `${repo.name} का विवरण`));
    details.textContent = translate('Details', 'विवरण');
    details.addEventListener('click', () => preview(repo, desc, safeUrl));
    linksRow.append(details, link);
    bottom.append(tags, linksRow);
    card.append(top, bottom);
    return card;
  }

  function renderRepos() {
    const query = currentSearch.trim().toLowerCase();
    const filtered = currentRepoList.filter((repo) => {
      if (currentFilter !== 'all' && getRepoCategory(repo) !== currentFilter) {
        return false;
      }
      if (!query) return true;
      const desc = (repo.description || descriptions[repo.name] || '').toLowerCase();
      const lang = (repo.language || '').toLowerCase();
      return (
        repo.name.toLowerCase().includes(query) ||
        desc.includes(query) ||
        lang.includes(query)
      );
    });

    const sorted = filtered.sort((a, b) => {
      if (currentSort === 'stars') {
        return (b.stargazers_count || 0) - (a.stargazers_count || 0);
      }
      if (currentSort === 'updated') {
        return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
      }
      // Default: featured flagship order first, then stars, then updated date
      const rankA = featuredRank.has(a.name) ? featuredRank.get(a.name) : 999;
      const rankB = featuredRank.has(b.name) ? featuredRank.get(b.name) : 999;
      if (rankA !== rankB) return rankA - rankB;
      const starDiff = (b.stargazers_count || 0) - (a.stargazers_count || 0);
      if (starDiff !== 0) return starDiff;
      return new Date(b.updated_at || 0).getTime() - new Date(a.updated_at || 0).getTime();
    });

    if (sorted.length === 0) {
      const emptyCard = document.createElement('div');
      emptyCard.className = 'surface-card';
      emptyCard.style.gridColumn = '1 / -1';
      emptyCard.style.textAlign = 'center';
      emptyCard.style.padding = '36px';

      const heading = document.createElement('div');
      heading.style.color = 'var(--cyber-amber)';
      heading.style.fontFamily = 'var(--font-mono)';
      heading.style.fontSize = '15px';
      heading.style.marginBottom = '8px';
      heading.textContent = translate('No matching projects', 'कोई प्रोजेक्ट नहीं मिला।');

      const hint = document.createElement('div');
      hint.style.color = 'var(--text-dim)';
      hint.style.fontSize = '14px';
      hint.textContent = translate('Try clearing your search query or switching categories.', 'खोज हटाएँ या दूसरी श्रेणी चुनें।');

      emptyCard.append(heading, hint);
      if (query || currentFilter !== 'all') {
        const reset = document.createElement('button');
        reset.type = 'button';
        reset.className = 'btn btn-outline reset-search';
        reset.textContent = translate('Clear search and filters', 'खोज और फ़िल्टर हटाएँ');
        reset.addEventListener('click', () => {
          currentSearch = '';
          currentFilter = 'all';
          showAll = false;
          if (searchInput) searchInput.value = '';
          filterBtns.forEach(btn => btn.setAttribute('aria-pressed', String(btn.dataset.filter === 'all')));
          renderRepos();
          searchInput?.focus();
        });
        emptyCard.append(reset);
      }
      container.replaceChildren(emptyCard);
      if (showMoreWrap) showMoreWrap.hidden = true;
      if (resultsLive) {
        resultsLive.textContent = translate('0 repositories matched your filter.', 'कोई प्रोजेक्ट नहीं मिला।');
      }
      return;
    }

    const visible = showAll || query ? sorted : sorted.slice(0, INITIAL_VISIBLE_LIMIT);
    const fragment = document.createDocumentFragment();
    visible.forEach((repo) => fragment.appendChild(buildRepoCard(repo)));
    container.replaceChildren(fragment);

    if (showMoreWrap && showMoreBtn) {
      const hasMore = !query && sorted.length > INITIAL_VISIBLE_LIMIT;
      showMoreWrap.hidden = !hasMore;
      if (hasMore) {
        showMoreBtn.textContent = showAll
          ? translate(`Show fewer projects`, `विशेष प्रोजेक्ट दिखाएँ (${INITIAL_VISIBLE_LIMIT})`)
          : translate(`Show all ${sorted.length} projects`, `सभी ${sorted.length} प्रोजेक्ट दिखाएँ`);
      }
    }

    if (resultsLive) {
      resultsLive.textContent = translate(`${visible.length} of ${sorted.length} projects`, `${sorted.length} में से ${visible.length} प्रोजेक्ट दिख रहे हैं।`);
    }

  }

  function applyTelemetryStats(userData, repoList) {
    const elRepos = document.getElementById('stat-repos');
    const elStars = document.getElementById('stat-stars');
    const elFollowers = document.getElementById('stat-followers');

    const totalStars = repoList.reduce((acc, r) => acc + (r.stargazers_count || 0), 0);
    if (elRepos) {
      elRepos.textContent = userData?.public_repos != null ? String(userData.public_repos) : `${repoList.length}+`;
    }
    if (elStars) {
      elStars.textContent = String(totalStars);
    }
    if (elFollowers) {
      elFollowers.textContent = userData?.followers != null ? String(userData.followers) : '—';
    }
  }

  document.addEventListener('portfolio-language', () => {
    renderRepos();
    if (lastStatus) setStatusText(...lastStatus);
  });

  // Controls binding
  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => b.setAttribute('aria-pressed', 'false'));
      btn.setAttribute('aria-pressed', 'true');
      currentFilter = btn.getAttribute('data-filter') || 'all';
      showAll = false;
      renderRepos();
    });
  });

  if (searchInput) {
    searchInput.addEventListener('input', (event) => {
      currentSearch = event.target.value;
      renderRepos();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', (event) => {
      currentSort = event.target.value;
      renderRepos();
    });
  }

  if (showMoreBtn) {
    showMoreBtn.addEventListener('click', () => {
      showAll = !showAll;
      renderRepos();
    });
  }

  // Show the bundled catalog before any network requests.
  applyTelemetryStats(null, currentRepoList);
  renderRepos();
  setStatusText('[*]', 'CURATED SNAPSHOT', 'var(--cyber-cyan)', 'Syncing live GitHub metrics...');

  // Check fresh localStorage cache first
  try {
    const cachedRaw = localStorage.getItem(cacheKey);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.savedAt < CACHE_TTL_MS && Array.isArray(cached.repos)) {
        currentRepoList = cached.repos.filter(repo => !blockSet.has(repo.name));
        applyTelemetryStats(cached.user, currentRepoList);
        renderRepos();
        setStatusText(
          '[+]',
          'CACHED LIVE SYNC',
          'var(--cyber-emerald)',
          `${currentRepoList.length} modules • api.github.com`
        );
        return;
      }
    }
  } catch {
    // Ignore storage access errors
  }

  // Fetch live GitHub data with AbortSignal.timeout
  const user = encodeURIComponent(profile.identity.githubUser);
  const fetchJson = async (url) => {
    const res = await fetch(url, {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    return res.json();
  };

  async function fetchRepositories() {
    const repos = new Map();
    for (let page = 1; ; page++) {
      const batch = await fetchJson(
        `https://api.github.com/users/${user}/repos?per_page=100&sort=updated&page=${page}`
      );
      if (!Array.isArray(batch)) return null;
      const previousSize = repos.size;
      for (const repo of batch) repos.set(repo.name, repo);
      if (batch.length < 100) return [...repos.values()];
      if (repos.size === previousSize) return null;
    }
  }

  Promise.all([
    fetchJson(`https://api.github.com/users/${user}`).catch(() => null),
    fetchRepositories().catch(() => null),
  ]).then(([userData, repoData]) => {
    if (Array.isArray(repoData)) {
      const cleaned = repoData
        .filter((r) => !blockSet.has(r.name))
        .map((r) => ({
          name: r.name,
          description: r.description,
          html_url: r.html_url,
          stargazers_count: r.stargazers_count,
          forks_count: r.forks_count,
          language: r.language,
          fork: Boolean(r.fork),
          updated_at: r.updated_at,
        }));

      currentRepoList = cleaned;
      applyTelemetryStats(userData, currentRepoList);
      renderRepos();
      setStatusText(
        '[+]',
        'LIVE SYNC ACTIVE',
        'var(--cyber-emerald)',
        `${cleaned.length} modules • ${new Date().toLocaleTimeString()} • api.github.com`
      );

      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({ savedAt: Date.now(), user: userData, repos: cleaned })
        );
      } catch {
        // Quota or private browsing mode
      }
    } else {
      applyTelemetryStats(userData, currentRepoList);
      setStatusText(
        '[*]',
        'OFFLINE SNAPSHOT',
        'var(--cyber-amber)',
        'Verified Flagship Catalog (GitHub API rate-limited or offline)'
      );
    }
  });
}
