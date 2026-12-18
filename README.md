# ShopCart

A simple e-commerce front end built with React + Vite.

- **Home** (`/`): every product with its image, title, description and price, plus an **Add to Cart** button.
- **Header**: logo (back to Home) and a cart icon with a live item-count badge.
- **Cart** (`/cart`): items with quantity controls, line totals, Remove, Clear cart (with confirm), an order total and a **Pay** button (placeholder for now).
- The cart is saved in the browser (localStorage), so it survives a page refresh.

## Run it

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

Other scripts: `npm run build` (production build into `dist/`), `npm run preview` (serve that build), `npm run lint`.

## Project layout

```
src/
  components/   Header, ProductCard, CartItem
  pages/        Home, Cart
  context/      CartContext (React provider + useCart hook), cartReducer (pure cart logic)
  data/         products.js (mock catalogue)
  utils/        formatPrice (currency), imageFallback (placeholder for broken images)
```

## Common changes

- **Products**: edit `src/data/products.js`. Each product needs `id`, `title`, `description`, `price` (number) and `image` (URL).
- **Currency**: change the locale and currency code in `src/utils/formatPrice.js` (e.g. `'en-IN'` / `'INR'`).
- **Payment**: the Pay button lives in `src/pages/Cart.jsx` (`handlePay`). It currently only shows a "coming soon" note.

Product photos are from Unsplash and load over the internet; if one fails, a grey placeholder is shown.
