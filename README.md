# WhoSabi — front-end build

A responsive progressive web app built screen-for-screen from the **WhoSabi — UI/UX Design**
Figma file (`02- UI & Prototype`, 11 mobile frames at 390 × 844).

React 19 + TypeScript + Vite. No UI framework, no CSS framework — every colour, size, radius and
gap comes from the Figma design-system pages, so the build can be diffed against the file.

---

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run preview    # serve dist/ on http://localhost:4173
```

Requires Node 20+.

## Deploy on Vercel

1. Push this folder to a GitHub repository.
2. In Vercel: **Add New → Project → Import** the repo.
3. Framework preset **Vite** is detected. Build command `npm run build`, output `dist`.
4. Deploy.

`vercel.json` already contains the SPA rewrite (so `/provider/ibukun-israel` resolves on a hard
reload), long-lived caching for hashed assets and fonts, and a `no-cache` rule for `sw.js` so the
service worker updates cleanly.

---

## Screens implemented

| # | Figma frame | Route | Notes |
|---|-------------|-------|-------|
| 01 | Splash screen / Mobile | `/` | 2.1 s brand splash, tap to skip |
| 02 | Welcome / Mobile | `/welcome` | overlapping hero cards, pills, dual CTA |
| 03 | Client Registration / Mobile | `/signup` | full validation, error/focus states, `?role=pro` variant |
| 04 | Phone verification / Mobile | `/verify-phone` | 6-box OTP, paste + auto-advance, 30 s resend |
| 05 | Login / Mobile | `/login` | reveal-password, inline errors, passkey entry |
| 06a | Forgot password / Mobile | `/forgot-password` | accepts email or phone |
| 06b | Verify recovery code / Mobile | `/verify-recovery` | masked identifier, countdown |
| 06c | Reset password / Mobile | `/reset-password` | match validation |
| 07 | Client home & Discovery / Mobile | `/home` | location pill, search, Ask Sabi card, categories, picks rail, crowd favourites, Pass |
| 08 | Sabi — AI Assistant / Mobile | `/sabi` | seeded thread, suggestion chips, composer, typed replies |
| 09 | Provider profile / Mobile | `/provider/:id` | about, specialties, portfolio, services, request flow |

Five providers from the design are wired as data: Damilola Oniru, Amaka Okafor, Precious Sani,
Ibukun Israel and Signature Spaces by Pepe.

### Live behaviour (not just static screens)

* Form validation with per-field errors, focus-on-first-error, 12 px helper/error copy.
* OTP paste, backspace and arrow-key handling; resend countdown restarts.
* Password reveal toggles; disabled/enabled send button in the composer.
* Sabi replies to whatever you type by matching against the provider data, shows a "finding
  matches" state, then returns result cards with follow-up chips.
* "Request service" opens a sheet (service, date, brief), writes a request to local storage, shows a
  confirmation toast, and the request appears under **My Jobs**.
* Bottom navigation, account sheet, notifications sheet, Pass sheet, terms/privacy sheets.
* Reduced-motion support, visible focus rings, `aria-live` toasts, labelled icon buttons.

---

## How fidelity was achieved

Everything was pulled from the Figma file itself rather than eyeballed:

* **Tokens** — `00- Design System / WhoSabi Colors`: Rasperry Red `#E61E3A` with the full
  100–900 ramp, Deep Ink `#191B24`, Cool Porcelain `#F5F6FA`, Cool Mist `#E8ECF3`, secondary
  `#5674C8`, accent `#E8B85B` and the semantic sets, mapped to CSS custom properties.
* **Type** — Plus Jakarta Sans, self-hosted as a subset variable font (49 KB total, no Google CDN),
  using the exact scale from `WhoSabi Typography` (32/40, 28/36, 24/32, 20/28, 16/24, 12/20, 12/16).
* **Icons** — the 30 glyphs used in the app (arrow, bell, pin, search, star, verified seal, house,
  compass, briefcase, ticket, sparkle, attachment, mic, send, fingerprint, Eye/EyeSlash, …) were
  exported as SVG path data from the Figma vectors and compiled into `src/components/Icons.tsx`.
  Nothing is a substitute icon font, and the Nigerian flag keeps its real colours.
* **Imagery** — the exact photos and the supplied logo files, exported from the file and converted to
  WebP at 2× display size (≈300 KB of imagery in total).
* **Geometry** — `tools/qa.mjs` drives headless Chromium at 390 × 844 and measures the built DOM
  against the Figma node coordinates. Current result: every probed element on the mobile screens sits
  within **0–2 px** of its Figma position (welcome, sign-up, verification, login, recovery, reset and
  the home page are exact; the provider page is within 5 px in the scrolled sections).

---

## Deliberate deviations (please read)

1. **No simulated iOS status bar or home indicator.** The frames draw `9:41`, signal, wifi and a home
   indicator because they are device frames. Rendering them inside a real browser or installed PWA
   would duplicate the OS chrome, so the app reserves safe-area insets instead. Screen content starts
   at the same offset it does in Figma (10 px below the status area).
2. **Desktop has no Figma source.** Mobile is a transcription; **tablet (≥ 640 px) and desktop
   (≥ 1024 px) layouts are my extension** of that system — split-screen auth with a brand panel, a
   desktop header with search and section nav, three-up grids, a sticky rail on the home page and a
   sticky booking card on the provider page. Review these as new design work, not as part of the file.
3. **The wireframe page is not built.** `01- Wireframes` (82 objects) was treated as scaffolding.
4. **Sabi is a local matcher, not a model.** It scores your words against the provider records and
   replies with matches; there is no AI API in this build.
5. **No backend.** Accounts, sessions and service requests live in `localStorage`. Nothing is sent
   anywhere, and any 6-digit code is accepted in this demo.
6. **Small additions for usability:** a "Request service" button under Services & Pricing (the frame
   stops before any call to action), request/jobs/account/notification sheets, and a toast system.
7. **Contrast caveat:** the design's 12 px muted text (`#72757D` on `#F5F6FA`) sits at ≈ 4.4:1. I kept
   the design values; if you want strict WCAG AA at that size, darken the muted token one step.

---

## QA tooling in this repo

```bash
npm run build
npm run preview &            # serves dist on :4173
node tools/qa.mjs http://127.0.0.1:4173     # screenshots + geometry report in qa/
node tools/flow.mjs http://127.0.0.1:4173   # 21 end-to-end assertions
```

`tools/qa.mjs` captures all 11 mobile screens at 2× plus 6 desktop screens, checks for broken images,
clipped text and horizontal overflow, and writes measured boxes to `qa/report.json`.
`tools/flow.mjs` walks sign-up → OTP → home → Sabi → request → My Jobs → login → password reset and
asserts the PWA manifest and service worker. Current status: **21/21 checks pass, 0 console errors.**

---

## Structure

```
public/            logo, photography (webp), fonts, PWA icons, manifest icons
src/
  components/      Icons (Figma vectors), Button, Fields, OtpInput, Sheet, Nav, AppFrame,
                   AuthShell, ProviderCard, Logo
  data/            providers + categories (design data) and the keyword matcher
  lib/             session/jobs store, toast, hooks (title, countdown, masking)
  screens/         one file per Figma frame
  styles/          fonts.css, tokens.css, base.css, components.css, screens.css
tools/             qa.mjs (visual + geometry), flow.mjs (end-to-end)
```

## PWA

`vite-plugin-pwa` generates the manifest and a Workbox service worker that precaches the app shell,
fonts and imagery (≈ 1 MB), so the app opens offline once installed. Icons: 192/512, maskable 512,
Apple touch icon, SVG favicon, plus shortcuts to Sabi and Browse.

## Accessibility

Labelled inputs and icon buttons, `aria-invalid`/`aria-describedby` on fields, focus-visible rings,
keyboard-trapped sheets with Escape to close and focus restored on close, `aria-live` toasts,
44 px+ touch targets, and a reduced-motion path. Not audited with a screen reader.
