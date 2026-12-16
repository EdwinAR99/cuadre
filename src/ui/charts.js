/** Gráficos con Chart.js (empaquetado localmente: funciona sin conexión). */
import {
  Chart, BarController, BarElement, LineController, LineElement, PointElement, DoughnutController, ArcElement,
  CategoryScale, LinearScale, Filler, Tooltip, Legend,
} from 'chart.js';
import { cssVar } from '../core/theme.js';
import { money, short } from '../utils/format.js';

Chart.register(BarController, BarElement, LineController, LineElement, PointElement, DoughnutController, ArcElement,
  CategoryScale, LinearScale, Filler, Tooltip, Legend);

let charts = [];

export function createChart(canvas, config) {
  if (!canvas) return null;
  const c = new Chart(canvas, config);
  charts.push(c);
  return c;
}

export function destroyCharts() {
  charts.forEach((c) => c.destroy());
  charts = [];
}

export const chartCount = () => charts.length;

export function applyChartDefaults() {
  Chart.defaults.font.family = getComputedStyle(document.body).fontFamily;
  Chart.defaults.color = cssVar('--text-3');
  Chart.defaults.borderColor = cssVar('--border');
}

const yAxis = () => ({
  ticks: { callback: (v) => short(v), maxTicksLimit: 5 },
  grid: { color: cssVar('--border') },
  border: { display: false },
});
const xAxis = (maxTicksLimit) => ({ grid: { display: false }, ticks: { maxRotation: 0, autoSkip: true, maxTicksLimit } });

/** Barras de ingresos vs gastos a partir de bucketTotals(). */
export function barConfig(data, { legend = true } = {}) {
  return {
    type: 'bar',
    data: {
      labels: data.labels,
      datasets: [
        { label: 'Ingresos', data: data.ing, backgroundColor: cssVar('--inc'), borderRadius: 4, maxBarThickness: 16 },
        { label: 'Gastos', data: data.gas, backgroundColor: cssVar('--exp'), borderRadius: 4, maxBarThickness: 16 },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: legend, position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8 } },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}` } },
      },
      scales: { x: xAxis(10), y: { beginAtZero: true, ...yAxis() } },
    },
  };
}

export function doughnutConfig(labels, values, colors) {
  return {
    type: 'doughnut',
    data: { labels, datasets: [{ data: values, backgroundColor: colors, borderColor: cssVar('--surface'), borderWidth: 2 }] },
    options: {
      maintainAspectRatio: false,
      cutout: '68%',
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${c.label}: ${money(c.parsed)}` } } },
    },
  };
}

export function areaLineConfig(labels, values, label = 'Saldo') {
  const primary = cssVar('--primary');
  return {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label, data: values, borderColor: primary, borderWidth: 2.5, tension: 0.35, pointRadius: 0, pointHoverRadius: 4, fill: true,
        backgroundColor: ({ chart }) => {
          if (!chart.chartArea) return 'transparent';
          const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
          g.addColorStop(0, primary + '55');
          g.addColorStop(1, primary + '00');
          return g;
        },
      }],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => `${label}: ${money(c.parsed.y)}` } } },
      scales: { x: xAxis(8), y: yAxis() },
    },
  };
}

/**
 * Ritmo de un presupuesto: gastado acumulado (línea con relleno, en `color`) frente a la línea
 * ideal punteada que llega al monto el último día. `real` trae null en los días futuros.
 */
export function paceLineConfig(labels, real, ideal, color = cssVar('--primary')) {
  const hex = /^#[0-9a-f]{6}$/i.test(color) ? color : cssVar('--primary');
  return {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Gastado', data: real, borderColor: hex, borderWidth: 2.5, cubicInterpolationMode: 'monotone', pointRadius: 0, pointHoverRadius: 4,
          spanGaps: false, fill: true,
          backgroundColor: ({ chart }) => {
            if (!chart.chartArea) return 'transparent';
            const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
            g.addColorStop(0, hex + '44');
            g.addColorStop(1, hex + '00');
            return g;
          },
        },
        {
          label: 'Ideal', data: ideal, borderColor: cssVar('--text-3'), borderWidth: 1.5, borderDash: [5, 4],
          pointRadius: 0, pointHoverRadius: 3, fill: false, tension: 0,
        },
      ],
    },
    options: {
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: true, position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, boxHeight: 8 } },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${money(c.parsed.y)}` } },
      },
      scales: { x: xAxis(8), y: { beginAtZero: true, ...yAxis() } },
    },
  };
}
