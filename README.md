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

## Interactivity

Three plain scripts, loaded in order, no framework and no build step:

| File | Responsibility |
| --- | --- |
| `js/nsb-data.js` | The product catalogue, the pickup list, and every `localStorage` read/write |
| `js/pickup-list.js` | The "Add to pickup list" buttons, the live list panel, and the header badge |
| `js/contact-form.js` | Pre-filling the pre-order form and validating it before submission |

**The pickup list** is the feature. Add items on the products page and they
persist in `localStorage`; a badge in the header shows the count on every
page, and the pre-order form on `contact.html` is pre-filled from the saved
list. The request type is *derived* from what is on the list — add a cake and
"Celebration cake" selects itself, along with the matching 72-hour notice
warning.

**Validation** runs six checks with messages written for this bakery, the
most specific being that a pickup date cannot fall on a Monday because the
shop is closed. `form.noValidate` is set *from JavaScript*, so the
`required` / `type` / `pattern` attributes in the markup stay as the
fallback for anyone whose JavaScript does not run.

These are deliberately plain scripts rather than ES modules, so the site
still works when opened straight from disk over `file://`.

## Running it locally

No build step — it is static HTML and CSS.

```
python3 -m http.server 8000
```

Then open <http://localhost:8000>.
