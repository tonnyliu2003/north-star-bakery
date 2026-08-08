# North Star Bakery

A four-page client website built for **Introduction to Web Development**
(Sophia Learning) — Touchstone Task 2 (structure) and Touchstone 3
(visual design and responsive layout).

**Client:** Client A — North Star Bakery, a neighbourhood bakery whose goal is
to turn browsing into pre-orders.

## Pages

| File | Purpose |
| --- | --- |
| `index.html` | Welcome, signature items, weekly feature, audio message, hours |
| `products.html` | Breads, morning pastries, celebration cakes, allergy info |
| `about.html` | History, sourcing, the team, behind-the-scenes video |
| `contact.html` | Pre-order and inquiry form, address and hours |

## Design system

Everything is styled from one external stylesheet, `css/styles.css`.

**Four colours**, sampled from the bakery's own logo:

| Token | Hex | Role |
| --- | --- | --- |
| `--flour` | `#FBF7F0` | Page background |
| `--crust` | `#6B4A38` | Headings, footer, labels |
| `--ember` | `#A3571C` | Links, buttons, accents |
| `--ink` | `#241F1B` | Body text |

Every foreground/background pair used in the CSS meets WCAG AA; body text on
the page background measures 15.28:1.

**Two typefaces:** Bitter (headings) and Source Sans 3 (body), each with a full
fallback stack.

**Layout** is mobile-first, built with Flexbox, and adapts at two breakpoints
(`40rem` and `64rem`). The clearest example is the product card list, which
runs one column on a phone, two on a tablet, and three on a desktop.

## Running it locally

No build step — it is static HTML and CSS.

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
