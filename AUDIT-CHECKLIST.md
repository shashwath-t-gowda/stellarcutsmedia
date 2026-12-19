# StellarCutsMedia Website Audit Checklist

Audit date: 2026-12-19  
Scope: `index.html`, `styles.css`, `script.js`, `media/`, `images/`  
Overall verdict: **6.4/10** — strong creative prototype, not client-ready yet.

Use this as a working checklist. Tackle **Critical** items before sharing the site with prospects.

---

## Critical (ship blockers)

- [ ] **Remove all placeholder / unfinished portfolio content**
  - [ ] Remove or replace the 3rd podcast card (`Third podcast: link needed` / "Show name, what you did and one result") in `index.html`.
  - [ ] Remove or replace the documentary placeholder (`Documentary: link needed`) in `index.html`.
  - [ ] Remove or replace the chess placeholder (`Chess video: link needed`) in `index.html`, or make it a real linked case with context.
  - [ ] Remove all visible `.todo` labels from production UI.
  - [ ] Replace the About photo placeholder (`.chip.me` "SG") with a real image (`images/shashwath.jpg`) or a deliberate fallback.
  - [ ] Resolve every `MISSING` / `CONFIRM` note in `index.html` / `README.md` (either verify and keep, or remove).

- [ ] **Make proof verifiable (no unproven claims)**
  - [ ] Verify the "7K to 59K subscribers" claim and add context/source/timeframe.
  - [ ] Verify "6M views / 150K subscribers / 135+ projects / 4+ years" claims; keep only what is defensible.
  - [ ] Verify podcast 1 metrics ("1.12M views, 33K likes") before publishing.
  - [ ] Confirm permission/attribution for Groww work; add a real link/case or remove implied-client framing.
  - [ ] Make every portfolio item clickable/verifiable (link, role, timeframe, 1 attributable outcome).
  - [ ] Add 2–3 named testimonials (name, show/role, specific result).

- [ ] **Fix lead capture (mailto-only is too high friction)**
  - [ ] Set a real `BOOKING_URL` in `script.js` and unhide the booking CTA.
  - [ ] Add a short intake form (3–4 fields): name, show link, what they need, cadence/timeline, email.
  - [ ] Keep mailto as fallback/secondary option.
  - [ ] Add response-time expectation (e.g., "I reply within X business hours").
  - [ ] Add a clear next-step note (what happens after they reach out).

- [ ] **Fix hero composition so it works without JS/scroll magic**
  - [ ] Make hero media real/in-flow by default (no empty `#slot` dependency for the first impression).
  - [ ] Add a static poster/fallback image/content for the hero reel area.
  - [ ] Ensure no-JS/calm mode shows the same composed hero (no blank/right-side void).
  - [ ] Confirm no layout jump on load/slow connections.

- [ ] **Restore mobile navigation**
  - [ ] Replace `@media (max-width: 860px) { .top nav { display: none; } }` with an accessible mobile nav pattern.
  - [ ] Add a menu button with `aria-expanded` and `aria-controls`.
  - [ ] Support keyboard/Escape/close-on-link behavior for the mobile menu.
  - [ ] Ensure section links are reachable on phone/tablet.

---

## Major (high impact)

- [ ] **Clarify the offer/value proposition**
  - [ ] Add a "What you get" / "Typical engagement" block (scope, deliverables, turnaround, revision rounds, cadence fit).
  - [ ] Add a starting-at anchor or example package (only if accurate).
  - [ ] Tie editing to outcomes (retention, consistency, hours saved, growth) with truthful claims.
  - [ ] Make the primary service path obvious (podcast-first; position long-form as secondary/supporting).

- [ ] **Strengthen trust signals near decision points**
  - [ ] Add 2–3 testimonials near hero/results and near contact.
  - [ ] Add linked channel/show names so claims can be checked.
  - [ ] Add a small proof row near hero CTA (niche, key result, reply time, experience) — only verified items.
  - [ ] Turn the Mundhe Banni result into a mini case study: context → what you did → result.

- [ ] **Fix CTA strategy**
  - [ ] Pick one primary CTA label/action and use it consistently.
  - [ ] Make "Book a call" primary when booking is available; keep "Email me" secondary.
  - [ ] Add CTA after Results, after Process, and after FAQ.
  - [ ] Demote "See the work" visually so the primary CTA is clearer.

- [ ] **Fix brand/identity consistency**
  - [ ] Decide primary brand: "Shashwath Gowda" (personal) vs "StellarCutsMedia".
  - [ ] Align title, nav, footer, about copy, FAQ pronouns ("we" vs "I"), and CTA voice.
  - [ ] Update OG/Twitter URL and canonical path to the final domain/path.
  - [ ] If keeping "formerly Stellar Cuts Media," make it a single intentional line (not mixed identity).

- [ ] **Fix accessibility/keyboard interaction issues**
  - [ ] Make the hero "Raw take / My cut" control keyboard/screen-reader operable (remove `aria-hidden` misuse / `tabindex="-1"`; add proper button state like `aria-pressed`).
  - [ ] Provide a keyboard alternative for waveform scrubbing or treat scrub as decorative.
  - [ ] Make any clickable non-anchor media element a real `<a>` or `<button>` (including chess/future `[data-video]` divs).
  - [ ] Add `aria-current` to active nav link state.
  - [ ] Add a visible/SR "opens in new tab" cue for external links.
  - [ ] Add `aria-live="polite"` (or equivalent) for copy-email feedback.
  - [ ] Increase tap targets for `.switch button` to at least ~44px height.

- [ ] **Fix reduced-motion / no-JS behavior**
  - [ ] Add a real CSS `@media (prefers-reduced-motion: reduce)` baseline (disable smooth scroll/animations/transitions as appropriate).
  - [ ] Keep JS motion toggle as an explicit override, but don't make motion safety depend on JS.
  - [ ] Add calm/no-JS static presentation for the Process section so all 4 steps are understandable.
  - [ ] Add static fallbacks for reels, results dots, and chess/visual demos.
  - [ ] Add a pause control (or pause-on-hover/focus/hidden tab) for auto-cycling reels.

- [ ] **Fix sticky-scroll fragility**
  - [ ] Remove `overflow-x: clip` from `main` (sticky ancestor) in `styles.css` or move clipping to a safe wrapper.
  - [ ] Verify sticky behavior for Results (`.pin`) and Process monitor (`.monitor`) on Chrome/Firefox/Safari/mobile.

- [ ] **Improve color/accessibility system**
  - [ ] Split accent roles: keep `--clay` for dark-surface fills, add a light-safe/text-safe accent token (e.g. darker clay for `#d9dbdd` backgrounds).
  - [ ] Replace undocumented data red `#b95f42` with a tokenized brand-consistent value.
  - [ ] Raise dimmed text floors (hero muted words, inactive process steps, about unread text) so content remains readable.
  - [ ] Increase divider/border contrast (`--line`) for dark and light themes.
  - [ ] Make primary CTA color role consistent (primary action clearly distinct from secondary).
  - [ ] Ensure interactive state cues are not color-only (shape/label/weight/underline where needed).

- [ ] **Optimize media loading / performance**
  - [ ] Load only active + next reel media (avoid eager loading of all reel videos).
  - [ ] Avoid setting all hero videos to `preload='auto'` + `load()` at once.
  - [ ] Add posters for `groww-chart.mp4` and `groww-title.mp4`.
  - [ ] Consider click-to-play/static-first hero media on mobile.
  - [ ] Optimize font loading (`display=swap` or appropriate strategy; subset/self-host if practical).
  - [ ] Pause rAF/animation work when tab is hidden or elements are offscreen where possible.
  - [ ] Compress/review media assets if quality/size tradeoff allows.

- [ ] **Complete SEO / metadata basics**
  - [ ] Add canonical URL.
  - [ ] Add `og:image:width`, `og:image:height`, `og:image:alt`, and `twitter:image`.
  - [ ] Add JSON-LD (`Person` / `ProfessionalService`; add work/video schema only for real verified items).
  - [ ] Add `robots.txt` and `sitemap.xml` on deploy.
  - [ ] Align OG URL/domain with final brand/path.

---

## Minor (polish)

- [ ] **Typography/accessibility polish**
  - [ ] Change body font size from fixed `17px` to rem-based sizing (respect user browser settings).
  - [ ] Darken/lighten light-mode `--soft` or key explanatory copy where contrast feels washed out.
  - [ ] Check UTF-8 encoding end-to-end (fix any garbled characters like `Let�s`/smart punctuation issues).

- [ ] **UI consistency polish**
  - [ ] Standardize role label across title/hero/footer ("video editor" vs "podcast and long-form editor").
  - [ ] Make non-clickable work frames visually non-interactive (or add real links).
  - [ ] Use a semantic wrapper for decorative chips (`<span>` instead of `<i>` where appropriate).
  - [ ] Add "opens in new tab" cue for `target="_blank"` links.

- [ ] **Motion/interaction polish**
  - [ ] Avoid duplicate per-frame cursor updates in `script.js`.
  - [ ] Avoid setting magnetic-button transition on every `pointermove`.
  - [ ] Add a mid breakpoint for nav crowding (~1100px) and small-phone tweaks (~420px) if needed.
  - [ ] Recheck chess board sizing/shadow on narrow screens to avoid clipping.

---

## Final pre-launch QA

- [ ] Test full page on mobile (small/large), tablet, laptop, and desktop widths.
- [ ] Test keyboard-only navigation (skip link, nav/menu, hero controls, video cards, FAQ, contact actions, dialog close).
- [ ] Test with reduced-motion enabled (OS setting) and with JS disabled.
- [ ] Verify all external links, YouTube embeds, mailto, and booking link.
- [ ] Verify all numbers/claims shown on the page are accurate and approved.
- [ ] Run Lighthouse/PageSpeed (mobile + desktop) after media/SEO fixes.
- [ ] Confirm metadata previews (OG/Twitter) render correctly.
- [ ] Remove internal audit comments/TODOs from shipped code/content once resolved.

---

## Notes

- The strongest part of the site is the hero concept and editorial visual direction — keep that.
- The fastest credibility lift is: **real proof + no placeholders + clear contact path**.
- This checklist was created from source/asset review. A live browser pass can be done after `browse` is paired.