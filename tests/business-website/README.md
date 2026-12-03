# Kopi Senja — Business Website (Sample Client Project)

A polished, single-page business website for **Kopi Senja**, a fictional specialty
coffee shop in Tebet, Jakarta. Built as a sample client deliverable to demonstrate
a complete small-business website package.

## What's included

- **Hero** — headline, key selling points, dual CTA, and hand-drawn inline-SVG coffee cup art (no external images)
- **Menu** — 10 items in two groups (coffee / non-coffee & snacks) with prices in Rupiah
- **About** — brand story with CSS-art panel (coffee beans) and a "since 2019" badge
- **Gallery** — four CSS-art scene cards (bar, window corner, roasting room, terrace)
- **Testimonials** — three customer reviews with star ratings
- **Location & hours** — address, Google Maps link, opening hours table
- **Contact / WhatsApp CTA** — click-to-chat buttons (header + contact card) with prefilled message
- **Footer** — brand, quick nav, copyright

## Tech

- Pure static site: `index.html` + `style.css`, **no build step, no JavaScript, no external assets** (fonts, images, CDNs)
- All visuals are CSS gradients and inline SVG, so the page loads instantly and works offline
- Fully responsive: sticky header with collapsing nav, grid layouts that stack on mobile (breakpoints at 900px and 520px)
- Semantic HTML5 with Indonesian copy throughout

## Run it

```bash
cd business-website
python3 -m http.server 8000
# open http://localhost:8000
```

Or just open `index.html` directly in a browser.

## Files

| File | Purpose |
|---|---|
| `index.html` | Page structure and content (Bahasa Indonesia) |
| `style.css` | All styling — warm coffee palette, responsive layout |
| `README.md` | This file |

*Sample project: the business, people, prices, and contact number are fictional.*
