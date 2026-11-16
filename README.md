# Gestor de Gastos (demo móvil)

Demo de una app móvil para gestionar finanzas personales, hecha con HTML, CSS y JavaScript puro, sin paso de compilación.

## Cómo ejecutarla

Sírvela con cualquier servidor estático. El servidor hace falta para el service worker y las notificaciones:

```bash
cd gestor-gastos
python -m http.server 8080      # o: npx serve
```

Abre `http://localhost:8080` en el navegador. Para verla como móvil, abre DevTools (F12) y activa el modo dispositivo (Ctrl+Shift+M).
En el celular puedes abrirla en la misma red local e instalarla con "Agregar a pantalla de inicio".

## Funcionalidades

- **Inicio**: saldo total, cuentas, ingresos y gastos del periodo, mini gráfico, próximos cobros, metas y últimos movimientos.
- **Periodos**: semana, mes o año, con navegación ‹ › (se aplica a Inicio, Movimientos y Reportes).
- **Movimientos**: gastos, ingresos y transferencias. Búsqueda; filtros por tipo, cuenta y categoría; agrupados por día.
  Toca un movimiento para editarlo. Deslízalo a la izquierda o mantenlo pulsado para eliminarlo.
- **Cuentas**: varias cuentas (banco, ahorros, tarjeta, efectivo, billetera digital). El saldo se calcula a partir de los movimientos.
- **Cobros programados**: suscripciones, arriendo, salario… con frecuencia semanal, quincenal, mensual, trimestral o anual. Pagar o registrar, pausar y registro automático al vencer.
- **Recordatorios**: la campana muestra los cobros dentro de su ventana de aviso. Con las notificaciones activadas en Ajustes, se envían notificaciones del sistema.
- **Calendario**: vista mensual con puntos de ingresos (verde), gastos (rojo) y programados (morado), y filtros *Todos / Ingresos / Gastos / Programados*.
- **Reportes**: ingresos vs gastos, dona por categoría, evolución del saldo y gastos por cuenta.
- **Metas de ahorro**: progreso y aporte mensual sugerido según la fecha límite. Los aportes y retiros pueden descontarse de una cuenta.
- **Ajustes**: tema claro/oscuro/auto, moneda, notificaciones, categorías, exportar JSON, restablecer la demo.

## Notas

- Los datos se guardan en `localStorage` del navegador. Al abrir la app por primera vez se cargan datos de ejemplo.
- No hay servidor push, así que las notificaciones solo salen mientras la app o la pestaña está abierta.
- Los gráficos usan Chart.js desde CDN (necesita internet).

## Estructura

```
index.html          shell, navegación inferior, contenedores
css/styles.css      estilos mobile-first + modo oscuro
js/utils.js         fechas, periodos, formato de moneda
js/store.js         estado, persistencia, cálculos, datos de ejemplo
js/notifications.js recordatorios y notificaciones
js/forms.js         formularios (bottom sheets)
js/app.js           router, sheets, toasts, componentes compartidos
js/views/*.js       una vista por pantalla
sw.js, manifest.json PWA instalable
```
