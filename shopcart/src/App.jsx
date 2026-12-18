import { Navigate, Route, Routes } from 'react-router-dom'
import Header from './components/Header'
import Home from './pages/Home'
import Cart from './pages/Cart'
import PaymentResult from './pages/PaymentResult'

function App() {
  return (
    <div className="app">
      <Header />

      <main className="container app-main">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/payment/result" element={<PaymentResult />} />
          {/* Unknown URLs go back to the home screen */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

export default App
