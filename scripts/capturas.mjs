// Genera las capturas del README en docs/capturas/ con los datos de ejemplo de tests/fixtures/seed.js.
// Playwright no es dependencia del proyecto; instálalo sin tocar package.json:
//   npm i --no-save playwright && npx playwright install chromium
//   node scripts/capturas.mjs
import { chromium } from 'playwright';
import { createServer } from 'vite';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';
import { createSeed } from '../tests/fixtures/seed.js';
import { SCHEMA_VERSION } from '../src/data/schema.js';
import { iso, today, addDays } from '../src/utils/date.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const out = path.join(root, 'docs', 'capturas');
const VISTAS = ['inicio', 'movimientos', 'presupuestos', 'reportes'];

/** Datos de ejemplo más algunos presupuestos (el seed no trae), con gastos del mes vinculados. */
function datosDeEjemplo() {
  const t = today();
  const data = createSeed(t);
  const ini = iso(new Date(t.getFullYear(), t.getMonth(), 1));
  const fin = iso(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  data.budgets = [
    { id: 'b-mercado', nombre: 'Mercado del mes', icono: '🛒', color: '#22c55e', monto: 900000, inicio: ini, fin },
    { id: 'b-salidas', nombre: 'Salidas y comida', icono: '🍽️', color: '#f97316', monto: 600000, inicio: ini, fin },
    { id: 'b-viaje', nombre: 'Viaje a la playa', icono: '🏖️', color: '#0ea5e9', monto: 2500000, inicio: iso(addDays(t, 20)), fin: iso(addDays(t, 27)) },
  ];
  for (const tx of data.transactions) {
    if (tx.tipo !== 'gasto' || tx.fecha < ini) continue;
    if (tx.categoriaId === 'c-super') tx.presupuestoId = 'b-mercado';
    if (tx.categoriaId === 'c-comida' || tx.categoriaId === 'c-ocio') tx.presupuestoId = 'b-salidas';
  }
  data.schemaVersion = SCHEMA_VERSION;
  return data;
}

const data = datosDeEjemplo();
const server = await createServer({ root, server: { port: 5199, strictPort: false }, logLevel: 'error' });
await server.listen();
const url = server.resolvedUrls.local[0].replace(/\/$/, '');
fs.mkdirSync(out, { recursive: true });

const browser = await chromium.launch();
try {
  for (const tema of ['claro', 'oscuro']) {
    const ctx = await browser.newContext({
      viewport: { width: 390, height: 844 }, deviceScaleFactor: 2,
      colorScheme: tema === 'oscuro' ? 'dark' : 'light', locale: 'es-CO',
    });
    const json = JSON.stringify({ ...data, settings: { ...data.settings, tema } });
    await ctx.addInitScript((j) => { localStorage.setItem('cuadre-datos', j); }, json);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.error('Error en la página:', e.message));
    for (const v of VISTAS) {
      await page.goto(`${url}/#/${v}`);
      await page.addStyleTag({ content: '#toast{display:none!important}' }); // el aviso de cobros tapa la vista
      await page.waitForTimeout(1500); // esperar la animación de las gráficas
      const file = path.join(out, `${v}-${tema}.png`);
      await page.screenshot({ path: file });
      console.log(path.relative(root, file));
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  await server.close();
}
