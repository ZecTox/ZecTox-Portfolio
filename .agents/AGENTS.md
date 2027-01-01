# ZecTox Portfolio: notes for agents

Static HTML, CSS and small ES modules, built by Vite, hosted on Vercel (pushes to `main` deploy).

- **Shell:** head, header and footer live in `partials/`. Edit there, then `npm run sync:shell`. Never edit between `<!-- shell:* -->` comments.
- **Styles:** `styles.css` imports `ui/*.css`. Tokens and shared components are in `ui/base.css`. Dark mode is `:root[data-theme='dark']`.
- **Scripts:** `ui/main.js` runs everywhere and loads a page module only when its `data-*` attribute is present.
- **Guides:** after adding or renaming an article run `npm run sync:blog-related`.
- **Before pushing:** `npm run check`.
- No inline styles, no CDN libraries, no scratch files in the repo. One h1 per page, no trailing slashes, titles up to 65 characters.
- **Honesty:** no invented numbers, reviews or experience. The Varsity: two pages, navigation and a star effect only.
