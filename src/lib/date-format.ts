import { shopConfig } from '../config/shopConfig'

export function formatBusinessDate(
  value: string,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  },
): string {
  return new Intl.DateTimeFormat(shopConfig.locale, {
    ...options,
    timeZone: shopConfig.businessDateTimeZone,
  }).format(new Date(`${value}T00:00:00Z`))
}

export function formatBusinessDateRange(from: string, to: string): string {
  if (from === to) return formatBusinessDate(from)

  return `${formatBusinessDate(from)} al ${formatBusinessDate(to)}`
}

export function formatMovementDateTime(
  occurredAt: string,
  showDate: boolean,
): string {
  return new Intl.DateTimeFormat(shopConfig.locale, {
    day: showDate ? '2-digit' : undefined,
    month: showDate ? '2-digit' : undefined,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: shopConfig.displayTimeZone,
  }).format(new Date(occurredAt))
}
