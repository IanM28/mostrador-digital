import { useState, type FormEvent } from 'react'
import { useAuth } from '../auth/auth-context'
import { shopConfig } from '../config/shopConfig'

export function LoginPage() {
  const { signIn } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') ?? '')
    const password = String(formData.get('password') ?? '')

    const result = await signIn({ email, password })

    if (result.error) setFormError(result.error)
    setIsSubmitting(false)
  }

  return (
    <main className="grid min-h-dvh place-items-center bg-[var(--color-surface)] px-4 py-8 text-[var(--color-text)] sm:px-6">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-xl shadow-stone-900/5 sm:p-8">
        <div className="mb-8 text-center">
          <img
            alt={`Logo de ${shopConfig.branding.name}`}
            className="mx-auto size-28 object-contain"
            height="112"
            src={shopConfig.branding.logoUrl}
            width="112"
          />
          <h1 className="mt-4 text-3xl font-bold tracking-tight">
            {shopConfig.branding.name}
          </h1>
          {shopConfig.branding.tagline ? (
            <p className="mt-1 text-sm font-bold text-[var(--color-brand)]">
              {shopConfig.branding.tagline}
            </p>
          ) : null}
          <p className="mt-2 text-sm leading-6 text-stone-600">
            Ingresá con la cuenta asignada al local.
          </p>
        </div>

        <form className="space-y-5" onSubmit={handleSubmit}>
          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="email">
              Email
            </label>
            <input
              autoComplete="email"
              autoFocus
              className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base outline-none transition focus:border-[var(--color-brand)] focus:ring-4 focus:ring-rose-100"
              disabled={isSubmitting}
              id="email"
              inputMode="email"
              name="email"
              placeholder="nombre@ejemplo.com"
              required
              type="email"
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold" htmlFor="password">
              Contraseña
            </label>
            <input
              autoComplete="current-password"
              className="min-h-12 w-full rounded-xl border border-stone-300 bg-white px-4 text-base outline-none transition focus:border-[var(--color-brand)] focus:ring-4 focus:ring-rose-100"
              disabled={isSubmitting}
              id="password"
              name="password"
              required
              type="password"
            />
          </div>

          {formError ? (
            <p
              aria-live="polite"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
              role="alert"
            >
              {formError}
            </p>
          ) : null}

          <button
            className="min-h-13 w-full rounded-xl bg-[var(--color-brand)] px-5 py-3 font-bold text-white transition hover:bg-[var(--color-brand-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-wait disabled:opacity-70"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? 'Ingresando…' : 'Ingresar'}
          </button>
        </form>
      </section>
    </main>
  )
}
