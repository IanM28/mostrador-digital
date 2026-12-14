import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { AuthProvider } from './auth/auth-context'
import { shopConfig, shopPageTitle } from './config/shopConfig'
import './index.css'

const rootElement = document.getElementById('root')

if (!rootElement) throw new Error('No se encontró el elemento raíz de la aplicación.')

document.title = shopPageTitle
document.documentElement.style.setProperty('--color-brand', shopConfig.colors.brand)
document.documentElement.style.setProperty('--color-brand-strong', shopConfig.colors.brandStrong)
document.documentElement.style.setProperty('--color-accent', shopConfig.colors.accent)
document.documentElement.style.setProperty('--color-accent-soft', shopConfig.colors.accentSoft)
document.documentElement.style.setProperty('--color-surface', shopConfig.colors.surface)
document.documentElement.style.setProperty('--color-text', shopConfig.colors.text)

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
