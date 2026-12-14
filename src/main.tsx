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
document.documentElement.style.setProperty(
  '--color-brand',
  shopConfig.branding.colors.primary,
)
document.documentElement.style.setProperty(
  '--color-brand-strong',
  shopConfig.branding.colors.accent,
)
document.documentElement.style.setProperty(
  '--color-accent',
  shopConfig.branding.colors.secondary,
)
document.documentElement.style.setProperty(
  '--color-accent-soft',
  `color-mix(in srgb, ${shopConfig.branding.colors.secondary} 20%, white)`,
)
document.documentElement.style.setProperty(
  '--color-surface',
  shopConfig.branding.colors.bgWarm,
)
document.documentElement.style.setProperty(
  '--color-text',
  shopConfig.branding.colors.textDark,
)
document.documentElement.style.setProperty(
  '--color-text-muted',
  shopConfig.branding.colors.textMuted,
)
document.documentElement.style.setProperty(
  '--color-border',
  shopConfig.branding.colors.border,
)
document.documentElement.style.setProperty(
  '--font-title',
  shopConfig.branding.typography.titleFont,
)
document.documentElement.style.setProperty(
  '--font-body',
  shopConfig.branding.typography.bodyFont,
)

createRoot(rootElement).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
)
