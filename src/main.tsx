import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { shopConfig } from './config/shopConfig'
import './index.css'

const rootElement = document.getElementById('root')

if (!rootElement) throw new Error('No se encontró el elemento raíz de la aplicación.')

document.title = shopConfig.name
document.documentElement.style.setProperty('--color-brand', shopConfig.colors.brand)
document.documentElement.style.setProperty('--color-brand-strong', shopConfig.colors.brandStrong)
document.documentElement.style.setProperty('--color-surface', shopConfig.colors.surface)
document.documentElement.style.setProperty('--color-text', shopConfig.colors.text)

createRoot(rootElement).render(
  <StrictMode>
    <main className="grid min-h-dvh place-items-center bg-[var(--color-surface)] px-6 text-[var(--color-text)]">
      <p className="text-center text-xl font-semibold text-[var(--color-brand)]">
        {shopConfig.name} — base lista
      </p>
    </main>
  </StrictMode>,
)
