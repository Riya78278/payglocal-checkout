// Pure cart logic, kept separate from React so it is easy to test.
// Cart state is an array of { id, title, price, image, quantity }.

export const CART_ACTIONS = {
  ADD: 'ADD',
  REMOVE: 'REMOVE',
  INCREASE: 'INCREASE',
  DECREASE: 'DECREASE',
  CLEAR: 'CLEAR',
}

export function cartReducer(items, action) {
  switch (action.type) {
    case CART_ACTIONS.ADD: {
      const { id, title, price, image } = action.product
      const existing = items.find((item) => item.id === id)
      if (existing) {
        // Same product again: bump quantity instead of adding a duplicate
        return items.map((item) =>
          item.id === id ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      return [...items, { id, title, price, image, quantity: 1 }]
    }

    case CART_ACTIONS.REMOVE:
      return items.filter((item) => item.id !== action.id)

    case CART_ACTIONS.INCREASE:
      return items.map((item) =>
        item.id === action.id ? { ...item, quantity: item.quantity + 1 } : item,
      )

    case CART_ACTIONS.DECREASE:
      // Going below 1 removes the item from the cart
      return items
        .map((item) =>
          item.id === action.id ? { ...item, quantity: item.quantity - 1 } : item,
        )
        .filter((item) => item.quantity > 0)

    case CART_ACTIONS.CLEAR:
      return []

    default:
      return items
  }
}

export function getCartCount(items) {
  return items.reduce((sum, item) => sum + item.quantity, 0)
}

export function getCartTotal(items) {
  // Sum in cents to avoid floating-point drift (e.g. 0.1 + 0.2)
  const cents = items.reduce(
    (sum, item) => sum + Math.round(item.price * 100) * item.quantity,
    0,
  )
  return cents / 100
}

export function getLineTotal(item) {
  return (Math.round(item.price * 100) * item.quantity) / 100
}
