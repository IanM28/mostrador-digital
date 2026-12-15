import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/auth-context'
import { OperationNoticeProvider } from '../components/offline-notice'
import { isOwnerRole, shopConfig } from '../config/shopConfig'

export function AppShell() {
  const { user, signOut } = useAuth()
  const [isSigningOut, setIsSigningOut] = useState(false)
  const [signOutError, setSignOutError] = useState<string | null>(null)

  if (!user) return null

  const navigationItems = shopConfig.navigationItems.filter(
    (item) => !item.ownerOnly || isOwnerRole(user.role),
  )
  const { branding } = shopConfig

  async function handleSignOut() {
    setSignOutError(null)
    setIsSigningOut(true)

    const result = await signOut()

    if (result.error) {
      setSignOutError(result.error)
      setIsSigningOut(false)
    }
  }

  return (
    <OperationNoticeProvider>
      <div className="relative isolate min-h-dvh bg-[var(--color-surface)] text-[var(--color-text)]">
      <div
        aria-hidden="true"
        className="app-watermark pointer-events-none fixed inset-0 z-0 bg-center bg-no-repeat"
        style={{
          backgroundImage: branding.watermarkUrl
            ? `url(${branding.watermarkUrl})`
            : undefined,
          backgroundSize: 'min(60vw, 36rem)',
          mixBlendMode: 'multiply',
          opacity: branding.watermarkOpacity ?? 0.025,
        }}
      />
      <header className="fixed inset-x-0 top-0 z-10 border-b border-[var(--color-border)] bg-white/95 shadow-sm backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <img
              alt={`Logo de ${branding.name}`}
              className="size-14 shrink-0 object-contain"
              height="56"
              src={branding.logoBannerUrl ?? branding.logoUrl}
              width="56"
            />
            <div className="min-w-0">
              <div className="flex min-w-0 items-baseline gap-2">
                <p
                  className="truncate text-lg font-bold tracking-tight"
                  style={{ fontFamily: 'var(--font-title)' }}
                >
                  {branding.name}
                </p>
                {branding.tagline ? (
                  <span className="hidden shrink-0 text-xs font-bold text-[var(--color-brand)] sm:inline">
                    {branding.tagline}
                  </span>
                ) : null}
              </div>
              <div className="mt-1 flex min-w-0 items-center gap-2">
                <span className="truncate text-sm text-stone-600">
                  {user.fullName}
                </span>
                <span className="shrink-0 rounded-full bg-[var(--color-accent-soft)] px-2.5 py-1 text-xs font-bold text-[var(--color-brand)]">
                  {shopConfig.roleLabels[user.role]}
                </span>
              </div>
            </div>
          </div>

          <button
            className="min-h-11 shrink-0 rounded-xl border border-stone-300 px-4 text-sm font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-wait disabled:opacity-60"
            disabled={isSigningOut}
            onClick={handleSignOut}
            type="button"
          >
            {isSigningOut ? 'Saliendo…' : 'Salir'}
          </button>
        </div>

        <nav aria-label="Navegación principal" className="mx-auto max-w-6xl px-4 sm:px-6">
          <ul className="flex gap-1 overflow-x-auto">
            {navigationItems.map((item) => (
              <li className="min-w-fit" key={item.path}>
                <NavLink
                  className={({ isActive }) =>
                    [
                      'flex min-h-12 items-center border-b-3 px-3 text-sm font-bold transition',
                      isActive
                        ? 'border-[var(--color-brand)] text-[var(--color-brand)]'
                        : 'border-transparent text-stone-600 hover:text-stone-950',
                    ].join(' ')
                  }
                  to={item.path}
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {signOutError ? (
          <p
            aria-live="polite"
            className="border-t border-red-200 bg-red-50 px-4 py-2 text-center text-sm font-medium text-red-800"
            role="alert"
          >
            {signOutError}
          </p>
        ) : null}
      </header>

      <main className="relative z-[1] mx-auto max-w-6xl px-4 pb-8 pt-40 sm:px-6">
        <Outlet />
      </main>
      </div>
    </OperationNoticeProvider>
  )
}
