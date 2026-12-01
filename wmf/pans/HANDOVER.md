# WMF Pans PLP — developer handover (updated 28 October 2026)

Each item: what the site does **today** → the **new** behaviour. The prototype is the working
reference for every change: https://dantium.github.io/prototypes/wmf/pans/pans.html
(logic in `wmf/pans/assets/app.js`; commits `e2f1c82` · `228bc93` · `af5d555`).

## Mega menu / Header

| Change | Current site | New |
|---|---|---|
| Cart badge | Static count | Live cart total; hidden when the cart is empty |

Nothing else in the mega menu changes.

## PLP — Filters

| Change | Current site | New |
|---|---|---|
| Quick filters | None on the PLP | Chips share one sticky toolbar with Filter, result count and sort: Induction / Intense searing / Gentle frying / 28 cm / In stock. Selected chips keep the white fill with a **bolder 2 px black outline** and × (no gold; the chip keeps its size); Clear all resets shared state |
| Cooktop filter | No facet — only an "Induction pans" category tile | New "Cooktop type" facet, after Cooking Technique: `Induction / Gas / Electric / Glass ceramic / Halogen`, from **PIM** (Halogen has zero matches until compatibility data is supplied); accessories have no value and drop out when filtering; Induction is also the lead quick chip |
| Filter sidebar | Scrolls away with the page | Sticky (>900px): pins beneath the results toolbar, scrolls internally when tall, no scrollbar; mobile drawer unchanged |
| Filter text | Grey counts and hints | **Black text throughout**, desktop rail and mobile drawer: group headings, option labels, the people hint ("2 – 4 people") and the product counts, "Show more" and "Clear all". Only disabled options (0 results) stay grey `#8a8a8a` |
| Option counts | No numbers on options | Both versions (rail and drawer): every option shows its expected result count — computed from search + all *other* selected groups (OR within a group, AND across); a value with **0 results stays listed but disabled** (greyed box and text, "(0)", `disabled` input, not focusable); a selected value is never disabled so it can always be cleared. Quick chips follow the same rule |
| Category switch | Resets all selections | Compatible selections carry over (options that exist in the new category); their groups open; "Clear all" clears everything. Prototype: sessionStorage — live: prefer URL params |
| When filters apply | Applied on every change | **Desktop:** applied immediately on every change (no confirm button). **Mobile drawer:** selections update the results and counts live behind the drawer; the sticky button reads **"Show N products"** and closes the drawer. Unavailable values are disabled, so the button can't reach 0 except through the price range |
| Price filter | Range slider | Keeps the range slider and adds editable **Min / Max** fields (whole euros), kept in sync. Bounds = lowest/highest variant price in the category. Slider applies on release, fields on Enter or leaving the field; a min above the max is swapped, empty fields reset to the bound. A product matches when any variant price is in range. One chip ("€60 – €120"); the full range = no filter. **Mobile drawer (≤ 900 px, Baymard):** 30 px visible handles inside a 44 × 44 px touch area; the desktop rail keeps 18 px handles |

## PLP — Product tile

| Change | Current site | New |
|---|---|---|
| Tile content | Older condensed tile | Shared Product Card v2 extension: collection → name → rating → Price Summary / Card → size variants → availability. Native WMF Rotis Web: collection 12/16 Regular, name 15/22 Medium, price 20/30 Bold, supporting price 12/16. Price-line gap 2 px; 8 px after image, 4 px before price, 8 px before size/availability; row gutter 32 px |
| Tile image | Product shot inset; hover shows in-use photo (desktop) | Product shot fills the tile edge-to-edge. **Mobile:** swipeable 2-slide gallery (product shot → in-use photo) with a progress bar under the image, as on the live PLP; badges/buttons stay fixed while images swipe. The PDP link must not cover the image row on touch screens (it would swallow the swipe): a tap on the image opens the PDP, a swipe changes the image. **Swipe hint:** on every page load (once per load, no session memory), when the first tile is 80 % in view, only its gallery slides about 50 % towards the second image and back (0.45 s each way); no other tile moves; skipped with reduced motion. Desktop hover unchanged |
| Variant options | Small chips and swatches | Bigger options: colour swatches 32 px (36 px on phones), size chips 28 px tall at 14 px (32 px on phones); phones get a 44 px tap area. Each row shows **at most 5 options on desktop and 4 on mobile**, the selected one always among them; the rest sit behind a **"+N more" link to the PDP**. If a row is still too wide for the tile, more options fold into the link. Colour + size on one tile: Fusiontec Mineral frypan (pans page 1); overflow example: Fusiontec Mineral Pro pot set (pots, 8 colours) |
| Cooktop line | — | Hob icon + **"Cooktop type: Induction, Gas, Electric, Glass ceramic"**, always visible as plain text (no link or popup), as in the usability-test prototype. Label Rotis Bold 12/16, values Regular; wraps on two-up tiles. Lists the compatible cooktops only (induction first), straight from the PIM cooktop field. No ticks or crosses |
| Awards and test seals | — | **At most one per tile**: the first in PIM order (test results before design awards). Seal on a white plate bottom-right of the image (64 px tall desktop, 52 px on phones, ≥ 44 px target), same shadow as the image icons; quality labels stop short of it. Seal artwork can't be read at tile size, so the plate is a button: **desktop** hover, focus or click opens a details popover; **phones** a tap opens a sheet at the foot of the screen over a dimmed page (× / tap outside / Esc close). Details: seal, name, detail · year or issue, "Awarded by …", link "More on the product page" (or "+N more on the product page" when there are more). The plate sits outside the swipe track, so it doesn't interfere with the image swipe. PIM fields per award: kind, name, issuer, detail, year / issue, grade + verdict for tests, artwork. ⚠️ Prototype awards on p11 / p15 / p22 are **sample data**. **Legal** must approve each test seal before use: licence, source and date of the test |
| Image icons (bag, wishlist) | — | Solid white 44 px circles (32 px in two-up tiles) with a **1 px ink border** (`#212121`, as the quick-filter chips) and a light shadow (0 1 3 px, 12 %), so they stay legible on light packshots and dark mood images. Hover: light grey fill (`#f4f4f4`), no gold |
| Buttons (CTAs) | Gold DS "Primary" pills | **Black is the primary:** DS Button **Type=CTA** (`#000`, white label; hover `#262626`; disabled `#d6d6d6` / `#7d7d7d`) for every CTA on a light background: **"Show more"** (product grid) and "Show more reviews" (PDP), the filter drawer's "Show N products", "Start the Pan Finder", "Show pans", "Shop now" in the comparison (light panel), stock alert "Notify me" / "Continue shopping", the finder's "Next", "Log in now" / "Join myWMF" on the PDP. **On dark photos or panels** (chooser cards, comparison dark panel, campaign tile, home hero, **"Learn more about WMF" on the category story film**) the same pill is **inverted: white fill, black label** (hover `#e6e6e6`). ⚠️ The DS has no filled white button (Type=White is text only), so Figma uses Type=CTA with a white fill override — the DS team should add an inverse variant. **No gold hover anywhere:** links underline on hover (category tiles, sub-categories, product names, breadcrumb, FAQ, mega menu), the main nav underline is white. Gold stays only for status: the selected quick chip, cart count, finder progress, toast tick |
| Marketing banners | Promo tile inside the grid | **None in the grid by default.** When a category campaign runs (CMS), **desktop / tablet** show it as **one grid tile in the 4th slot** (as on the live PLP), stretched to the row height: campaign image (cover), white subline and a white pill CTA (black label) at the bottom. **Phones (≤ 560 px):** the tile takes the **full grid width** after the 2nd row, with the portrait mobile image, **max 480 px tall** (about one row of tiles; image `object-position: center top` so the badge and products stay in view). The live shop has no height of its own here either: the banner cell is `h-full` (row height), so a tall portrait image must not set the height. Never while searching. Preview: `pans.html?campaign=1` (example from the live site: Black Week, desktop 420×562 / mobile 351×590 images) |
| Add-to-cart button | Same bag as the header (reads as "open cart") | The tile button is **exactly the live header basket** (Hyvä `heroicons/outline/basket.svg`, 20 × 23, 1 px line) **with a "+" centred in the bag body** (6.5 units, 1 px, round caps), in the 44 px white circle; `aria-label` "Add to basket". The header bag is the same live basket without the "+". The quantity shows in the gold badge on the circle only after adding |
| Feedback after adding | Header count only | A **toast**: "Added to your cart", product name (+ size when there is a choice), product thumbnail and a bold underlined **View cart** link. Same toast from the tile and the PDP "Add to cart" |
| Wishlist | Heart toggles, no feedback | Adding shows the same **toast**: "Saved to your wishlist" with **View wishlist** and **Undo** (Undo removes it again, shows "Removed from your wishlist"). Removing via the heart shows no toast. One wishlist across tiles and the PDP; saved = heart filled black (PDP too) |
| Guest wishlist note | In the wishlist flyout | The flyout is gone; for guests the toast carries one line under a rule: "Sign in to keep your wishlist on every device. **Sign in**". Also belongs at the top of the wishlist page |
| Header wishlist | Heart on desktop | Heart **on every viewport incl. phones**, with a count badge (same style as the cart count; hidden at 0) |
| Toast behaviour | — | Bottom right on desktop (380 px), across the bottom on phones (16 px in from the edges, above the safe area). `role=status` / polite live region, no focus move; closes after 5 s, paused while hovered or focused; × and Esc close it; a new toast replaces the old one. No motion with reduced motion |
| Cart quantity | Shown in the header only | Also on the tile's bag button (badge on the circle, none at 0) |
| Out of stock | No action on the tile | **Out of stock · selected size** plus bold underlined **Notify me**. Centered email dialog retains product/SKU/size; validates email and demonstrates activation; Escape/×/backdrop close and restore focus. No bell. **No newsletter opt-in** (keeps the form on the one task). **Phones:** the dialog sits at the top, sizes to the visible area above the keyboard (`visualViewport`), scrolls, and "Notify me" sticks to its foot; the focused email field scrolls clear of it. Preview note explicitly says no email is sent; only selected SKU activation is stored for the session. Production needs the stock-alert API |

## PLP — Toolbar & layout

| Change | Current site | New |
|---|---|---|
| Pan Finder | Dead button | Bold underlined header link opens a centered three-step modal (cooking style → cooktop → size); completing it applies the catalog facets. Neocom is not connected in this prototype |
| Phone grid: 1 / 2 columns | One tile per row | **≤ 560 px:** a switch in the toolbar (two square buttons between Filter and Sort, `aria-pressed`) shows one or two tiles per row, using the same tile. **Two per row by default**; the choice is kept for the session (prototype: sessionStorage `wmf.plp.cols`). Switching keeps the product you were looking at in place. Two-up tiles: **same tile structure and content** (7th Sense: one tile to build), only more compact: name 14/20, quality labels kept but smaller (18 px tall, 10 px text, 6 px padding, 8 px from the image edges), bag + wishlist **side by side on the badge row**, 32 px circles with 18 px icons, 6 px apart, 6 px from the right edge (38 px hit area); the badge is tightened (padding 0 8 0 10, letter-spacing .06em) so "Bestseller" clears the buttons from 360 px. Below 360 px the badge drops under the buttons; variant rows fold extra options into "+N more". Campaign rows still span the full width. Tablet and desktop unchanged, no switch |
| Mobile scroll rows | Scrollbar / no affordance | Category tiles retain paging arrows. Toolbar chips scroll horizontally; Filter and Sort remain available. Phone layouts place chips on a second row |
| Category hero image | Image beside the H1 | Removed for now; single-column page head |

## PDP

| Change | Current site | New |
|---|---|---|
| Add to cart | Updates header only | Also drives the shared cart state behind the tile + header badges |
| Colour | Colour picker in the buy box | Unchanged — PDP picker drives packshot / price / SKU; pan PLP cards show size choices; the existing Pots colour swatches remain available and the PDP retains its colour picker |

## Category page content hub — pans is the modular reference

The editorial area under the product grid is built from these modules. Pans shows the reference set and order; **each category chooses which modules it uses and in what order**, depending on its needs and the content it has. No module is mandatory. A module with no content is left out (nothing renders, no empty heading). Hidden while searching.

| # | Module | Pans | Content / source | Leave out when |
|---|---|---|---|---|
| 1 | Chooser (DS PageBuilder **Slider Teaser**, 3 routing cards) | Used | 3 cooking styles or sub-ranges; each button sets a filter or links a sub-category | The category has no meaningful split (fewer than 3 routes) |
| 2 | Category story (brand module, see below) | Used | One CMS block per top-level category | No block for the category |
| 3 | Reviews (quote slider, DS **Slider** glider-dots indicator) | Used | 3–6 real reviews, 4★+, with title, from products in the category; each links to its PDP | Fewer than 3 qualifying reviews |
| 4 | Guide + shop-by tables | Used | Buying-guide copy (static HTML for SEO / AI search) in sections, each with an optional picture and a data table whose row names link to a category or set a filter | — |
| 5 | FAQ (DS PageBuilder **FAQ**) | Used | 4–8 questions; the same Q&A goes into `FAQPage` JSON-LD. Use the live wmf.com collapse as is (`wmf_faq` / `.lightweight-collapse`): questions Rotis 500 16/24 (20/30 from 1200 px), letter-spacing .2 px, 20 px row padding, rules `rgba(0,0,0,.3)`, 14 px cross with 2 px bars that turns 45° when open, answers 16/24 with 24 px above / 70 px below, text 90 px (phones 30 px) clear of the cross. No gold hover. Same look on the PDP FAQ | — |
| 6 | Tips (DS PageBuilder **Benefit Slider**) | Used | Care / use tips per surface or material, each with a "Show … pans" link | No category-specific advice |
| 7 | Recipes (DS slider, see below) | Used | 4–8 wmf.com recipes tagged for the category (image, time, title, link) | Fewer than 4 tagged recipes |
| 8 | Exit ("Still not sure?" → Pan Finder) | Used | Finder entry point | No finder for the category |

### Data tables (one style everywhere)

Applies to the guide tables on category pages and to **Technical data** and the **Size guide** on the PDP (`.hub-table`).

| Part | Spec |
|---|---|
| Type | WMF Rotis Web 16/24 (phones 14/20), black |
| Header row | Bold, black 1 px rule underneath; no rule above |
| Body rows | Light 1 px rule (`rgba(0,0,0,.14)`) under every row; cell padding 12 px top/bottom, 16 px between columns (phones 10 / 12) |
| First column | The attribute: bold, 30 % wide (phones 40 %). Group rows (e.g. Uncoated / Coated) in 13/16 bold caps |
| Two-column tables on phones | Stay attribute \| value side by side |
| Wider tables on phones | Each row stacks: the row name as a heading, then attribute \| value pairs labelled with the column names (prototype: `labelTables()` writes `data-label`). Size guide and the "Range" guide table use this |
| Unavailable rows | Greyed out (size guide: sizes this product doesn't come in); available sizes get a green tick |

The PLP range comparison (#10–12) is on hold and keeps its own layout.

### Sliders (editorial card rows)

Chooser, tips and recipes all use the DS slider behaviour (prototype: `setupHScroll(…, true)`):
- **Width (desktop):** the card rows sit on the live content column, **max 1300 px** (`max-w-desktop`, as the live PLP text blocks), always leaving 69 px each side for the arrows: `min(1300px, 100% − 138px)`, so 1222 px on a 1440 screen and 1300 px from about 1520 px. Three cards per view that grow with it (≈ 423 px at 1300). Reading text stays narrower on purpose (FAQ / guide tables 908 px, guide copy 760 px). Tips cards follow the DS Benefit Card: image fills the card width at a fixed 304 px height.
- **Desktop:** cards side by side; once the row overflows, **both** DS carousel buttons (45 px `#53555a` circle, hover `#1c1c1c`) show, level with the image centre and **outside the cards, 24 px clear** — the same as the live product sliders and the review slider. The button at the end of the row is **disabled** (solid `#cbcccd`, white chevron, not clickable). Below 1260 px there is no room beside the row, so the buttons sit on the card edges.
- **Phones:** swipe, no arrows, cards 78 % wide so the next one peeks in.
- **Indicator:** DS **Slider** (Variant=default): 2 px black bar on a `#e7e7e7` track, half the module width (max 400 px), 24 px under the cards (16 px on phones). Hidden when nothing overflows.
- The reviews slider keeps the DS **Slider** glider-dots variant (one review per view).

### Long reviews

Applies to the PDP review list and the category page review slider (`.review-text`, prototype: `clampReviews()`):
- Show **5 lines on desktop, 4 on phones**, ending in an ellipsis, then a bold underlined **Read more**; it expands in place and becomes **Show less**. The button (with `aria-expanded`) only appears when the text is actually cut off.
- The full text is always in the HTML (SEO, screen readers); only the display is clamped.
- Inside a closed accordion the check waits until the accordion opens.

## Category story (brand module) — PLP + PDP

One CMS block per top-level category (pans now; pots, knives later), rendered by the same component on the category page, its sub-categories (frying pans, woks ...) and every PDP in it. No block → nothing renders. Prototype: `STORIES` / `STORY_PARENT` / `renderStory` in `assets/app.js`.

| Part | Spec |
|---|---|
| Content fields | Headline · lead (≤ 260 chars) · 3 brand points (title + one line) · film or image · CTA "Learn more about WMF" (DS Button Secondary, outline, inverted to white on the film). Copy follows the brand book (pp. 6, 9, 28): the cookware promise as the headline; points = German tradition since 1853 · Metal crafting with Cromargan® · Design thought through in every detail |
| Media | Ambient muted loop, 6–12 s, no sound or on-screen text. Two cuts: 16:9 desktop (≥ 1280 w) and 9:16 mobile, each with a poster JPG. Image-only blocks use the poster alone |
| Playback | Loads on demand; plays only while ≥ 35 % on screen; never autoplays for reduced motion or data saver; DS 45 px pause/play button always visible (WCAG 2.2.2) |
| Layout | Desktop: 2:1 stage (min 600 px), copy over a left scrim, brand points in a row along the bottom of the film over a bottom scrim, no divider. ≤ 700 px: edge to edge, the 9:16 cut fills the top and fades into a #1c1c1c band; copy starts over the film, brand points stack in the band. Pause button top right |
| Motion | Grow on scroll: the frame starts inside the page column (inset by the gutter or 16 % of the width each side, 10 % on phones, whichever is larger) and opens to the full window width as it scrolls in, finishing when its top is about a quarter down the viewport; the film eases from a 12 % zoom. Copy and points stay on the page column. Clip-path only, no layout change. Reduced motion: shown full width at once, no motion |
| CTA | Goes to a brand awareness page that doesn't exist yet. The prototype links to `#brand-page` as a placeholder |
| Placement | PLP: after the cooking-style chooser. PDP: after Product information, before the cross-sell |
| Prototype films | Cut from WMF's Fusiontec / Tim Raue awareness film (wmf.com media library) — stand-ins until a pan film is shot |

## Search

| Change | Current site | New |
|---|---|---|
| Suggestions (empty) | Trending always shown | If the user has recent searches: show Recents, hide Trending; otherwise Trending as today |
| Product suggestions | Plain list | Labelled "Top results" with a live "x of y results" count. **Mobile ≤700px:** one horizontally-scrolling row of compact cards (visible above the open keyboard). Desktop list unchanged |
| Input placeholder | Long guidance text | Just "Search" on mobile |
| Results page | — | Unchanged (standard grid, now with the new tile) |

## Copy (EN / DE)

| Context | EN | DE |
|---|---|---|
| Chips row label | Frequently selected criteria | Häufig gewählte Kriterien |
| Cooktop facet | Cooktop type | Herdart |
| Ideal for — Searing | Ideal for: Searing protein and vegetables | Ideal für: Scharfes Anbraten von Fleisch und Gemüse |
| Ideal for — Gentle | Ideal for: Delicate food like eggs and fish | Ideal für: Empfindliches wie Eier und Fisch |
| Ideal for — All Purpose ⚠️ placeholder | Ideal for: All-round everyday cooking | Ideal für: Vielseitiges Kochen im Alltag |
| Notify popover | Enter your email address and we will inform you when the product is available again. → Remind me | Geben Sie Ihre E-Mail-Adresse ein … → Benachrichtigen |

Full dictionary: `assets/i18n-de.js` (EN-keyed, falls back to EN).

## Not in this scope

#16 category-tile rework (design decision pending) · #10–12 interactive comparison (on hold) ·
#6/#9/#14/#15 (discuss/later) · photo & voice search (parked, trbo ≥2027).

## Price Summary / Card

Uses the published component (`3463:4846`, Size=Card), with VAT below the amount and
comparison lines grouped at a native 2 px gap. Standard is black; Reduction is red with a
last-lowest-price reference and reduction; NL/ES can show RRP; DACH omits it; Bundle uses
bought-individually and green savings. No card info icon and no strikethrough. The current
catalog's sale comparison is prototype data, carried over from the PDP. Production must
supply actual 30-day history. See `README.md` for the data contract and preview limitations.
