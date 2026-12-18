const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

export default function formatPrice(amount) {
  return formatter.format(amount)
}
