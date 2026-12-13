import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
import { useShop } from './application/shop'
import { Header, Empty } from './ui/common'
import { Catalog, Product } from './ui/Catalog'
import { Cart, Checkout } from './ui/Purchase'
import { Orders, OrderPage } from './ui/Orders'
import '@fontsource-variable/manrope'
import './style.css'

// Общая шапка остаётся на экране при смене маршрутов.
function App() {
  // Единое состояние всех страниц и текущий путь без фильтров.
  const shop = useShop()
  const { pathname } = useLocation()
  // При фильтрации оставляем прокрутку на месте.
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return (
    <>
      <Header count={shop.cart.count} />
      <main className="wrap">
        {shop.error && <p role="alert">{shop.error}</p>}
        <Routes>
          <Route path="/" element={<Catalog shop={shop} />} />
          <Route
            path="/product/:id"
            element={<Product key={pathname} shop={shop} />}
          />
          <Route path="/cart" element={<Cart shop={shop} />} />
          <Route path="/checkout" element={<Checkout shop={shop} />} />
          <Route path="/orders" element={<Orders shop={shop} />} />
          <Route path="/order/:id" element={<OrderPage shop={shop} />} />
          <Route
            path="*"
            element={<Empty title="404 — Страница не найдена" />}
          />
        </Routes>
      </main>
    </>
  )
}

// Точка подключения приложения.
const root = document.getElementById('root')
if (root)
  createRoot(root).render(
    <BrowserRouter useTransitions={false}>
      <App />
    </BrowserRouter>,
  )
