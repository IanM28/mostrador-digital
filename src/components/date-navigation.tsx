import { shopConfig } from '../config/shopConfig'
import {
  shiftPeriodDate,
  type HistoryPeriod,
} from '../domain/period-navigation'

interface DateNavigationProps {
  date: string
  label: string
  period: HistoryPeriod
  today: string
  onDateChange: (date: string) => void
}

export function DateNavigation({
  date,
  label,
  period,
  today,
  onDateChange,
}: DateNavigationProps) {
  const periodLabel =
    shopConfig.historyPeriods.find((option) => option.value === period)?.label ??
    'Período'

  function handleShift(direction: -1 | 1) {
    onDateChange(
      shiftPeriodDate({
        date,
        period,
        direction,
        maximumDate: today,
      }),
    )
  }

  return (
    <div>
      <span className="text-sm font-bold text-stone-800">{label}</span>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          aria-label={`${periodLabel} anterior`}
          className={secondaryButtonClasses}
          onClick={() => handleShift(-1)}
          type="button"
        >
          Anterior
        </button>

        <input
          aria-label={label}
          className="min-h-11 w-40 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-stone-950 outline-none transition focus:border-[var(--color-brand)] focus:ring-3 focus:ring-rose-100"
          max={today}
          onChange={(event) => {
            if (event.target.value) onDateChange(event.target.value)
          }}
          type="date"
          value={date}
        />

        <button
          aria-label={`${periodLabel} siguiente`}
          className={secondaryButtonClasses}
          disabled={date >= today}
          onClick={() => handleShift(1)}
          type="button"
        >
          Siguiente
        </button>

        {date !== today ? (
          <button
            className="min-h-11 rounded-xl bg-stone-900 px-4 text-sm font-bold text-white transition hover:bg-stone-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-900"
            onClick={() => onDateChange(today)}
            type="button"
          >
            {period === 'hoy' ? 'Volver a hoy' : `${periodLabel} actual`}
          </button>
        ) : null}
      </div>
    </div>
  )
}

const secondaryButtonClasses =
  'min-h-11 rounded-xl border border-stone-300 bg-white px-4 text-sm font-bold text-stone-700 transition hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-brand)] disabled:cursor-not-allowed disabled:opacity-40'
