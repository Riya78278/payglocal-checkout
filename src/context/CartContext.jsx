import { createContext, useContext, useEffect, useMemo, useReducer } from 'react'
import {
  CART_ACTIONS,
  cartReducer,
  getCartCount,
  getCartTotal,
} from './cartReducer'

const STORAGE_KEY = 'shopcart.cart'

const CartContext = createContext(null)

// Read the saved cart once on startup; fall back to empty if missing or corrupt
function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY))
    if (!Array.isArray(saved)) return []
    return saved.filter(
      (item) =>
        item &&
        item.id != null &&
        typeof item.price === 'number' &&
        Number.isInteger(item.quantity) &&
        item.quantity > 0,
    )
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadCart)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
    } catch {
      // Storage full or unavailable (e.g. private mode): cart still works in memory
    }
  }, [items])

  const value = useMemo(
    () => ({
      items,
      cartCount: getCartCount(items),
      cartTotal: getCartTotal(items),
      addToCart: (product) => dispatch({ type: CART_ACTIONS.ADD, product }),
      removeFromCart: (id) => dispatch({ type: CART_ACTIONS.REMOVE, id }),
      increaseQty: (id) => dispatch({ type: CART_ACTIONS.INCREASE, id }),
      decreaseQty: (id) => dispatch({ type: CART_ACTIONS.DECREASE, id }),
      clearCart: () => dispatch({ type: CART_ACTIONS.CLEAR }),
    }),
    [items],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useCart() {
  const context = useContext(CartContext)
  if (!context) {
    throw new Error('useCart must be used inside <CartProvider>')
  }
  return context
}
