// Mock product catalogue. Replace with an API call later.
// Prices are plain numbers (USD); formatting happens in the UI.

const img = (id) =>
  `https://images.unsplash.com/photo-${id}?w=600&h=600&fit=crop&q=80`

const products = [
  {
    id: 1,
    title: 'Wireless Over-Ear Headphones',
    description:
      'Immersive sound with active noise cancellation, plush ear cushions and up to 30 hours of battery life.',
    price: 129.99,
    image: img('1505740420928-5e560c06d30e'),
  },
  {
    id: 2,
    title: 'Minimal Smartwatch',
    description:
      'Clean round display with heart-rate tracking, sleep insights and a soft silicone strap for all-day wear.',
    price: 199.0,
    image: img('1523275335684-37898b6baf30'),
  },
  {
    id: 3,
    title: 'Instant Film Camera',
    description:
      'Point, shoot and print. A retro-style instant camera with built-in flash and self-timer.',
    price: 89.5,
    image: img('1526170375885-4d8ecf77b99f'),
  },
  {
    id: 4,
    title: 'Lightweight Running Shoes',
    description:
      'Breathable knit upper and a responsive foam sole built for daily runs and long walks.',
    price: 74.99,
    image: img('1542291026-7eec264c27ff'),
  },
  {
    id: 5,
    title: 'Classic Black Sunglasses',
    description:
      'Timeless frame with polarized lenses that cut glare and block 100% of UVA/UVB rays.',
    price: 39.99,
    image: img('1572635196237-14b3f281503f'),
  },
  {
    id: 6,
    title: 'Everyday Backpack',
    description:
      'Water-resistant 20L backpack with a padded laptop sleeve and quick-access front pocket.',
    price: 59.0,
    image: img('1553062407-98eeb64c6a62'),
  },
  {
    id: 7,
    title: 'Floral Eau de Parfum',
    description:
      'A warm, elegant fragrance with notes of jasmine, rose and soft vanilla. 100 ml bottle.',
    price: 115.0,
    image: img('1541643600914-78b084683601'),
  },
  {
    id: 8,
    title: 'Smartphone 128GB',
    description:
      'Edge-to-edge 6.1" display, dual camera system and all-day battery in a sleek glass body.',
    price: 699.0,
    image: img('1511707171634-5f897ff02aa9'),
  },
  {
    id: 9,
    title: 'Ultra-Thin Laptop 14"',
    description:
      'Aluminium body, fast SSD storage and a crisp display — light enough to take anywhere.',
    price: 1099.0,
    image: img('1496181133206-80ce9b88a853'),
  },
  {
    id: 10,
    title: 'Ceramic Coffee Mug',
    description:
      'Matte white stoneware mug that holds 350 ml. Dishwasher and microwave safe.',
    price: 14.99,
    image: img('1514228742587-6b1558fcca3d'),
  },
  {
    id: 11,
    title: 'Slim Wireless Keyboard',
    description:
      'Low-profile keys, quiet typing and a rechargeable battery that lasts about a month.',
    price: 49.99,
    image: img('1587829741301-dc798b83add3'),
  },
  {
    id: 12,
    title: 'Succulent in Pastel Pot',
    description:
      'Low-maintenance live succulent in a matte ceramic pot — perfect for desks and shelves.',
    price: 19.5,
    image: img('1485955900006-10f4d324d411'),
  },
]

export default products
