import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

// Точка подключения приложения к HTML-странице.
const root = document.getElementById('root')
if (root)
  createRoot(root).render(
    <BrowserRouter>
      <h1>SoulStore</h1>
    </BrowserRouter>,
  )
