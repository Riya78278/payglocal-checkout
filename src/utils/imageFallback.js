// Shown when a product image fails to load (offline, broken URL, etc.)
const FALLBACK_IMAGE =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <rect width="100" height="100" fill="#eef0f3"/>
      <g fill="none" stroke="#9ca3af" stroke-width="3" stroke-linejoin="round">
        <rect x="25" y="30" width="50" height="40" rx="4"/>
        <circle cx="40" cy="44" r="5"/>
        <path d="M27 66l16-14 10 9 8-6 12 11"/>
      </g>
    </svg>`,
  )

export function handleImageError(event) {
  const img = event.currentTarget
  if (img.src !== FALLBACK_IMAGE) {
    img.src = FALLBACK_IMAGE
  }
}
