import { shopConfig } from '../config/shopConfig'
import type { CashSummary } from '../domain/cash-day-summary'
import type { DailyTotal } from '../domain/period-navigation'

interface BuildPeriodCsvInput {
  dailyTotals: Omit<DailyTotal, 'netCents'>[]
  summary: CashSummary
}

export function buildPeriodCsv({
  dailyTotals,
  summary,
}: BuildPeriodCsvInput): string {
  const rows: CsvValue[][] = [
    ['fecha', 'ventas_centavos', 'egresos_centavos'],
    ...dailyTotals.map((total) => [
      total.businessDate,
      total.salesCents,
      total.expensesCents,
    ]),
    [],
    ['resumen', 'ventas_centavos', 'egresos_centavos', 'neto_centavos'],
  ]

  for (const method of shopConfig.paymentMethods) {
    const amounts = summary.byPaymentMethod[method]
    rows.push([
      shopConfig.paymentMethodLabels[method],
      amounts.salesCents,
      amounts.expensesCents,
      amounts.netCents,
    ])
  }

  rows.push(
    [],
    ['canal_venta', 'ventas_centavos'],
    ...shopConfig.salesChannels.map((channel) => [
      shopConfig.salesChannelSummaryLabels[channel],
      summary.salesByChannel[channel],
    ]),
    [],
    ['categoria_egreso', 'egresos_centavos'],
    ...shopConfig.expenseCategories.map((category) => [
      shopConfig.expenseCategoryLabels[category],
      summary.expensesByCategory[category],
    ]),
    [],
    [
      'resultado_caja',
      summary.totalSalesCents,
      summary.totalExpensesCents,
      summary.netBalanceCents,
    ],
  )

  return `\uFEFF${rows.map(toCsvRow).join('\r\n')}\r\n`
}

export function downloadCsv({
  contents,
  filename,
}: {
  contents: string
  filename: string
}) {
  const url = URL.createObjectURL(
    new Blob([contents], { type: 'text/csv;charset=utf-8' }),
  )
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
}

function toCsvRow(values: CsvValue[]): string {
  return values.map(escapeCsvValue).join(';')
}

function escapeCsvValue(value: CsvValue): string {
  const text = String(value ?? '')

  if (!/[;"\r\n]/.test(text)) return text

  return `"${text.replaceAll('"', '""')}"`
}

type CsvValue = string | number | null
