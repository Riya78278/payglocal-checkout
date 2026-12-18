import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getOrder } from '../api/payments'
import { useCart } from '../context/CartContext'
import formatPrice from '../utils/formatPrice'
import './PaymentResult.css'

const POLL_EVERY_MS = 3000
const MAX_POLLS = 10

function PaymentResult() {
  const [params] = useSearchParams()
  const orderId = params.get('orderId')
  const { clearCart } = useCart()
  const [order, setOrder] = useState(null)
  const [error, setError] = useState(orderId ? '' : 'No order was found for this payment.')

  // Load the order from the server (the only source of truth). Keep checking
  // for a short while if PayGlocal is still processing.
  useEffect(() => {
    if (!orderId) return
    let cancelled = false
    let polls = 0
    let timer

    const load = async () => {
      try {
        const data = await getOrder(orderId)
        if (cancelled) return
        setOrder(data)
        if (data.status === 'pending' && ++polls < MAX_POLLS) {
          timer = setTimeout(load, POLL_EVERY_MS)
        }
      } catch (err) {
        if (!cancelled) setError(err.message)
      }
    }
    load()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [orderId])

  // Empty the cart only once the server confirms payment, and only once per order
  useEffect(() => {
    if (order?.status !== 'paid') return
    const key = `shopcart.cleared.${order.id}`
    if (sessionStorage.getItem(key)) return
    clearCart()
    sessionStorage.setItem(key, '1')
  }, [order, clearCart])

  useEffect(() => {
    document.title = 'Payment · ShopCart'
  }, [])

  if (error) {
    return (
      <Result tone="failed" title="Something went wrong" icon="!">
        <p>{error}</p>
        <Actions primary={{ to: '/cart', label: 'Back to cart' }} />
      </Result>
    )
  }

  if (!order) {
    return (
      <Result tone="pending" title="Checking your payment…" icon="…">
        <p>This only takes a moment.</p>
      </Result>
    )
  }

  const amount = <strong>{formatPrice(Number(order.amount))}</strong>

  if (order.status === 'paid') {
    return (
      <Result tone="paid" title="Payment successful" icon="✓">
        <p>Thank you! We received {amount} for your order.</p>
        <OrderRef id={order.id} />
        <Actions primary={{ to: '/', label: 'Continue shopping' }} />
      </Result>
    )
  }

  if (order.status === 'pending') {
    return (
      <Result tone="pending" title="Payment is processing" icon="…">
        <p>We are waiting for confirmation of {amount}. This page updates by itself.</p>
        <OrderRef id={order.id} />
        <Actions primary={{ to: '/', label: 'Continue shopping' }} />
      </Result>
    )
  }

  return (
    <Result tone="failed" title="Payment not completed" icon="✕">
      <p>Your payment of {amount} did not go through, and you have not been charged. Your cart is still saved.</p>
      <OrderRef id={order.id} />
      <Actions primary={{ to: '/cart', label: 'Try again' }} secondary={{ to: '/', label: 'Continue shopping' }} />
    </Result>
  )
}

function Result({ tone, title, icon, children }) {
  return (
    <section className={`result result--${tone}`} data-testid="payment-result" data-status={tone}>
      <div className="result__icon" aria-hidden="true">
        {icon}
      </div>
      <h1>{title}</h1>
      {children}
    </section>
  )
}

function OrderRef({ id }) {
  return (
    <p className="result__ref">
      Order reference: <code>{id}</code>
    </p>
  )
}

function Actions({ primary, secondary }) {
  return (
    <div className="result__actions">
      <Link to={primary.to} className="btn btn-primary btn-lg">
        {primary.label}
      </Link>
      {secondary && (
        <Link to={secondary.to} className="btn btn-ghost btn-lg">
          {secondary.label}
        </Link>
      )}
    </div>
  )
}

export default PaymentResult
