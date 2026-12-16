/**
 * Genera en resources/ las imágenes que @capacitor/assets necesita para Android:
 *  - icon-only.png        ícono completo (1024)
 *  - icon-foreground.png  primer plano del ícono adaptativo (con margen de zona segura)
 *  - icon-background.png  fondo del ícono adaptativo
 *  - splash.png / splash-dark.png  pantalla de inicio (2732)
 * Uso: npm run icons
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const OUT = 'resources';
const BRAND = '#5b5bd6';
const BRAND_2 = '#8b6cf0';

const gradient = (size) => `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${BRAND}"/><stop offset="1" stop-color="${BRAND_2}"/>
    </linearGradient></defs>
    <rect width="${size}" height="${size}" fill="url(#g)"/>
  </svg>`;

/** Billetera blanca centrada; `scale` = fracción del lienzo que ocupa. */
const wallet = (size, scale, bg = '') => {
  const w = size * scale, h = w * 0.6875, x = (size - w) / 2, y = (size - h) / 2;
  const r = w * 0.11;
  return `
  <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    ${bg}
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="#ffffff" opacity=".96"/>
    <rect x="${x}" y="${y + h * 0.21}" width="${w}" height="${h * 0.18}" fill="${BRAND}" opacity=".25"/>
    <circle cx="${x + w * 0.81}" cy="${y + h * 0.71}" r="${w * 0.08}" fill="${BRAND}"/>
  </svg>`;
};

const png = (svg, file) => sharp(Buffer.from(svg)).png().toFile(`${OUT}/${file}`);

await mkdir(OUT, { recursive: true });
const gradientBg = gradient(1024).replace(/<\/?svg[^>]*>/g, '');
await Promise.all([
  png(wallet(1024, 0.62, gradientBg), 'icon-only.png'),
  png(wallet(1024, 0.42), 'icon-foreground.png'), // zona segura del ícono adaptativo ≈ 66 %
  png(gradient(1024), 'icon-background.png'),
  png(wallet(2732, 0.16, gradient(2732).replace(/<\/?svg[^>]*>/g, '')), 'splash.png'),
  png(wallet(2732, 0.16, `<rect width="2732" height="2732" fill="#0d0f17"/>`), 'splash-dark.png'),
]);
console.log('Imágenes generadas en resources/');
