import { Link } from 'react-router-dom'
import { shopConfig } from '../config/shopConfig'

interface NotFoundPageProps {
  homePath: string
  homeLabel: string
  isStandalone?: boolean
}

export function NotFoundPage({
  homePath,
  homeLabel,
  isStandalone = false,
}: NotFoundPageProps) {
  const content = (
    <section className="mx-auto w-full max-w-xl rounded-3xl border border-stone-200 bg-white p-6 text-center shadow-xl shadow-stone-900/5 sm:p-10">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-rose-50 text-[var(--color-brand)]">
        <svg
          aria-hidden="true"
          className="size-7"
          fill="none"
          viewBox="0 0 24 24"
        >
          <path
            d="M9.5 9.5 14.5 14m0-4.5-5 5M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
          />
        </svg>
      </div>
      <h1 className="mt-5 text-2xl font-bold tracking-tight sm:text-3xl">
        Página no encontrada
      </h1>
      <p className="mx-auto mt-3 max-w-md leading-7 text-stone-600">
        La dirección ingresada no existe o no está disponible para tu acceso.
      </p>
      <Link
        className="mt-7 inline-flex min-h-12 items-center justify-center rounded-xl bg-[var(--color-brand)] px-5 font-bold text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)]"
        to={homePath}
      >
        {homeLabel}
      </Link>
    </section>
  )

  if (!isStandalone) return content

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--color-surface)] px-4 py-8 text-[var(--color-text)] sm:px-6">
      <div className="w-full">
        <p className="mb-4 text-center text-sm font-bold text-[var(--color-brand)]">
          {shopConfig.branding.name}
        </p>
        <div className="flex justify-center">{content}</div>
      </div>
    </main>
  )
}
