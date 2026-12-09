export const shopConfig = {
  shopId: 'c1e5b000-0000-4000-8000-000000000001',
  name: 'Pollería El Pibe',
  productName: 'Mostrador digital',
  locale: 'es-AR',
  businessDateTimeZone: 'UTC',
  displayTimeZone: 'America/Argentina/Buenos_Aires',
  ownerRole: 'dueno',
  cashPaymentMethod: 'efectivo',
  defaultEntryKind: 'venta',
  defaultPaymentMethod: 'efectivo',
  noteMaxLength: 280,
  movementDetailLimit: 1_000,
  roleLabels: {
    dueno: 'Dueño',
    mostrador: 'Mostrador',
  },
  paymentMethodLabels: {
    efectivo: 'Efectivo',
    mercado_pago: 'Mercado Pago / Transferencia / QR',
    tarjeta: 'Tarjeta',
  },
  expenseCategoryLabels: {
    mercaderia: 'Mercadería / Proveedores',
    operativo: 'Gastos operativos',
  },
  entryKindLabels: {
    venta: 'Venta',
    egreso: 'Egreso',
  },
  historyPeriods: [
    { value: 'hoy', label: 'Día' },
    { value: 'semana', label: 'Semana' },
    { value: 'mes', label: 'Mes' },
    { value: 'anio', label: 'Año' },
  ],
  navigationItems: [
    { label: 'Caja del día', path: '/caja', ownerOnly: false },
    { label: 'Historial', path: '/historial', ownerOnly: true },
    { label: 'Cierres', path: '/cierres', ownerOnly: true },
  ],
  entryKinds: ['venta', 'egreso'],
  calendarWeekdayLabels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  paymentMethods: ['efectivo', 'mercado_pago', 'tarjeta'],
  expenseCategories: ['mercaderia', 'operativo'],
  colors: {
    brand: '#9f1239',
    brandStrong: '#881337',
    surface: '#fff7ed',
    text: '#1c1917',
  },
  copy: {
    expenseNotePlaceholder: 'Proveedor o qué se compró',
    cashDrawerLabel: 'Efectivo en cajón',
    cashDrawerDescription: 'Neto de ventas y egresos en efectivo',
    voidedExcludedFromSummary:
      'Los anulados permanecen visibles y no integran el resumen.',
    cashDayVoidReason: 'Anulado desde Caja del día',
  },
} as const

export type ShopRole = keyof typeof shopConfig.roleLabels

export function isOwnerRole(role: ShopRole): boolean {
  return role === shopConfig.ownerRole
}

export function isCashPaymentMethod(
  method: keyof typeof shopConfig.paymentMethodLabels,
): boolean {
  return method === shopConfig.cashPaymentMethod
}
