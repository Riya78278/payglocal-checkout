# ShopCart web app

The React + Vite front end. See the [main README](../README.md) for how to run
the whole project and set up PayGlocal payments.

```
src/
  api/          payments.js (calls the backend)
  components/   Header, ProductCard, CartItem
  pages/        Home, Cart, PaymentResult
  context/      CartContext (provider + useCart), cartReducer (pure cart logic)
  data/         products.js (catalogue, also used by the server for prices)
  utils/        formatPrice, imageFallback
```
