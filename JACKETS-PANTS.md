# Jackets and Pants pages

`jackets.html` and `pants.html` are live in the menu (desktop and phone), the footer and the home page tiles, but they are empty ("New drop coming soon") and marked `noindex`, and left out of `sitemap.xml`, so Google does not list an empty page.

## When you add the first products (send the photos, names, prices and sizes and it can be set up for you)
1. Put each product card inside the `product-grid` of the page (copy a card from `t-shirts.html`), and delete the "coming soon" line.
2. Add the price to `lib/products.js` (the server price list: a product that is not there cannot be bought).
3. Add the products to the search lists in `js/products.js` and `js/scripts.js` (use `section: 'jackets'` / `'pants'` and `page: 'jackets.html'` / `'pants.html'`).
4. Remove the `<meta name="robots" content="noindex, follow">` line from the page and add the page to `sitemap.xml`:
   `https://www.discreteclothing.co.za/jackets` and `https://www.discreteclothing.co.za/pants`
5. Optional: add a row for the new items to `sizing-guide.html`, and replace the dark "COMING SOON" tile on the home page with a product photo.

## Added products (December 2026)
- **D20 Fleur De Discrete Jacket**: R950 (was R1000, shown crossed out), on the Jackets page, New Arrivals and the home page. Front and back pictures.
- **D21 Origin Jorts**: R550, on the Pants page, New Arrivals and the home page.
- Sizes offered are XS to XXL like the other items, and stock is not limited. Delivery size is an estimate (`PACK_UNITS` in `lib/products.js`: jacket 2, jorts 1.5): adjust after test-packing.
- **To end the jacket sale:** change `950` to `1000` for D20 in `lib/products.js`, and on each D20 card delete the `<s class="product-was">` part, set the price back to R1000, and delete the `sale-badge` line (also in `index.html`, `js/products.js` and `js/scripts.js`).
