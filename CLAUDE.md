# Rules for this repository

ABILITYHIRE is a job platform for people with disabilities, in English and Arabic. Flask and MariaDB in `website/`, React and TypeScript in `frontend/`. Accessibility wins over every other goal.

## Verify before every commit

```bash
python -m pytest tests/unit
cd frontend
npm run lint && npm run typecheck && npm run knip && npm run test && npm run e2e
```

The front end needs Node 22. All commands must pass without warnings. `IPHONE_BROWSER=chromium npm run e2e` runs the iPhone project on machines without WebKit.

## Build

- Search first, build second. Reuse the components in `frontend/src/components/`; never make a second version of one.
- Every feature works through the Flask JSON API. No screen depends on HTML rendered by the server.
- Every request goes through `frontend/src/api/`. Errors have a code; texts are translated in the front end.
- Keep the line endings of the Python and template files you edit (several use CRLF).
- Clear names, no needless comments, no dead code, no debug output. Every new path has a test.
- SQL always uses parameters. Check the role and the owner in every endpoint.
- Screens have stable URLs (`/jobs/123`, `/map?city=Irbid`).

## Design

- Read `docs/design-direction.md` first. The style guide is at `/design` in development.
- Colors only from the tokens in `frontend/src/styles/tokens.css`, sizes only in `rem`, logical properties only. `styleRules.test.ts` and `tokens.test.ts` enforce it.
- Teal marks only what can be used, gold only the tactile path and a few highlights. Headings, text and backgrounds are neutral. Nothing moves in the calm theme.
- Every status has a tone, an icon and text. Every place category has a color, an icon, a shape and a label in `frontend/src/places/placeCategories.ts`. Never use color alone; new categorical colors must pass the color vision test.
- One primary action per screen.
- Panels use `SidePanel`, questions use `ConfirmDialog`, messages use toasts. Never `alert`, `confirm` or `prompt`.
- Nothing disappears on a timer, nothing needs hover, and a swipe always has a button that does the same.

## Language

- Follow [docs/inclusive-language.md](docs/inclusive-language.md) in every text, in both languages. `test_inclusive_language.py` enforces it.
- Every text is in `frontend/src/i18n/en/` and `frontend/src/i18n/ar/`. Never use one key for two meanings.
- Arabic needs all six plural forms.
- Wrap names, numbers and Latin text in `<bdi>`.
- Mirror direction icons with `icon-directional`.

## Accessibility

- WCAG 2.2 AA, native HTML first, then React Aria.
- Each screen has one `h1` with `tabIndex={-1}` and calls `usePageTitle`. `RouteAnnouncer` moves focus and announces the page.
- Announce results, saves and errors politely. Never announce on each key press.
- The accessibility settings live in `frontend/src/preferences/`. They are set as `data-` attributes on `<html>` by the script in `index.html` before the page is drawn.
- The assistant answers only from the site's own data and never receives personal data.

## Mobile apps

- The same code becomes the iOS and Android apps with Capacitor. See `docs/mobile-apps.md`.
- Design at 360 px first. Touch targets are at least 48 × 48 px.
- Fixed elements respect `env(safe-area-inset-*)`.
- `frontend/src/navigation.ts` is the only list of main places. It feeds the bottom tabs and the header.
- Device features go through `frontend/src/platform/` only. Add a function to `types.ts` and to every platform.
- The web uses httpOnly cookies, the apps use bearer tokens in secure storage. Never put tokens in `localStorage`.
- Do not add the `ios/` and `android/` folders until the web is finished.

## Git

- Small Conventional Commits. Never push to `main`, force-push, merge or delete branches.
- Never commit `.env`, `.venv`, `node_modules`, `__pycache__`, `.pyc`, screenshots, data dumps or secrets.
