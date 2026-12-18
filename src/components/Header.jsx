import { Link, NavLink } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import './Header.css'

function CartIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="21" r="1" />
      <circle cx="20" cy="21" r="1" />
      <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  )
}

function Header() {
  const { cartCount } = useCart()
  const badgeText = cartCount > 99 ? '99+' : cartCount

  return (
    <header className="app-header">
      <div className="container header-inner">
        <Link to="/" className="logo">
          ShopCart
        </Link>

        <NavLink
          to="/cart"
          className={({ isActive }) =>
            `header-cart${isActive ? ' header-cart--active' : ''}`
          }
          aria-label={`Cart, ${cartCount} ${cartCount === 1 ? 'item' : 'items'}`}
        >
          <span className="header-cart__icon">
            <CartIcon />
            {cartCount > 0 && (
              <span
                key={cartCount}
                className="header-cart__badge"
                data-testid="cart-badge"
              >
                {badgeText}
              </span>
            )}
          </span>
          <span className="header-cart__label">Cart</span>
        </NavLink>
      </div>
    </header>
  )
}

export default Header
