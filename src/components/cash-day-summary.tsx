import { useId } from 'react'
import {
  isCashPaymentMethod,
  shopConfig,
} from '../config/shopConfig'
import type {
  CashDaySummary as CashDaySummaryData,
} from '../domain/cash-day-summary'
import { formatCents } from '../lib/money'

interface CashDaySummaryProps {
  summary: CashDaySummaryData
  title?: string
}

export function CashDaySummary({
  summary,
  title = 'Resumen de hoy',
}: CashDaySummaryProps) {
  const titleId = useId()
  const hasExpensesByCategory = shopConfig.expenseCategories.some(
    (category) => summary.expensesByCategory[category] > 0,
  )

  return (
    <section aria-labelledby={titleId}>
      <h2 className="text-xl font-bold tracking-tight" id={titleId}>
        {title}
      </h2>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <SummaryMetric
          label="Total ventas"
          tone="positive"
          value={summary.totalSalesCents}
        />
        <SummaryMetric
          label="Total egresos"
          tone="negative"
          value={summary.totalExpensesCents}
        />
        <SummaryMetric
          label="Balance neto"
          tone={summary.netBalanceCents >= 0 ? 'neutral' : 'negative'}
          value={summary.netBalanceCents}
        />
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {shopConfig.salesChannels.map((channel) => (
          <div
            className="flex items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-[var(--color-accent-soft)] px-4 py-3"
            key={channel}
          >
            <span className="text-sm font-bold text-amber-950">
              {shopConfig.salesChannelSummaryLabels[channel]}
            </span>
            <span className="font-black tabular-nums text-amber-950">
              {formatCents(summary.salesByChannel[channel])}
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="font-bold">Por medio de pago</h3>
        <div className="mt-4 divide-y divide-stone-200">
          {shopConfig.paymentMethods.map((method) => {
            const amounts = summary.byPaymentMethod[method]

            return (
              <div
                className="grid gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(0,1fr))] sm:items-center"
                key={method}
              >
                <div>
                  <p className="font-bold">
                    {isCashPaymentMethod(method)
                      ? shopConfig.copy.cashDrawerLabel
                      : shopConfig.paymentMethodLabels[method]}
                  </p>
                  {isCashPaymentMethod(method) ? (
                    <p className="mt-0.5 text-xs text-stone-500">
                      {shopConfig.copy.cashDrawerDescription}
                    </p>
                  ) : null}
                </div>
                <BreakdownValue label="Ventas" value={amounts.salesCents} />
                <BreakdownValue label="Egresos" value={amounts.expensesCents} />
                <BreakdownValue
                  isEmphasized
                  label="Neto"
                  value={amounts.netCents}
                />
              </div>
            )
          })}
        </div>
      </div>

      {hasExpensesByCategory ? (
        <div className="mt-4 rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
          <h3 className="font-bold">Egresos por categoría</h3>
          <dl className="mt-4 space-y-3">
            {shopConfig.expenseCategories.map((category) => (
              <div
                className="flex items-center justify-between gap-4"
                key={category}
              >
                <dt className="text-sm text-stone-600">
                  {shopConfig.expenseCategoryLabels[category]}
                </dt>
                <dd className="font-bold tabular-nums">
                  {formatCents(summary.expensesByCategory[category])}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </section>
  )
}
interface SummaryMetricProps {
  label: string
  value: number
  tone: 'positive' | 'negative' | 'neutral'
}

function SummaryMetric({ label, value, tone }: SummaryMetricProps) {
  const toneClasses = {
    positive: 'bg-emerald-950 text-white',
    negative: 'bg-white text-stone-950',
    neutral: 'bg-[var(--color-brand)] text-white',
  }

  return (
    <article
      className={`rounded-3xl border border-stone-200 p-5 shadow-sm ${toneClasses[tone]}`}
    >
      <p className="text-sm font-bold opacity-75">{label}</p>
      <p className="mt-2 text-2xl font-black tabular-nums tracking-tight">
        {formatCents(value)}
      </p>
    </article>
  )
}

interface BreakdownValueProps {
  label: string
  value: number
  isEmphasized?: boolean
}

function BreakdownValue({
  label,
  value,
  isEmphasized = false,
}: BreakdownValueProps) {
  return (
    <div className="flex justify-between gap-3 sm:block sm:text-right">
      <span className="text-xs font-medium text-stone-500">{label}</span>
      <span
        className={`block tabular-nums ${isEmphasized ? 'font-black' : 'font-semibold'}`}
      >
        {formatCents(value)}
      </span>
    </div>
  )
}
