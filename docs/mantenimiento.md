# Mantenimiento de Cuadre

Guía para quien mantiene el repositorio: versiones, releases y lo que no debe cambiar para que las actualizaciones conserven los datos.

## 🔢 Subir de versión

La versión se define en un solo lugar: `"version"` de `package.json`. De ahí la toman Android (`versionName`, y `versionCode` = mayor × 10000 + menor × 100 + parche, por ejemplo 1.3.0 → 10300) y la pantalla "Acerca de".

```bash
npm version minor --no-git-tag-version   # 1.3.0 → 1.4.0 (funciones nuevas)
npm version patch --no-git-tag-version   # 1.3.0 → 1.3.1 (correcciones)
npm run android:install                  # compila el APK con la versión nueva y lo instala
```

Sin `--no-git-tag-version`, `npm version` además crea un commit y una etiqueta de git. La menor y el parche deben ser como máximo 99.

## 🚢 Publicar un release en GitHub

Al subir una etiqueta `vX.Y.Z`, el workflow [`.github/workflows/release.yml`](../.github/workflows/release.yml) corre las pruebas, compila el APK y publica un release con el archivo `cuadre-vX.Y.Z.apk` y notas generadas a partir de los PR.

```bash
# con la versión nueva ya en package.json y fusionada en master
git switch master && git pull
git tag v1.7.0
git push origin v1.7.0
```

- La etiqueta debe coincidir con `"version"` de `package.json`; si no, el workflow falla sin publicar nada.
- El APK se firma con el `debug.keystore` del mantenedor, guardado en el secret `DEBUG_KEYSTORE_BASE64` del repositorio, así que se instala **encima** de la app sin perder datos. El workflow comprueba la huella del certificado (`CERT_SHA256`) y no publica si no coincide. Si cambias de llave, actualiza el secret y la huella:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")) | gh secret set DEBUG_KEYSTORE_BASE64`

## 📡 Para que las apps instaladas encuentren la versión nueva

La app consulta `releases/latest` de este repositorio y solo ofrece un release que cumpla lo que exige `parseRelease` en [`src/data/updates.js`](../src/data/updates.js). Si algo de esto cambia, las apps ya instaladas dejan de actualizarse y toca instalar a mano:

- El repositorio debe seguir siendo **público** y llamarse `EdwinAR99/cuadre`.
- La etiqueta debe ser `vX.Y.Z` y el archivo, `cuadre-vX.Y.Z.apk`.
- El archivo debe tener su huella SHA-256 (`digest`). GitHub la calcula al subirlo.
- El release debe ser el último publicado; los borradores y las versiones preliminares no se ofrecen.

**Si un release sale defectuoso**, publica cuanto antes un parche con una versión **mayor**. Android no permite volver a una anterior, así que borrar el release solo evita que lo instale más gente.

**Cuida la llave de firma y tu cuenta de GitHub:** la huella viene del mismo GitHub que el archivo, así que lo que impide instalar un APK ajeno es la firma.

## 🛡️ Para que las actualizaciones no borren los datos

Una versión nueva conserva los datos solo si se instala encima de la anterior, sin desinstalar. Para eso deben mantenerse estas tres cosas:

- 🔑 **La firma:** el APK se firma con `%USERPROFILE%\.android\debug.keystore`. Guarda una copia de ese archivo; si se pierde (formatear, cambiar de computador), Android rechaza la actualización y toca desinstalar.
- 🆔 **El `appId`** de `capacitor.config.json` (`co.cuadre.app`): si cambia, Android la instala como otra app, con datos vacíos.
- 🗝️ **La clave de almacenamiento** en `src/data/storage.js` (`cuadre-datos`).

El nombre visible de la app sí se puede cambiar sin riesgo.

## 📸 Capturas del README

Las imágenes de [`docs/capturas/`](capturas/) se generan con [`scripts/capturas.mjs`](../scripts/capturas.mjs): usa los datos de ejemplo de `tests/fixtures/seed.js` (más algunos presupuestos), levanta Vite y fotografía Inicio, Movimientos, Presupuestos y Reportes en la versión web a 390 × 844, en tema claro y oscuro. Vuelve a generarlas cuando la interfaz cambie.

Playwright no es dependencia del proyecto, así que se instala sin tocar `package.json`:

```bash
npm i --no-save playwright && npx playwright install chromium
node scripts/capturas.mjs
```
