/**
 * Integración con Android: botón atrás, barra de estado, splash y regreso a primer plano.
 * En navegador no hace nada.
 */
import { App } from '@capacitor/app';
import { StatusBar, Style } from '@capacitor/status-bar';
import { SplashScreen } from '@capacitor/splash-screen';
import { isNative } from './platform.js';
import { isSheetOpen, closeSheet } from '../ui/sheet.js';
import { isHome, navigate } from '../core/router.js';
import { isDark, onThemeChange, cssVar } from '../core/theme.js';
import * as notifications from './notifications/index.js';

async function updateStatusBar(dark) {
  try {
    await StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light });
    await StatusBar.setBackgroundColor({ color: cssVar('--bg') || (dark ? '#0d0f17' : '#f5f6fb') });
  } catch { /* algunas versiones de Android ignoran el color (edge-to-edge) */ }
}

/**
 * - recovery: pantalla de recuperación, sin rutas ni notificaciones (no hay datos cargados).
 * - onResume: se llama al volver a la app, salvo en modo recuperación.
 */
export async function initNativeShell({ recovery = false, onResume } = {}) {
  if (!isNative()) return;

  App.addListener('backButton', () => {
    if (isSheetOpen()) closeSheet();
    else if (!recovery && !isHome()) {
      if (history.length > 1) history.back();
      else navigate('inicio');
    } else App.exitApp();
  });

  // Al volver a la app: registrar cobros vencidos y reprogramar avisos.
  if (!recovery) {
    App.addListener('resume', () => {
      notifications.refresh();
      onResume?.();
    });
  }

  onThemeChange(updateStatusBar);
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => updateStatusBar(isDark()));
  await updateStatusBar(isDark());

  try { await SplashScreen.hide(); } catch { /* sin splash */ }
}
