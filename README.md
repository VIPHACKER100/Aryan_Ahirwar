# VIPHACKER.100 — Aryan Ahirwar Portfolio

Official cybersecurity portfolio, peer-reviewed research dossier, and open-source tools hub for **Aryan Ahirwar (VIPHACKER.100)**.

## Architecture

Edit the shared header and footer in `templates/layout.html` and page content in `templates/<section>.html`. Run `python scripts/sync.py` to regenerate the eight root HTML files. The research article remains in `research/smart-energy-iot.html`.

Modular static web architecture engineered for fast First Contentful Paint, strict Content Security Policy compatibility, and WCAG 2.2 AA accessibility:

```text
├── index.html                      # Semantic HTML5 shell, SEO/GEO JSON-LD, <dialog> nav drawer
├── research/smart-energy-iot.html  # Dedicated Google Scholar landing page (Highwire citation_* tags)
├── css/
│   ├── tokens.css                  # Design tokens, WCAG AA contrast scale, standard scrollbars
│   ├── base.css                    # Reset, skip-link, :focus-visible, content-visibility, scroll-progress
│   ├── components.css              # Page navigation, Hero, Terminal, Skills (<progress>), Repos, FAQ, Contact
│   └── drawer.css                  # Native modal <dialog> swipe navigation drawer
├── js/
│   ├── main.js                     # Feature initialization and profile snapshot
│   ├── clipboard.js                # Shared citation and contact copying with manual fallback
│   ├── preferences.js              # Storage access with in-memory controller defaults
│   ├── webgl.js                    # Deferred Three.js r187 ESM cyber-globe (delta-time, visibility pause, 3D toggle)
│   ├── navigation.js               # <dialog> drawer controller, legacy bookmark handling, progress fallback
│   ├── practice.js                # Three-question bilingual quiz with local scoring
│   ├── terminal.js                 # IME-safe Cyber Shell (history, Tab autocomplete, BibTeX/security/lang commands)
│   ├── repos.js                    # GitHub project cards rendered with DOM nodes (30-min cache, AbortSignal.timeout, featured sort)
│   ├── contact.js                  # AJAX contact form (Web3Forms ready + graceful WhatsApp/Email/Copy fallback)
│   ├── audio.js                    # Web Audio synthesizer (async resume-safe)
│   ├── i18n.js                     # Bilingual English / हिन्दी (Hindi) switcher
│   └── research-page.js            # Citation copy utilities for the research page
├── data/profile.json               # Single source of truth for profile, research citations, & curated repos
├── assets/                         # Local WebP illustrations, site icons and social preview
├── .well-known/security.txt        # RFC 9116 responsible disclosure metadata
├── llms.txt / robots.txt / sitemap.xml / site.webmanifest
└── .github/workflows/pages.yml     # Automated validation & clean GitHub Pages artifact deploy
```

## Local Development

Serve the repository over HTTP (required for ES modules):

```bash
python -m http.server 8080
# or: npx serve .
```

Then open `http://localhost:8080`.

## Editing and testing

Edit `data/profile.json` and run `python scripts/sync.py` to refresh the embedded profile, paper citations and native contact form key. Commit the updated HTML with the JSON. This keeps the catalog usable when the profile endpoint or GitHub is unavailable. Update visible prose, static metadata, `llms.txt` and sitemap dates when the corresponding content changes.

The site runs directly over HTTP. Tests use Node 24, Python 3 and a local Chromium installation managed by Playwright.

```bash
python scripts/sync.py --check
npm ci --ignore-scripts
npx playwright-core install chromium
npm test
```

Browser tests intercept third-party requests, including form submissions. The GitHub Pages workflow runs them before staging the static site. The hero displays a local WebP illustration by default. Its 3D globe loads on demand and honors a saved preference. The renderer pauses when the hero leaves the viewport. The Open terminal link focuses the command input in About.

## Configuration Notes

1. **Direct Contact Form Delivery (Web3Forms)**:
   - Configured with your Web3Forms access key in `contact.html` (no-JS progressive fallback) and `data/profile.json` (`contact.web3formsAccessKey`).
   - Submissions relay directly via AJAX (`https://api.web3forms.com/submit`) with honeypot spam protection, and gracefully fall back to one-click **WhatsApp**, **Email App**, and **Copy Message** buttons if the network or relay is unreachable.
2. **Custom Domain (`aryanahirwar.in`)**:
   - All canonical URLs, Open Graph/Twitter cards, `sitemap.xml`, `robots.txt`, `llms.txt`, `.well-known/security.txt`, `assets/og-card.png`, and `CNAME` are configured for `https://aryanahirwar.in/`.
   - All internal asset links remain relative (`./...`), so local previews and staging paths work seamlessly.
3. **Response headers**
   - The root `_headers` file configures Netlify when the project root is published. GitHub Pages uses the existing staged artifact and in-page policies. If an edge proxy serves that artifact, mirror the rules from `_headers` there.
