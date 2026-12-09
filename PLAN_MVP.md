# Plan de ejecución — Pollería El Pibe

Libro de caja para el mostrador de Crespo. Una fase por agente, en orden. La fase siguiente empieza cuando la verificación de la actual está marcada. No se adelantan pantallas ni se amplía el alcance.

El esquema de datos ya está en `supabase/migrations/20261202000000_init.sql`. No se reescribe. Si hace falta un cambio de base, va en una migración nueva.

Stack cerrado: Vite, React, TypeScript, Tailwind, `supabase-js`. Sitio estático. Sin Next.js, sin librería de componentes y sin librería de gráficos.

## Alcance cerrado

Entra en esta v1:

- Venta por monto y un medio de pago, en un toque.
- Egreso con categoría, medio y nota opcional.
- Tres medios: Efectivo, Mercado Pago (transferencia y QR), Tarjeta (débito y crédito).
- Dos categorías: Mercadería, Gastos del local.
- Cierre del día: fondo, efectivo esperado, contado, diferencia, y aviso si el día cambió después de cerrar.
- Períodos: Hoy, Ayer, Esta semana, Este mes, Este año, y un rango. CSV de ese período.
- Anular y editar. La sesión queda iniciada. PWA en la tablet y la misma web en el celular.
- Dos usuarios (dueño y mostrador), creados en el panel de Supabase. Los dos pueden cargar y anular mientras la caja está abierta. Historial y cierres quedan reservados al dueño.

Queda para v2, y no se construye en estas fases:

- Catálogo, kilos, stock, pago mixto en un solo movimiento.
- Separar débito/crédito, o transferencia y QR, en botones distintos.
- Proveedores con cuenta corriente, ticket impreso, cola offline.
- Alta de usuarios dentro de la app, integrar el posnet.
- Factura electrónica. Este sistema es el libro interno del local.

## Reglas de negocio

- Los montos se guardan en centavos de peso (`bigint`), nunca en `number` con decimales. `$12.500` es `1250000`. `$12.500,50` es `1250050`.
- El día de caja es la fecha en `America/Argentina/Buenos_Aires`. La calcula el servidor en `entries.business_date` a partir de `occurred_at`. La carga rápida no envía fecha ni hora: valen los default de la base. Una venta de las 22:00 queda en ese día.
- El “hoy” de los filtros sale de la base (`today_art()`, fase 1), no del reloj de la tablet.
- Esta semana corre de lunes a hoy. Este mes, del día 1 a hoy. Este año, del 1 de enero a hoy. Los bordes son inclusivos y se comparan contra `business_date`.
- Arqueo de efectivo, solo billete y moneda:

```text
efectivo esperado = fondo inicial + ventas en efectivo − egresos en efectivo
diferencia        = efectivo contado − efectivo esperado
```

- Mercado Pago y tarjeta se muestran en el desglose y no entran al efectivo esperado.
- Resultado de caja = todas las ventas − todos los egresos. Es un resultado de caja: la mercadería se anota cuando se paga. No es ganancia contable.
- Neto de un medio = ventas de ese medio − egresos de ese medio. El neto de efectivo más el fondo es el esperado del cajón.
- El fondo arranca en 0. No se copia solo del día anterior.
- Al cerrar se guarda una foto (`expected_cash_cents`, `difference_cents`, `counted_cash_cents`, `closed_at`, `closed_by`). El día queda bloqueado para nuevas cargas, ediciones y anulaciones tanto en la interfaz como en la base.
- No hay borrado. Anular completa `voided_at` y `voided_by` (la razón es opcional, tope 280 caracteres). Lo anulado sigue en la lista y sale de los totales. Deshacer es una anulación con razón `Deshacer`.
- El autor lo escribe el trigger `entries_set_author`. El cliente no manda `created_by`. No se puede cambiar `id`, `shop_id` ni `created_by`.
- Una venta lleva `category` en null. Un egreso lleva `mercaderia` u `operativo`. El monto es siempre mayor que cero.
- Hasta que Supabase confirma el insert, el monto sigue en el teclado y no se muestra como guardado.
- La app usa la anon key. La `service_role` no entra al repositorio ni al frontend.
- Un local, una caja. El `shop_id` se lee de `shop_members` de la sesión. La fila semilla es `c1e5b000-0000-4000-8000-000000000001`.

Día de ejemplo para la fase 5 (centavos entre paréntesis):

| Concepto | Pesos | Centavos |
| --- | ---: | ---: |
| Fondo | 20.000 | 2.000.000 |
| Venta efectivo | 80.000 | 8.000.000 |
| Venta Mercado Pago | 45.000 | 4.500.000 |
| Venta tarjeta | 15.000 | 1.500.000 |
| Egreso operativo en efectivo | 2.000 | 200.000 |
| Egreso mercadería en Mercado Pago | 30.000 | 3.000.000 |
| Efectivo esperado | 98.000 | 9.800.000 |
| Contado de prueba | 97.500 | 9.750.000 |
| Diferencia | −500 | −50.000 |
| Resultado de caja | 108.000 | 10.800.000 |

## Mapa de fases

| Fase | Entrega | Depende de |
| --- | --- | --- |
| 1 | Proyecto, tipos, dinero, fechas y `today_art()` | Este archivo y la migración inicial |
| 2 | Login, cáscara de tres destinos, sesión | Fase 1 verificada, proyecto Supabase con usuarios |
| 3 | Venta en un toque | Fase 2 |
| 4 | Egreso | Fase 3 |
| 5 | Caja, períodos, arqueo, CSV | Fase 4 |
| 6 | Anular, editar, sin red, PWA, aceptación | Fase 5 |

Copys de interfaz en español. Identificadores de código en inglés.

## Fase 1 — Proyecto y contrato de datos

Objetivo: un Vite que compila, helpers puros de dinero y de períodos, y la función de “hoy” en la base. Todavía no hay pantallas de venta ni de caja.

Archivos a crear:

- `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `src/index.css`
- `.env.example`, `.gitignore`
- `src/lib/supabase.ts`
- `src/lib/money.ts`, `src/lib/money.test.ts`
- `src/lib/periods.ts`, `src/lib/periods.test.ts`
- `src/lib/database.types.ts`
- `supabase/migrations/20261203120000_today_art.sql`

Archivos que no se modifican: `supabase/migrations/20261202000000_init.sql`.

- [ ] Crear la app en la raíz con el template oficial `react-ts` de Vite y agregar Tailwind según la guía vigente de Tailwind para Vite.
- [ ] Dejar `.env.example` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` vacías. Ignorar `.env` y `.env.local`.
- [ ] Crear el cliente en `src/lib/supabase.ts` leyendo solo esas dos variables. Si faltan, fallar al arrancar con un mensaje claro. No hay fallback con otra clave.
- [ ] Volcar en `src/lib/database.types.ts` los tipos de `shops`, `profiles`, `shop_members`, `entries`, `daily_closes` y de los enum `member_role`, `payment_method`, `entry_kind`, `expense_category`. Incluir los argumentos y el retorno de `period_summary`, `daily_totals`, `business_date_art` y `today_art`.
- [ ] En `src/lib/money.ts`: `parsePesosToCents(input: string): number | null` y `formatCents(cents: number): string`. Aceptar dígitos y una coma decimal. Rechazar vacío, negativo, más de dos decimales y más de 9 dígitos en la parte entera. `12500` → `1250000`. `12500,5` → `1250050`. `formatCents(1250000)` muestra `$12.500` sin decimales; `formatCents(1250050)` muestra `$12.500,50`.
- [ ] En `src/lib/periods.ts`, dada una fecha `YYYY-MM-DD` que ya está en hora de Argentina, devolver `{ from, to }` inclusivos para `hoy`, `ayer`, `semana`, `mes`, `anio` y `rango`. La semana empieza el lunes. No usar `Date` local del navegador para decidir el día de hoy: la fecha de entrada es la que devuelve la base.
- [ ] Agregar `supabase/migrations/20261203120000_today_art.sql` con `public.today_art() returns date`, `security invoker`, `select public.business_date_art(now())`. Revocar ejecución a `public` y `anon`. Conceder ejecución a `authenticated`.
- [ ] Cubrir dinero y períodos con pruebas (Vitest). Casos mínimos: pesos enteros, un decimal, coma y rechazo; semana que cruza de mes; 1 de enero; un lunes (la semana es ese mismo día).
- [ ] Dejar `src/main.tsx` en un texto fijo: “Pollería El Pibe — base lista”. Sin login y sin teclado.

Verificación, antes de la fase 2:

- [ ] `npm test` pasa.
- [ ] `npm run build` pasa.
- [ ] El repo no contiene `service_role` ni una anon key real.
- [ ] `20261202000000_init.sql` sigue igual.
- [ ] Si ya existe el proyecto Supabase: la migración inicial y `today_art` están aplicadas, hay dos usuarios, y cada uno tiene fila en `shop_members` (`dueno` y `mostrador`). `select public.today_art();` con sesión devuelve la fecha de Argentina. Sin sesión, `entries` no se lee.

La fase 2 no empieza sin un proyecto Supabase aplicado y los dos usuarios. Si ese paso lo hace una persona en el panel, queda anotado acá y la fase 1 igual puede cerrar sus pruebas locales.

## Fase 2 — Sesión y cáscara

Objetivo: entrar con email y clave, caer en Vender, y moverse entre Vender, Egreso y Caja. Las tres pantallas están vacías de negocio.

Archivos a crear:

- `src/pages/login.tsx`
- `src/auth/session.tsx`
- `src/shell/app-shell.tsx`
- `src/pages/vender.tsx`
- `src/pages/egreso.tsx`
- `src/pages/caja.tsx`
- `src/App.tsx`

Archivos a modificar: `src/main.tsx`.

- [ ] Rutas: `/entrar`, `/vender`, `/egreso`, `/caja`. `/` manda a `/vender` con sesión y a `/entrar` sin sesión. Una ruta privada sin sesión vuelve a `/entrar`.
- [ ] Login con `signInWithPassword`. La sesión persiste al recargar (el default de supabase-js en `localStorage`).
- [ ] Después del login, leer `shop_members` de `auth.uid()` junto con `shops` y `profiles`. Guardar `shopId` y `role` en el estado de sesión. Sin filas de miembro, mostrar “Tu usuario todavía no está habilitado en el local.” y no dejar cargar.
- [ ] Pedir la fecha de hoy con `rpc('today_art')` y dejarla disponible para las fases siguientes. Mostrarla en la cáscara en formato `es-AR`.
- [ ] Barra fija con tres destinos: Vender, Egreso, Caja. Área útil arriba de la barra. Destino activo reconocible. Botones de al menos 48px de alto.
- [ ] Vender, Egreso y Caja muestran solo su título y la fecha de hoy que vino de la base.
- [ ] Cerrar sesión vuelve a `/entrar` y limpia el estado del local.

Verificación, antes de la fase 3:

- [ ] El mostrador entra y cae en `/vender`. Recargar no pide la clave otra vez.
- [ ] Dueño y mostrador ven la misma cáscara.
- [ ] Un usuario autenticado sin fila en `shop_members` ve el aviso y no ve un teclado.
- [ ] La fecha de la cáscara coincide con `today_art()` de la base, aunque el reloj del aparato esté corrido un día.
- [ ] `npm run build` pasa.

## Fase 3 — Venta rápida

Objetivo: tipear un monto y guardarlo con un toque en el medio de pago.

Archivos a crear:

- `src/components/keypad.tsx`
- `src/components/payment-methods.tsx`
- `src/components/amount-display.tsx`
- `src/components/movement-list.tsx`

Archivos a modificar: `src/pages/vender.tsx`.

- [ ] Teclado: dígitos, `00`, borrar, y coma para centavos. El display usa `formatCents`. No hay botón Confirmar.
- [ ] Tres botones del mismo tamaño, alto mínimo 64px: Efectivo (`efectivo`), Mercado Pago (`mercado_pago`, texto secundario “Transferencia y QR”), Tarjeta (`tarjeta`, texto secundario “Débito y crédito”). Efectivo es el botón enfatizado. Los otros dos comparten el estilo secundario.
- [ ] El toque inserta en `entries` solo `shop_id`, `kind: 'venta'`, `amount_cents` y `payment_method`. No enviar `occurred_at`, `business_date`, `created_by` ni `category`.
- [ ] Mientras el request está en curso, los tres botones ignoran otro toque y el monto no se borra. Si falla, el monto sigue y se muestra “No se guardó. Revisá internet y tocá de nuevo.” Si responde bien, el teclado vuelve a cero.
- [ ] Tras guardar, una barra “Venta de {monto} en {medio}” con Deshacer durante unos segundos. Deshacer actualiza esa fila: `voided_at`, `voided_by` = usuario de la sesión, `void_reason` = `Deshacer`.
- [ ] Lista de movimientos de hoy (`business_date` = fecha de `today_art`), ventas y egresos, más reciente primero. Lo anulado se ve tachado y no se suma en un total chico de la propia lista. El nombre sale de `profiles` vía `created_by`.
- [ ] En horizontal, teclado y lista conviven. En angosto, la lista queda debajo del teclado.

Verificación, antes de la fase 4:

- [ ] `$12.500` en efectivo queda en `entries` con `amount_cents = 1250000`, `kind = venta`, `category` null y `created_by` igual al usuario de la sesión, aunque el cliente no lo haya mandado.
- [ ] Un insert de prueba con `occurred_at` en las 22:00 hora de Argentina cae en `business_date` de ese día. La carga normal, sin mandar fecha, también cae en `today_art()`.
- [ ] Cortar la red (o forzar un error) deja el monto en el teclado y no agrega una fila.
- [ ] Deshacer saca esa venta de la suma de la lista y la deja visible como anulada.
- [ ] `npm test` y `npm run build` pasan.

## Fase 4 — Egreso

Objetivo: el mismo teclado, con categoría obligatoria y nota opcional.

Archivos a crear:

- `src/components/category-picker.tsx`

Archivos a modificar: `src/components/keypad.tsx` (si hace falta extraer el estado del monto para reutilizarlo), `src/pages/egreso.tsx`, `src/components/movement-list.tsx` si la lista de hoy debe enlazarse también desde Egreso.

- [ ] Reutilizar teclado, display y botones de medio. No duplicar el parseo de pesos.
- [ ] Dos opciones obligatorias antes de guardar: Mercadería (`mercaderia`) y Gastos del local (`operativo`). Sin categoría, los botones de medio no envían.
- [ ] Nota opcional, máximo 280 caracteres, placeholder “Proveedor o qué se compró”. Vacía se manda como `null`.
- [ ] Insertar `kind: 'egreso'`, `amount_cents`, `payment_method`, `category` y `note`. Misma regla de no enviar fecha ni autor, y de no limpiar el monto si falla.
- [ ] El egreso aparece en la lista de hoy. Deshacer anula igual que en la venta.
- [ ] Vender sigue sin pedir categoría.

Verificación, antes de la fase 5:

- [ ] Un egreso de $2.000 en efectivo, categoría Gastos del local, se guarda con `200000` centavos y `operativo`.
- [ ] Un egreso de mercadería por Mercado Pago guarda `mercaderia` y `mercado_pago`.
- [ ] Intentar el insert sin categoría no crea fila. La base también lo rechaza si se fuerza.
- [ ] La nota vacía queda `null`. Una nota de más de 280 caracteres no se envía y se explica en la pantalla.
- [ ] `npm test` y `npm run build` pasan.

## Fase 5 — Caja, períodos y CSV

Objetivo: el arqueo del día y los totales por período, calculados en la base.

> Estado vigente de cierre: Historial y Cierres son funciones del dueño. Cerrar
> congela el local y día en UI y base; no se aceptan movimientos posteriores.
> La implementación consolidó estas funciones en `cash-day`, `history`,
> `closes`, `daily-close`, `reports` y `csv`.

Archivos a crear:

- `src/domain/daily-close.ts`, `src/domain/daily-close.test.ts`
- `src/domain/cash-day-summary.ts`, `src/domain/cash-day-summary.test.ts`
- `src/lib/reports.ts`
- `src/lib/csv.ts`

Pantallas: `src/pages/cash-day.tsx`, `src/pages/history.tsx`, `src/pages/closes.tsx`.

- [x] `daily-close.ts` y `cash-day-summary.ts` son puros y trabajan en centavos. El día de ejemplo da esperado `9800000`, diferencia `-50000` y resultado `10800000`.
- [x] `reports.ts` llama `period_summary` y `daily_totals` con `shopId`; la fecha ancla de sesión viene de `today_art()`.
- [x] Filtros vigentes: Día, Semana, Mes y Año, con fecha ancla limitada por `today_art()`.
- [x] Cierres muestra fondo editable, ventas y egresos en efectivo, esperado, contado y diferencia.
- [x] Cerrar caja hace upsert por `(shop_id, business_date)` con la foto completa. El contado es obligatorio y no puede ser negativo.
- [x] Una fila cerrada bloquea nuevas cargas, ediciones y anulaciones del mismo local y día.
- [x] Los períodos muestran ventas, egresos, netos y resultado; Semana agrega tarjetas diarias y Mes un calendario interactivo.
- [x] CSV del período: filas diarias en centavos y, al final, el desglose de `period_summary`.
- [x] Listado del período con anulados visibles y fuera de las sumas; los totales no se calculan recorriendo la lista.

Verificación, antes de la fase 6:

- [x] Cargado el día de ejemplo, Cierres muestra esperado `$98.000`. Con contado `$97.500`, la diferencia es `−$500` y el resultado de caja es `$108.000`.
- [x] Las ventas de Mercado Pago y de tarjeta no mueven el esperado. El egreso de $30.000 en Mercado Pago tampoco.
- [x] La suma de `daily_totals` de la semana coincide con el total del período. Un movimiento de las 22:00 entra en ese día y no en el siguiente.
- [x] Cerrar y después intentar insertar, editar o anular en ese local y día es rechazado por la base.
- [x] El CSV incluye BOM UTF-8, separador compatible con planillas y valores exactos en centavos.
- [x] `npm test`, `npm run lint` y `npm run build` pasan.

### Cierre de Fase 5

- [x] Resumen, arqueo y cambio están aislados en funciones puras y cubiertos con el día de ejemplo.
- [x] Historial ofrece día, semana, mes y año, resumen semanal y calendario mensual interactivo.
- [x] El CSV usa los agregados del servidor y conserva los valores exactos en centavos.
- [x] `shop_id`, RLS y `today_art()` siguen siendo la frontera de tenant y fecha de negocio.
- [x] El bloqueo concurrente se serializa por `(shop_id, business_date)` sin bloquear otros locales.
- [x] Caja, Historial y Cierres cubren carga, error con reintento, vacío, éxito y estado cerrado.
- [x] Los catálogos, límites, roles, navegación, locale y zonas horarias configurables viven en `shopConfig`.

## Fase 6 — Correcciones, entrega y aceptación

Objetivo: poder corregir un error del mostrador, publicar la PWA y pasar la prueba del local.

Archivos a crear:

- `src/components/entry-editor.tsx`
- `src/components/offline-notice.tsx`
- íconos de la PWA en `public/`
- instructivo corto `USO.md` (una página: entrar, vender, egreso, cerrar, instalar el ícono)

Archivos a modificar: `vite.config.ts` (plugin PWA), `src/components/movement-list.tsx`, `src/shell/app-shell.tsx`, `index.html` si el plugin lo pide.

- [ ] Desde la lista, Anular pide una razón corta y completa `voided_at`, `voided_by` y `void_reason`. No existe acción de borrar.
- [ ] Editar abre monto, medio, categoría (solo egreso), nota y fecha. Cambiar la fecha manda `occurred_at` a esa fecha a las 12:00 hora de Argentina, para que el trigger mueva `business_date`. No se edita una fila anulada.
- [ ] Sin red, o con un guardado fallido: el aviso queda visible y el monto tipeado no se pierde. `navigator.onLine` no alcanza como única señal; vale el error real del request.
- [ ] Estados vacíos: Hoy sin movimientos (“Todavía no hay movimientos. La primera venta se carga en Vender.”) y Caja de un día en cero, que igual se puede cerrar.
- [ ] PWA con `vite-plugin-pwa`: `display: standalone`, nombre “El Pibe”, ícono enmascarable, caché del cascarón. Las llamadas a Supabase no se sirven desde caché como si hubieran guardado.
- [ ] El build de producción es un sitio estático. El hosting reescribe todas las rutas a `index.html`. Probar `/caja` recargando el navegador en la URL publicada.
- [ ] Cuentas de Supabase y del hosting a nombre del local. En el cliente solo la anon key.

Verificación de aceptación. La fase 6 cierra cuando estas nueve pasan en un ancho de tablet:

- [ ] Una venta se guarda con el monto y un toque, y aparece en el día.
- [ ] Un egreso pide categoría y medio, y la nota puede quedar vacía.
- [ ] Hoy muestra fondo, efectivo esperado, contado y diferencia.
- [ ] Mercado Pago y tarjeta se ven en el desglose y no entran al esperado.
- [ ] Ayer, semana, mes, año y un rango suman con el mismo criterio que Hoy.
- [ ] Anular saca el monto de los totales y lo deja visible como anulado.
- [ ] Una venta con horario 22:00 hora de Argentina cae en ese día.
- [ ] El otro usuario, en el celular, ve los mismos totales al abrir Caja.
- [ ] Sin internet, el monto sigue en pantalla y no figura como guardado.

Además:

- [ ] `npm test` y `npm run build` pasan.
- [ ] Instalar el ícono en Chrome de una tablet (o en el emulador de dispositivo) abre sin la barra del navegador y la sesión sigue adentro.

## Qué no hace ningún agente de estas fases

- No integra Mercado Pago, no genera QR y no imprime tickets.
- No agrega un cuarto medio de pago ni una tercera categoría.
- No arrastra el fondo del día anterior.
- No confirma la venta antes de que la base responda.
- No descarga el año de movimientos al navegador para sumarlo ahí.
- No edita `supabase/migrations/20261202000000_init.sql`.
