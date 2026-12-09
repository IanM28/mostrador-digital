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
  colors: {
    brand: '#9f1239',
    brandStrong: '#881337',
    surface: '#fff7ed',
    text: '#1c1917',
  },
} as const
