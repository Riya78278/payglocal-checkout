import { useEffect } from 'react'
import products from '../data/products'
import ProductCard from '../components/ProductCard'
import { useCart } from '../context/CartContext'
import './Home.css'

function Home() {
  const { items, addToCart } = useCart()
  const quantityById = Object.fromEntries(
    items.map((item) => [item.id, item.quantity]),
  )

  useEffect(() => {
    document.title = 'ShopCart · All Products'
  }, [])

  return (
    <section>
      <div className="home__heading">
        <h1>All Products</h1>
        <span className="home__count">{products.length} items</span>
      </div>

      <div className="product-grid">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            quantityInCart={quantityById[product.id] ?? 0}
            onAddToCart={addToCart}
          />
        ))}
      </div>
    </section>
  )
}

export default Home
