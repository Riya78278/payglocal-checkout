import { useEffect, useRef, useState } from 'react'
import formatPrice from '../utils/formatPrice'
import { handleImageError } from '../utils/imageFallback'
import './ProductCard.css'

const ADDED_FEEDBACK_MS = 1200

function ProductCard({ product, quantityInCart = 0, onAddToCart }) {
  const { title, description, price, image } = product
  const [justAdded, setJustAdded] = useState(false)
  const timerRef = useRef(null)

  // Clear the pending timer if the card unmounts (e.g. user navigates away)
  useEffect(() => () => clearTimeout(timerRef.current), [])

  const handleAdd = () => {
    onAddToCart?.(product)
    setJustAdded(true)
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setJustAdded(false), ADDED_FEEDBACK_MS)
  }

  return (
    <article className="product-card">
      <div className="product-card__image-wrap">
        <img
          className="product-card__image"
          src={image}
          alt={title}
          loading="lazy"
          onError={handleImageError}
        />
        {quantityInCart > 0 && (
          <span className="product-card__in-cart" data-testid="in-cart">
            In cart: {quantityInCart}
          </span>
        )}
      </div>

      <div className="product-card__body">
        <h2 className="product-card__title">{title}</h2>
        <p className="product-card__description">{description}</p>

        <div className="product-card__footer">
          <span className="product-card__price">{formatPrice(price)}</span>
          <button
            type="button"
            className={`btn ${justAdded ? 'btn-success' : 'btn-primary'}`}
            onClick={handleAdd}
            aria-label={`Add ${title} to cart`}
          >
            {justAdded ? 'Added ✓' : 'Add to Cart'}
          </button>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
