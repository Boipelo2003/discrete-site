# Jackets and Pants pages

`jackets.html` and `pants.html` are live in the menu (desktop and phone), the footer and the home page tiles, but they are empty ("New drop coming soon") and marked `noindex`, and left out of `sitemap.xml`, so Google does not list an empty page.

## When you add the first products (send the photos, names, prices and sizes and it can be set up for you)
1. Put each product card inside the `product-grid` of the page (copy a card from `t-shirts.html`), and delete the "coming soon" line.
2. Add the price to `lib/products.js` (the server price list: a product that is not there cannot be bought).
3. Add the products to the search lists in `js/products.js` and `js/scripts.js` (use `section: 'jackets'` / `'pants'` and `page: 'jackets.html'` / `'pants.html'`).
4. Remove the `<meta name="robots" content="noindex, follow">` line from the page and add the page to `sitemap.xml`:
   `https://www.discreteclothing.co.za/jackets` and `https://www.discreteclothing.co.za/pants`
5. Optional: add a row for the new items to `sizing-guide.html`, and replace the dark "COMING SOON" tile on the home page with a product photo.
