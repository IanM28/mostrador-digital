import { shopConfig } from '../config/shopConfig'
import type { HistoryPrintReportData } from '../domain/history-print-report'
import {
  formatBusinessDate,
  formatBusinessDateRange,
  formatMovementDateTime,
} from '../lib/date-format'
import { formatCents } from '../lib/money'

interface HistoryPrintReportProps {
  report: HistoryPrintReportData
}

export function HistoryPrintReport({ report }: HistoryPrintReportProps) {
  const copy = shopConfig.copy.historyReport
  const periodLabel =
    shopConfig.historyPeriods.find((option) => option.value === report.period)
      ?.label ?? copy.selectedPeriod

  return (
    <article aria-label={copy.documentTitle} className="print-report">
      <header className="print-report__header">
        <div className="print-report__identity">
          <img
            alt={`Logo de ${shopConfig.branding.name}`}
            className="print-report__logo"
            height="56"
            src={shopConfig.branding.logoBannerUrl ?? shopConfig.branding.logoUrl}
            width="56"
          />
          <div>
            <p className="print-report__brand">{shopConfig.branding.name}</p>
            <h1>{copy.documentTitle}</h1>
          </div>
        </div>
        <dl className="print-report__metadata">
          <MetadataRow label={copy.selectedPeriod} value={periodLabel} />
          <MetadataRow
            label={copy.dateRange}
            value={formatBusinessDateRange(report.from, report.to)}
          />
          <MetadataRow
            label={copy.issuedAt}
            value={formatIssuedAt(report.issuedAt)}
          />
        </dl>
      </header>

      <section>
        <h2>{copy.generalSummary}</h2>
        <dl className="print-report__summary">
          <ReportMetric
            label={copy.totalSales}
            value={report.summary.totalSalesCents}
          />
          <ReportMetric
            label={copy.totalExpenses}
            value={report.summary.totalExpensesCents}
          />
          <ReportMetric
            label={copy.netBalance}
            value={report.summary.netBalanceCents}
          />
        </dl>
      </section>

      <section>
        <h2>{copy.salesChannelBreakdown}</h2>
        <ReportTable
          headers={[copy.salesChannel, copy.sales]}
          rows={shopConfig.salesChannels.map((channel) => [
            shopConfig.salesChannelSummaryLabels[channel],
            formatCents(report.summary.salesByChannel[channel]),
          ])}
        />
      </section>

      <section>
        <h2>{copy.paymentBreakdown}</h2>
        <ReportTable
          headers={[
            copy.paymentMethod,
            copy.sales,
            copy.expenses,
            copy.net,
          ]}
          rows={shopConfig.paymentMethods.map((method) => {
            const amounts = report.summary.byPaymentMethod[method]

            return [
              shopConfig.paymentMethodLabels[method],
              formatCents(amounts.salesCents),
              formatCents(amounts.expensesCents),
              formatCents(amounts.netCents),
            ]
          })}
        />
      </section>

      <section>
        <h2>{copy.expenseBreakdown}</h2>
        <ReportTable
          headers={[copy.category, copy.amount]}
          rows={shopConfig.expenseCategories.map((category) => [
            shopConfig.expenseCategoryLabels[category],
            formatCents(report.summary.expensesByCategory[category]),
          ])}
        />
      </section>

      {report.period === 'hoy' ? <DailyCloseSection report={report} /> : null}
      {report.period === 'semana' ? <DailyBreakdown report={report} /> : null}
      {report.period === 'mes' || report.period === 'anio' ? (
        <SubperiodBreakdown report={report} />
      ) : null}
      {report.period === 'hoy' || report.period === 'semana' ? (
        <MovementDetail report={report} />
      ) : null}

      <footer>{copy.voidedDisclaimer}</footer>
    </article>
  )
}

function DailyCloseSection({ report }: HistoryPrintReportProps) {
  const copy = shopConfig.copy.historyReport
  const close = report.dailyClose

  return (
    <section>
      <h2>{copy.cashStatus}</h2>
      <p className="print-report__status">
        {close?.closedAt ? copy.closedStatus : copy.openStatus}
      </p>
      <ReportTable
        headers={[copy.openingCash, copy.expectedCash, copy.countedCash, copy.difference]}
        rows={[
          [
            formatCents(close?.openingCashCents ?? 0),
            formatOptionalCents(close?.expectedCashCents),
            formatOptionalCents(close?.countedCashCents),
            formatOptionalCents(close?.differenceCents),
          ],
        ]}
      />
    </section>
  )
}

function DailyBreakdown({ report }: HistoryPrintReportProps) {
  const copy = shopConfig.copy.historyReport

  return (
    <section>
      <h2>{copy.dailyBreakdown}</h2>
      <ReportTable
        headers={[copy.date, copy.sales, copy.expenses, copy.net]}
        rows={report.dailyTotals.map((total) => [
          formatBusinessDate(total.businessDate),
          formatCents(total.salesCents),
          formatCents(total.expensesCents),
          formatCents(total.netCents),
        ])}
      />
    </section>
  )
}

function SubperiodBreakdown({ report }: HistoryPrintReportProps) {
  const copy = shopConfig.copy.historyReport
  const title =
    report.period === 'mes' ? copy.weeklyBreakdown : copy.monthlyBreakdown

  return (
    <section>
      <h2>{title}</h2>
      <ReportTable
        headers={[copy.subperiod, copy.sales, copy.expenses, copy.net]}
        rows={report.subperiodTotals.map((total) => [
          report.period === 'mes'
            ? formatBusinessDateRange(total.from, total.to)
            : formatBusinessDate(total.from, {
                month: 'long',
                year: 'numeric',
              }),
          formatCents(total.salesCents),
          formatCents(total.expensesCents),
          formatCents(total.netCents),
        ])}
      />
    </section>
  )
}

function MovementDetail({ report }: HistoryPrintReportProps) {
  const copy = shopConfig.copy.historyReport
  const shouldShowDate = report.from !== report.to

  return (
    <section>
      <h2>{copy.movementDetail}</h2>
      {report.hasTruncatedMovements ? (
        <p className="print-report__notice">{copy.truncatedMovementDetail}</p>
      ) : null}
      {report.entries.length === 0 ? (
        <p>{copy.noMovements}</p>
      ) : (
        <ReportTable
          headers={[
            copy.date,
            copy.kind,
            copy.salesChannel,
            copy.paymentMethod,
            copy.note,
            copy.amount,
          ]}
          rows={report.entries.map((entry) => [
            formatMovementDateTime(entry.occurred_at, shouldShowDate),
            shopConfig.entryKindLabels[entry.kind],
            entry.sales_channel
              ? shopConfig.salesChannelLabels[entry.sales_channel]
              : '—',
            shopConfig.paymentMethodLabels[entry.payment_method],
            entry.note ?? '—',
            `${entry.kind === 'egreso' ? '−' : ''}${formatCents(entry.amount_cents)}`,
          ])}
        />
      )}
    </section>
  )
}

function ReportMetric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{formatCents(value)}</dd>
    </div>
  )
}

function MetadataRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function ReportTable({
  headers,
  rows,
}: {
  headers: string[]
  rows: string[][]
}) {
  return (
    <table>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">
              {header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, rowIndex) => (
          <tr key={`${row[0]}-${rowIndex}`}>
            {row.map((cell, cellIndex) => (
              <td key={`${cellIndex}-${cell}`}>{cell}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function formatIssuedAt(value: string): string {
  return new Intl.DateTimeFormat(shopConfig.locale, {
    dateStyle: 'short',
    timeStyle: 'short',
    timeZone: shopConfig.displayTimeZone,
  }).format(new Date(value))
}

function formatOptionalCents(value: number | null | undefined): string {
  return value === null || value === undefined ? '—' : formatCents(value)
}
