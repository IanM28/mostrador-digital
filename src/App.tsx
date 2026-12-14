import { lazy, Suspense, useState, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './auth/auth-context'
import { isOwnerRole, shopConfig } from './config/shopConfig'
import { LoginPage } from './pages/login'
import { NotFoundPage } from './pages/not-found'
import { AppShell } from './shell/app-shell'

const CashDayPage = lazy(() =>
  import('./pages/cash-day').then((module) => ({ default: module.CashDayPage })),
)
const ClosesPage = lazy(() =>
  import('./pages/closes').then((module) => ({ default: module.ClosesPage })),
)
const HistoryPage = lazy(() =>
  import('./pages/history').then((module) => ({ default: module.HistoryPage })),
)

export function App() {
  const { status, user } = useAuth()

  if (status === 'loading') return <LoadingScreen />
  if (status === 'unauthorized') return <UnauthorizedScreen />
  if (status === 'error') return <AuthErrorScreen />

  if (status === 'unauthenticated')
    return (
      <Routes>
        <Route path="/entrar" element={<LoginPage />} />
        <Route
          path="*"
          element={
            <NotFoundPage
              homeLabel="Volver al ingreso"
              homePath="/entrar"
              isStandalone
            />
          }
        />
      </Routes>
    )

  return (
    <Routes>
      <Route
        path="/entrar"
        element={<Navigate replace to={shopConfig.defaultPath} />}
      />
      <Route element={<AppShell />}>
        <Route path="/caja" element={withRouteLoading(<CashDayPage />)} />
        {user && isOwnerRole(user.role) ? (
          <>
            <Route path="/historial" element={withRouteLoading(<HistoryPage />)} />
            <Route path="/cierres" element={withRouteLoading(<ClosesPage />)} />
          </>
        ) : null}
        <Route
          path="*"
          element={
            <NotFoundPage
              homeLabel="Volver a Caja del día"
              homePath={shopConfig.defaultPath}
            />
          }
        />
      </Route>
    </Routes>
  )
}

function withRouteLoading(page: ReactNode) {
  return <Suspense fallback={<RouteLoadingScreen />}>{page}</Suspense>
}

function RouteLoadingScreen() {
  return (
    <div
      aria-busy="true"
      className="grid min-h-64 place-items-center rounded-3xl border border-stone-200 bg-white"
    >
      <div className="text-center">
        <div className="mx-auto size-9 animate-spin rounded-full border-4 border-rose-100 border-t-[var(--color-brand)]" />
        <p className="mt-4 font-semibold text-stone-700">Cargando vista…</p>
      </div>
    </div>
  )
}

function LoadingScreen() {
  return (
    <main
      aria-busy="true"
      className="grid min-h-dvh place-items-center bg-[var(--color-surface)] px-6 text-center"
    >
      <div>
        <div className="mx-auto size-10 animate-spin rounded-full border-4 border-rose-100 border-t-[var(--color-brand)]" />
        <p className="mt-4 font-semibold text-stone-700">Cargando acceso al local…</p>
      </div>
    </main>
  )
}

function UnauthorizedScreen() {
  const { signOut } = useAuth()
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleSignOut() {
    const result = await signOut()
    if (result.error) setActionError(result.error)
  }

  return (
    <StatusScreen
      action={
        <button className={primaryButtonClasses} onClick={handleSignOut} type="button">
          Volver al ingreso
        </button>
      }
      description="Tu usuario todavía no está habilitado en este local."
      error={actionError}
      title="Acceso pendiente"
    />
  )
}

function AuthErrorScreen() {
  const { errorMessage, retry, signOut } = useAuth()
  const [actionError, setActionError] = useState<string | null>(null)

  async function handleSignOut() {
    const result = await signOut()
    if (result.error) setActionError(result.error)
  }

  return (
    <StatusScreen
      action={
        <div className="flex flex-col gap-3 sm:flex-row">
          <button className={primaryButtonClasses} onClick={retry} type="button">
            Intentar de nuevo
          </button>
          <button className={secondaryButtonClasses} onClick={handleSignOut} type="button">
            Cerrar sesión
          </button>
        </div>
      }
      description={
        errorMessage ?? 'No pudimos cargar tu acceso al local. Intentá nuevamente.'
      }
      error={actionError}
      title="No se pudo cargar la cuenta"
    />
  )
}

interface StatusScreenProps {
  title: string
  description: string
  action: ReactNode
  error?: string | null
}

function StatusScreen({
  title,
  description,
  action,
  error = null,
}: StatusScreenProps) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--color-surface)] px-4 py-8">
      <section className="w-full max-w-lg rounded-3xl border border-stone-200 bg-white p-6 shadow-lg sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.16em] text-[var(--color-brand)]">
          {shopConfig.branding.name}
        </p>
        <h1 className="mt-3 text-2xl font-bold">{title}</h1>
        <p className="mt-3 leading-7 text-stone-600">{description}</p>
        {error ? (
          <p className="mt-4 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        ) : null}
        <div className="mt-7">{action}</div>
      </section>
    </main>
  )
}

const primaryButtonClasses =
  'min-h-12 rounded-xl bg-[var(--color-brand)] px-5 font-bold text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]'

const secondaryButtonClasses =
  'min-h-12 rounded-xl border border-stone-300 px-5 font-bold transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]'
