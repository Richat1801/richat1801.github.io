# Website Repair — Fix Log

Sample deliverable: a small coffee-shop page (`broken.html`) audited and repaired
(`fixed.html`). Same content in both files so the before/after diff is obvious.
**8 bugs found, 8 fixed.**

| # | Bug | Symptom | Root cause | Fix applied |
|---|-----|---------|------------|-------------|
| 1 | JS error kills the mobile menu | Tapping the "☰ Menu" button on a phone does nothing; the nav never opens | Script calls `document.getElementByID(...)` — that method does not exist (correct name: `getElementById`). The `TypeError` is thrown on page load, so the click handler is never attached | Corrected to `document.getElementById`, cached the nav element, and added `aria-expanded` toggling on the button |
| 2 | Broken image links (×3) | Hero image and two card images show broken-image icons | Three separate causes: hero points at a non-existent `images/` folder; one card hotlinks `placeholdit.imgix.net`, a placeholder host that is long dead; one card file name has a typo (`brunchh.jpg`) and the file is missing | Pointed all three at live image URLs that actually resolve, keeping the same sizes and layout |
| 3 | Order form submit does nothing | Filling in the order form and pressing "Send Order" produces no feedback and sends nothing | Button is `type="button"` (never submits) and no JavaScript handler exists anywhere for it | Changed the button to `type="submit"` and added a submit handler: validates the fields, confirms receipt in the status line, and resets the form |
| 4 | Layout overflows on mobile | On a phone the menu cards run off the right edge; the page scrolls sideways | Inside the mobile media query, `.cards` is locked to `width: 1080px` and never stacks | Made `.cards` wrap (`flex-wrap: wrap`, cards `flex: 1 1 260px`) and stack in a single column under 640 px; images capped at `max-width: 100%` |
| 5 | `tel:` link won't dial | Tapping the phone number on mobile opens the dialer with a garbled number or does nothing | The `href` contains spaces, dashes and parentheses: `tel:+62 (812) 3456-7890` — not a valid tel URI on many phones | Cleaned the link to digits only, `tel:+6281234567890`; the human-readable formatted number stays as the visible text |
| 6 | Huge unoptimised inline SVG | Page carries ~28 KB of path data for a decorative bean logo; extra parse/render cost on every load | The logo was pasted as a 400-point hand-traced path, repeated point-by-point at two-decimal precision | Replaced with a hand-drawn minimal version (one ellipse + one curve, ~200 bytes) that renders the same bean mark |
| 7 | Missing alt texts (×4) | Screen readers announce only file names; images are invisible to accessibility tools and image search | None of the four `<img>` elements has an `alt` attribute | Wrote a descriptive `alt` for every image (and an `aria-label` on the logo SVG) |
| 8 | Dead anchor links (×2) | "story page" and "jobs board" links jump nowhere | `href="#story"` and `href="#jobs"` target element IDs that do not exist anywhere on the page | Repointed both links at sections that exist (`#about`, `#contact`) and adjusted the link text to match |

## Verification

- `broken.html` reproduces every symptom above (open it on a phone-width viewport:
  dead menu button, three broken images, sideways-scrolling cards, inert form).
- `fixed.html` loads with **zero console errors** (checked by executing its script
  against a DOM shim in Node), the mobile menu toggles, the form confirms on
  submit, and greps confirm none of the buggy patterns (`getElementByID`,
  `placeholdit`, `type="button"` on the submit, the spaced `tel:` URI, the
  400-point path) remain.
