import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { compareVersions, parseRelease, shouldAutoCheck, shouldOffer, versionOfApk } from '../src/data/updates.js';
import { readUpdatePrefs, writeUpdatePrefs } from '../src/data/storage.js';
import { store, restoreFrom, clearAll } from '../src/data/store.js';
import { buildBackup } from '../src/data/backup.js';
import { fetchLatest } from '../src/services/updates.js';
import { loadEmpty } from './helpers.js';

const KEY = 'cuadre-actualizaciones';
const HASH = 'a'.repeat(64);
const BASE = 'https://github.com/EdwinAR99/cuadre/releases';

/** Respuesta de GitHub para una versión; `apk` y `extra` reemplazan campos. */
const release = (v = '1.8.0', apk = {}, extra = {}) => ({
  tag_name: `v${v}`,
  assets: [
    { name: 'otro.txt', size: 1, digest: `sha256:${HASH}`, browser_download_url: `${BASE}/download/v${v}/otro.txt` },
    { name: `cuadre-v${v}.apk`, size: 5174356, digest: `sha256:${HASH}`, browser_download_url: `${BASE}/download/v${v}/cuadre-v${v}.apk`, ...apk },
  ],
  ...extra,
});

describe('compareVersions', () => {
  it('compara por números, no como texto', () => {
    expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0);
    expect(compareVersions('2.0.0', '1.99.99')).toBeGreaterThan(0);
    expect(compareVersions('1.8.0', '1.8.1')).toBeLessThan(0);
    expect(compareVersions('1.8.0', '1.8.0')).toBe(0);
  });
  it('rechaza versiones que no son X.Y.Z', () => {
    expect(() => compareVersions('1.8', '1.8.0')).toThrow();
  });
});

describe('parseRelease', () => {
  it('extrae versión, archivo, tamaño, huella y novedades', () => {
    expect(parseRelease(release())).toEqual({
      version: '1.8.0', apkUrl: `${BASE}/download/v1.8.0/cuadre-v1.8.0.apk`, size: 5174356, sha256: HASH, notesUrl: `${BASE}/tag/v1.8.0`,
    });
  });
  it.each([
    ['respuesta vacía', null],
    ['etiqueta inválida', release('1.8.0', {}, { tag_name: '1.8.0-beta' })],
    ['sin archivos', release('1.8.0', {}, { assets: [] })],
    ['APK con otro nombre', release('1.8.0', { name: 'app-debug.apk' })],
    ['sin huella', release('1.8.0', { digest: null })],
    ['huella inválida', release('1.8.0', { digest: 'sha256:abc' })],
    ['sin tamaño', release('1.8.0', { size: 0 })],
    ['URL de otro origen', release('1.8.0', { browser_download_url: 'https://example.com/cuadre-v1.8.0.apk' })],
    ['URL de otra versión', release('1.8.0', { browser_download_url: `${BASE}/download/v1.7.0/cuadre-v1.8.0.apk` })],
  ])('devuelve null: %s', (_, json) => {
    expect(parseRelease(json)).toBeNull();
  });
});

describe('versionOfApk', () => {
  it('solo reconoce los APK de la app', () => {
    expect(versionOfApk('cuadre-v1.10.2.apk')).toBe('1.10.2');
    expect(versionOfApk('otra-cosa.apk')).toBeNull();
  });
});

describe('búsqueda automática', () => {
  const hoy = new Date(2026, 11, 28, 23, 30);
  it('busca una vez al día, solo si está encendida', () => {
    expect(shouldAutoCheck({ auto: true }, hoy)).toBe(true);
    expect(shouldAutoCheck({ auto: true, ultimaBusqueda: '2026-12-27' }, hoy)).toBe(true);
    expect(shouldAutoCheck({ auto: true, ultimaBusqueda: '2026-12-28' }, hoy)).toBe(false);
    expect(shouldAutoCheck({ auto: false }, hoy)).toBe(false);
  });
  it('ofrece solo versiones mayores y no pospuestas', () => {
    expect(shouldOffer('1.8.0', '1.7.0', { auto: true })).toBe(true);
    expect(shouldOffer('1.7.0', '1.7.0', { auto: true })).toBe(false);
    expect(shouldOffer('1.6.0', '1.7.0', { auto: true })).toBe(false);
    expect(shouldOffer('1.8.0', '1.7.0', { auto: true, pospuesta: '1.8.0' })).toBe(false);
    expect(shouldOffer('1.8.1', '1.7.0', { auto: true, pospuesta: '1.8.0' })).toBe(true);
  });
});

describe('preferencias', () => {
  let data;
  beforeEach(() => {
    data = new Map();
    globalThis.localStorage = {
      getItem: (k) => data.get(k) ?? null,
      setItem: (k, v) => data.set(k, String(v)),
      removeItem: (k) => data.delete(k),
    };
    loadEmpty();
  });
  afterEach(() => { delete globalThis.localStorage; });

  it.each([['ausente', null], ['dañada', '{mal'], ['de otro tipo', '[1]']])('clave %s: búsqueda encendida', (_, raw) => {
    if (raw) data.set(KEY, raw);
    expect(readUpdatePrefs()).toEqual({ auto: true });
  });
  it('guarda cambios parciales sin perder el resto', () => {
    writeUpdatePrefs({ auto: false });
    writeUpdatePrefs({ pospuesta: '1.8.0' });
    expect(readUpdatePrefs()).toEqual({ auto: false, pospuesta: '1.8.0' });
  });
  it('no van en el respaldo, y restaurar o empezar de cero no las cambia', () => {
    writeUpdatePrefs({ auto: false, pospuesta: '9.8.7' });
    const respaldo = buildBackup(store.state);
    expect(JSON.stringify(respaldo)).not.toContain('9.8.7');
    expect(restoreFrom(respaldo.datos)).toEqual({ ok: true });
    clearAll();
    expect(readUpdatePrefs()).toEqual({ auto: false, pospuesta: '9.8.7' });
  });
});

describe('fetchLatest', () => {
  afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

  it('consulta el último release sin enviar nada más', async () => {
    const f = vi.fn(async () => ({ ok: true, json: async () => release() }));
    vi.stubGlobal('fetch', f);
    expect((await fetchLatest()).version).toBe('1.8.0');
    const [url, opts] = f.mock.calls[0];
    expect(url).toBe('https://api.github.com/repos/EdwinAR99/cuadre/releases/latest');
    expect(Object.keys(opts).sort()).toEqual(['cache', 'signal']);
  });
  it.each([
    ['sin red', async () => { throw new TypeError('Failed to fetch'); }],
    ['error HTTP', async () => ({ ok: false, status: 403 })],
    ['release inválido', async () => ({ ok: true, json: async () => release('1.8.0', { digest: null }) })],
  ])('falla: %s', async (_, impl) => {
    vi.stubGlobal('fetch', vi.fn(impl));
    await expect(fetchLatest()).rejects.toThrow();
  });
  it('se rinde a los 10 segundos', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_, { signal }) => new Promise((__, rej) => { signal.addEventListener('abort', () => rej(new Error('abort'))); })));
    const r = expect(fetchLatest()).rejects.toThrow('abort');
    await vi.advanceTimersByTimeAsync(10000);
    await r;
  });
});
