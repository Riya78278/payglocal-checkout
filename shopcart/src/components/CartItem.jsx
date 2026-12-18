import { useCart } from '../context/CartContext'
import { getLineTotal } from '../context/cartReducer'
import formatPrice from '../utils/formatPrice'
import { handleImageError } from '../utils/imageFallback'
import './CartItem.css'

function CartItem({ item }) {
  const { increaseQty, decreaseQty, removeFromCart } = useCart()
  const { id, title, price, image, quantity } = item

  return (
    <li className="cart-item" data-testid="cart-item">
      <img
        className="cart-item__image"
        src={image}
        alt={title}
        onError={handleImageError}
      />

      <div className="cart-item__info">
        <h2 className="cart-item__title">{title}</h2>
        <p className="cart-item__unit">{formatPrice(price)} each</p>
        <button
          type="button"
          className="cart-item__remove"
          onClick={() => removeFromCart(id)}
        >
          Remove
        </button>
      </div>

      <div className="qty" role="group" aria-label={`Quantity for ${title}`}>
        <button
          type="button"
          className="qty__btn"
          onClick={() => decreaseQty(id)}
          aria-label={quantity === 1 ? `Remove ${title}` : `Decrease ${title} quantity`}
        >
          −
        </button>
        <span className="qty__value" aria-live="polite">
          {quantity}
        </span>
        <button
          type="button"
          className="qty__btn"
          onClick={() => increaseQty(id)}
          aria-label={`Increase ${title} quantity`}
        >
          +
        </button>
      </div>

      <span className="cart-item__total">{formatPrice(getLineTotal(item))}</span>
    </li>
  )
}

export default CartItem
