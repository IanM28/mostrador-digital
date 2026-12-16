# Cómo usar El Pibe

## Entrar

1. Abrí la dirección del mostrador.
2. Escribí el correo y la contraseña asignados.
3. Tocá **Entrar**. La sesión queda iniciada en ese dispositivo.

## Registrar una venta

1. En **Caja del día**, elegí **Venta**.
2. Ingresá el monto, el canal y el medio de pago.
3. Tocá **Registrar venta**. No cierres la pantalla hasta ver la confirmación.

Si falla internet, los datos quedan en el formulario: reconectate y volvé a
intentar.

## Registrar un egreso

1. En **Caja del día**, elegí **Egreso**.
2. Ingresá monto, medio de pago y categoría.
3. La nota es opcional; sirve para indicar el proveedor o la compra.
4. Tocá **Registrar egreso**.

## Corregir o anular

- **Editar** permite corregir monto, medio, categoría, nota y fecha mientras la
  caja esté abierta.
- **Anular** pide un motivo opcional. El movimiento queda visible, marcado como
  anulado y fuera de los totales.
- Una fila anulada no puede volver a editarse.

## Cerrar la caja

Solo el dueño puede hacerlo.

1. Entrá en **Cierres** y elegí la fecha.
2. Si el día sigue abierto y falta un movimiento, tocá **Agregar movimiento**.
   Completá los datos y una justificación obligatoria. Quedará marcado como
   **Cargado desde Cierre** y se sumará normalmente al resumen.
3. Revisá el fondo y el efectivo esperado.
4. Ingresá el efectivo contado. Si el día está en cero, dejá fondo y contado en
   `0`.
5. Tocá **Cerrar caja** y confirmá.

Después del cierre no se pueden cargar, editar ni anular movimientos de ese día.

## Instalar el ícono

### Android o Chrome

1. Abrí la web en Chrome.
2. Tocá el menú y elegí **Instalar aplicación** o **Agregar a pantalla principal**.
3. Confirmá. El ícono **El Pibe** abrirá la app sin la barra del navegador.

### iPhone o iPad

1. Abrí la web en Safari.
2. Tocá **Compartir**.
3. Elegí **Agregar a inicio** y confirmá.

El dispositivo necesita internet para guardar movimientos. El cascarón de la
app puede abrir sin red, pero nunca confirma una operación hasta que Supabase
responde.

## Publicación

El hosting estático debe reescribir rutas sin extensión, incluida `/caja`, hacia
`/index.html`. Los archivos del service worker y los recursos con extensión se
sirven directamente.
