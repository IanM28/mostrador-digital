export const shopConfig = {
  shopId: 'c1e5b000-0000-4000-8000-000000000001',
  name: 'Pollería El Pibe',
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
  calendarWeekdayLabels: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
  paymentMethods: ['efectivo', 'mercado_pago', 'tarjeta'],
  expenseCategories: ['mercaderia', 'operativo'],
  colors: {
    brand: '#9f1239',
    brandStrong: '#881337',
    surface: '#fff7ed',
    text: '#1c1917',
  },
} as const
