import type { ReactNode } from 'react'

interface PlaceholderPageProps {
  title: string
  description: string
  eyebrow: string
  children?: ReactNode
}

export function PlaceholderPage({
  title,
  description,
  eyebrow,
  children,
}: PlaceholderPageProps) {
  return (
    <section className="rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-bold uppercase tracking-[0.16em] text-[var(--color-brand)]">
        {eyebrow}
      </p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">{title}</h1>
      <p className="mt-3 max-w-2xl leading-7 text-stone-600">{description}</p>
      {children}
    </section>
  )
}
