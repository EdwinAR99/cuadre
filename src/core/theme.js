/** Tema claro / oscuro / sistema y lectura de variables CSS. */
import { store } from '../data/store.js';

const listeners = new Set();

export function applyTheme() {
  const t = store.state.settings.tema;
  const root = document.documentElement;
  if (t === 'claro') root.dataset.theme = 'light';
  else if (t === 'oscuro') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  listeners.forEach((fn) => fn(isDark()));
}

export function isDark() {
  const t = store.state?.settings?.tema;
  if (t === 'oscuro') return true;
  if (t === 'claro') return false;
  return matchMedia('(prefers-color-scheme: dark)').matches;
}

/** Notifica cambios de tema (lo usa la barra de estado nativa). */
export function onThemeChange(fn) { listeners.add(fn); }

export const cssVar = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
