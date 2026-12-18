import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import CartItem from '../components/CartItem'
import { useCart } from '../context/CartContext'
import formatPrice from '../utils/formatPrice'
import './Cart.css'

function Cart() {
  const { items, cartCount, cartTotal, clearCart } = useCart()
  // Remember which total the Pay note was shown for, so it hides once the cart changes
  const [payNoticeTotal, setPayNoticeTotal] = useState(null)
  const [confirmingClear, setConfirmingClear] = useState(false)

  useEffect(() => {
    document.title = cartCount > 0 ? `Cart (${cartCount}) · ShopCart` : 'Cart · ShopCart'
  }, [cartCount])

  if (items.length === 0) {
    return (
      <section className="cart-empty">
        <svg
          width="64"
          height="64"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="9" cy="21" r="1" />
          <circle cx="20" cy="21" r="1" />
          <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
        </svg>
        <h1>Your cart is empty</h1>
        <p>Looks like you haven't added anything yet.</p>
        <Link to="/" className="btn btn-primary btn-lg">
          Continue shopping
        </Link>
      </section>
    )
  }

  const handlePay = () => {
    // Payment integration comes later
    setPayNoticeTotal(cartTotal)
  }

  const handleConfirmClear = () => {
    clearCart()
    setConfirmingClear(false)
  }

  return (
    <section>
      <div className="cart__heading">
        <h1>Your Cart</h1>
        {confirmingClear ? (
          <div className="cart__confirm" role="alertdialog" aria-label="Confirm clear cart">
            <span>Remove all items?</span>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleConfirmClear}
            >
              Yes, clear
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setConfirmingClear(false)}
              autoFocus
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="cart__clear"
            onClick={() => setConfirmingClear(true)}
          >
            Clear cart
          </button>
        )}
      </div>

      <div className="cart-layout">
        <ul className="cart-list">
          {items.map((item) => (
            <CartItem key={item.id} item={item} />
          ))}
        </ul>

        <aside className="cart-summary" aria-label="Order summary">
          <h2>Order Summary</h2>
          <div className="cart-summary__row">
            <span>Items ({cartCount})</span>
            <span>{formatPrice(cartTotal)}</span>
          </div>
          <div className="cart-summary__row">
            <span>Shipping</span>
            <span className="cart-summary__free">Free</span>
          </div>
          <div className="cart-summary__row cart-summary__total">
            <span>Total</span>
            <span data-testid="cart-total">{formatPrice(cartTotal)}</span>
          </div>

          <button
            type="button"
            className="btn btn-primary btn-lg btn-block"
            onClick={handlePay}
          >
            Pay {formatPrice(cartTotal)}
          </button>

          {payNoticeTotal === cartTotal && (
            <p className="cart-summary__notice" role="status">
              Payment is coming soon. Your cart has been kept as it is.
            </p>
          )}

          <Link to="/" className="cart-summary__continue">
            ← Continue shopping
          </Link>
        </aside>
      </div>
    </section>
  )
}

export default Cart
