<div align="center">

<img src="public/icon.svg" alt="Logo de Cuadre" width="120" height="120" />

# Cuadre

### Tus cuentas claras, en el bolsillo 💸

App móvil para llevar **gastos, ingresos, varias cuentas, cobros programados con recordatorios, metas de ahorro y presupuestos**, sin servidores ni registros: todo vive en tu teléfono.

![Versión](https://img.shields.io/badge/versión-1.6.0-5b5bd6?style=for-the-badge)
![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![Privado](https://img.shields.io/badge/datos-100%25_locales-8b6cf0?style=for-the-badge&logo=letsencrypt&logoColor=white)

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?style=flat-square&logo=capacitor&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-pruebas-6E9F18?style=flat-square&logo=vitest&logoColor=white)

[Funciones](#-funciones) · [Empezar](#-empezar-en-30-segundos) · [Instalar en Android](#-instalar-en-tu-teléfono-android) · [Respaldos](#-respaldo-de-tus-datos) · [Arquitectura](#️-arquitectura)

</div>

---

## ✨ Funciones

<table>
<tr>
<td width="50%" valign="top">

### 📊 Inicio y reportes
Saldo total, resumen del periodo y gráficas por categoría y en el tiempo con **Chart.js**.

### 💳 Varias cuentas
Efectivo, banco, tarjetas… cada una con su saldo, moneda (COP, MXN, USD, EUR) y color.

### 🧾 Movimientos
Gastos, ingresos y transferencias con categorías, filtros y búsqueda. Los montos aceptan expresiones como `12000+3500`.

### 📅 Calendario
Ve día a día lo que entró, lo que salió y lo que viene.

</td>
<td width="50%" valign="top">

### 🔔 Cobros programados
Arriendo, servicios, suscripciones… con **recordatorios nativos** a las 9:00 a. m., aunque la app esté cerrada.

### 🎯 Metas de ahorro
Define un objetivo, registra aportes y mira tu progreso.

### 🧮 Presupuestos
Por rango de fechas, con lo gastado, lo que queda y el **ritmo de gasto**.

### 🛟 Respaldos a prueba de errores
Exporta, restaura, deshaz la restauración y recupera datos dañados sin perder nada.

</td>
</tr>
</table>

> 🌗 Tema claro, oscuro o el del sistema · 📴 Funciona sin internet · 🔒 Sin cuentas ni nube

---

## 🚀 Empezar en 30 segundos

```bash
npm install     # instala las dependencias
npm run dev     # abre http://localhost:5173 con recarga en vivo
npm test        # corre las pruebas unitarias
```

<details>
<summary><b>📜 Todos los comandos</b></summary>

<br>

| Comando | Qué hace |
|---|---|
| `npm install` | Instala las dependencias |
| `npm run dev` | Servidor de desarrollo con recarga en vivo (http://localhost:5173) |
| `npm test` | Pruebas unitarias (Vitest) de fechas, finanzas, programados, presupuestos, respaldos y migraciones |
| `npm run build` | Compila la versión web en `dist/` |
| `npm run preview` | Sirve la versión compilada |
| `npm run icons` | Regenera los íconos y el splash de Android desde `scripts/make-icons.mjs` |
| `npm run android:sync` | Compila y copia la web al proyecto Android |
| `npm run android:open` | Abre el proyecto en Android Studio |
| `npm run android:apk` | Compila y genera el APK de depuración |
| `npm run android:install` | Compila el APK y lo instala en el teléfono conectado por USB |

</details>

---

## 📱 Instalar en tu teléfono Android

```mermaid
flowchart LR
    A["🖥️ Preparar el<br/>computador"] --> B["📱 Preparar el<br/>teléfono"]
    B --> C["⚙️ Generar e<br/>instalar el APK"]
    C --> D["🎉 Primer uso"]
```

<details>
<summary><b>1️⃣ Preparar el computador</b> (solo la primera vez)</summary>

<br>

1. Instala **Android Studio**: https://developer.android.com/studio
   Ábrelo una vez y completa el asistente, que descarga el Android SDK.
2. Define las variables de entorno (Windows → "Editar las variables de entorno del sistema"):
   - `ANDROID_HOME` = `%LOCALAPPDATA%\Android\Sdk`
   - Agrega al `Path`: `%LOCALAPPDATA%\Android\Sdk\platform-tools`
   - Java: Android Studio trae su propio JDK. Si Gradle no lo encuentra, define `JAVA_HOME` = `C:\Program Files\Android\Android Studio\jbr`.
3. Cierra y vuelve a abrir la terminal. Comprueba que todo funciona con `adb version`.

</details>

<details>
<summary><b>2️⃣ Preparar el teléfono</b></summary>

<br>

**Opción A, por USB (recomendada):**
1. Ajustes → Acerca del teléfono → toca 7 veces "Número de compilación" para activar las Opciones de desarrollador.
2. Ajustes → Sistema → Opciones de desarrollador → activa **Depuración por USB**.
3. Conecta el teléfono y acepta el aviso "¿Permitir depuración USB?".
4. Comprueba que `adb devices` lista el dispositivo.

**Opción B, sin cable:** copia el APK al teléfono (por ejemplo por Drive o WhatsApp), ábrelo y permite "Instalar apps de origen desconocido".

</details>

<details open>
<summary><b>3️⃣ Generar e instalar el APK</b></summary>

<br>

```bash
npm run android:install   # compila el APK y lo instala en el teléfono conectado (opción A)
npm run android:apk       # solo genera android/app/build/outputs/apk/debug/app-debug.apk (opción B)
```

La primera compilación tarda unos minutos porque Gradle descarga sus dependencias.
También puedes usar `npm run android:open` y pulsar ▶ Run en Android Studio.

> [!TIP]
> Cada vez que cambies código, vuelve a ejecutar `npm run android:install`: compila y luego instala. Los datos guardados se conservan.

</details>

<details>
<summary><b>4️⃣ Primer uso en el teléfono</b></summary>

<br>

Una instalación nueva arranca **vacía**: una cuenta "Efectivo" con saldo 0, sin movimientos, programados ni metas, con las categorías por defecto. Si ya tienes un respaldo, restáuralo desde **Más → Ajustes → Datos**.

Ve a **Más → Ajustes → Notificaciones**, activa "Recordatorios de cobros" y acepta el permiso.
Los avisos se programan en el sistema a las **9:00 a. m.**, los días de aviso antes del vencimiento y el mismo día del vencimiento. Llegan aunque la app esté cerrada y se restauran si reinicias el teléfono.

</details>

<details>
<summary><b>🔢 Subir de versión</b></summary>

<br>

La versión se define en un solo lugar: `"version"` de `package.json`. De ahí la toman Android (`versionName`, y `versionCode` = mayor × 10000 + menor × 100 + parche, por ejemplo 1.3.0 → 10300) y la pantalla "Acerca de".

```bash
npm version minor --no-git-tag-version   # 1.3.0 → 1.4.0 (funciones nuevas)
npm version patch --no-git-tag-version   # 1.3.0 → 1.3.1 (correcciones)
npm run android:install                  # compila el APK con la versión nueva y lo instala
```

Sin `--no-git-tag-version`, `npm version` además crea un commit y una etiqueta de git. La menor y el parche deben ser como máximo 99.

</details>

<details>
<summary><b>🚢 Publicar un release en GitHub</b></summary>

<br>

Al subir una etiqueta `vX.Y.Z`, el workflow [`.github/workflows/release.yml`](.github/workflows/release.yml) corre las pruebas, compila el APK y publica un release con el archivo `cuadre-vX.Y.Z.apk` y notas generadas a partir de los PR.

```bash
# con la versión nueva ya en package.json y fusionada en master
git switch master && git pull
git tag v1.7.0
git push origin v1.7.0
```

- La etiqueta debe coincidir con `"version"` de `package.json`; si no, el workflow falla sin publicar nada.
- El APK se firma con tu `debug.keystore`, guardado en el secret `DEBUG_KEYSTORE_BASE64` del repositorio, así que se instala **encima** de la app sin perder datos. Si cambias de llave, actualiza el secret:
  `[Convert]::ToBase64String([IO.File]::ReadAllBytes("$env:USERPROFILE\.android\debug.keystore")) | gh secret set DEBUG_KEYSTORE_BASE64`

</details>

---

## 💾 Respaldo de tus datos

> [!IMPORTANT]
> Los datos viven **solo en el teléfono**. Haz un respaldo de vez en cuando y siempre antes de instalar una versión nueva. Guárdalo **fuera del teléfono**: si lo pierdes o lo cambias, es la única copia.

| | Acción | Cómo |
|:-:|---|---|
| 📤 | **Exportar** | Más → Ajustes → Datos → **Exportar respaldo**. En Android se abre el menú Compartir: guarda el archivo `cuadre-AAAA-MM-DD.json` en Drive o envíatelo por WhatsApp o correo. En el navegador se descarga. |
| 📥 | **Restaurar** | Más → Ajustes → Datos → **Restaurar respaldo** → elige el archivo. Verás la fecha del respaldo y cuántas cuentas, movimientos, programados y metas trae. Al confirmar, **reemplaza** todos tus datos actuales; no los mezcla. También acepta los archivos exportados con el nombre anterior de la app (`gestor-gastos-….json`). |
| ↩️ | **Deshacer** | Antes de restaurar, la app guarda una copia de lo que tenías. Si te equivocaste de archivo, usa **Deshacer restauración** en la misma sección. Solo se guarda la copia de la última restauración. |

Al restaurar, los respaldos de versiones anteriores se convierten al formato actual. Un respaldo hecho con una versión **más nueva** de la app se rechaza: actualiza la app primero.

<details>
<summary><b>🛡️ Para que las actualizaciones no borren los datos</b></summary>

<br>

Una versión nueva conserva los datos solo si se instala encima de la anterior, con `npm run android:install`, sin desinstalar. Para eso deben mantenerse estas tres cosas:

- 🔑 **La firma:** el APK de depuración se firma con `%USERPROFILE%\.android\debug.keystore`. Guarda una copia de ese archivo; si se pierde (formatear, cambiar de computador), Android rechaza la actualización y toca desinstalar.
- 🆔 **El `appId`** de `capacitor.config.json` (`co.cuadre.app`): si cambia, Android la instala como otra app, con datos vacíos.
- 🗝️ **La clave de almacenamiento** en `src/data/storage.js` (`cuadre-datos`).

El nombre visible de la app sí se puede cambiar sin riesgo.

</details>

<details>
<summary><b>🔄 Pasar los datos desde la app anterior ("Gestor de Gastos")</b></summary>

<br>

Hasta la versión 1.2 la app se llamaba "Gestor de Gastos" y tenía otro `appId`. Cuadre se instala como una app aparte que arranca vacía; Android no comparte los datos entre las dos, así que se pasan con un respaldo:

1. En la app anterior (1.1 o superior): Más → Ajustes → Datos → **Exportar respaldo** y guárdalo en Drive.
2. Instala Cuadre con `npm run android:install`. Aparece junto a la app anterior.
3. En Cuadre: Más → Ajustes → Datos → **Restaurar respaldo** y revisa cuentas, movimientos, programados y metas.
4. En Cuadre: activa los recordatorios y acepta el permiso. En la app anterior: desactívalos, para no recibir avisos duplicados.
5. Después de unos días usando Cuadre sin problemas, desinstala la app anterior. Hasta entonces sigue ahí con sus datos.

En el navegador no hace falta nada: si no hay datos con la clave actual, Cuadre lee los de la clave anterior (`gestor-gastos-demo-v1`) y los guarda con la nueva, sin borrar la anterior.

</details>

<details>
<summary><b>🚑 Si la app no puede abrir tus datos</b></summary>

<br>

Si al iniciar los datos guardados están dañados, son de una versión más nueva de la app (por ejemplo, tras instalar un APK anterior) o no se pueden convertir al formato actual, la app muestra la pantalla **Recuperar datos** en lugar de abrirse. En esa pantalla no se modifica nada hasta que elijas una opción:

- **Restaurar respaldo:** reemplaza los datos ilegibles por los de un archivo de respaldo.
- **Exportar datos originales:** guarda el texto tal como estaba (`cuadre-datos-originales-AAAA-MM-DD.json`, o `.txt` si no es JSON), por el mismo medio que los respaldos.
- **Empezar de cero:** abre la app vacía, después de confirmar.
- **Reintentar:** solo aparece si no se pudo acceder al almacenamiento; vuelve a cargar la app.

Al restaurar o empezar de cero, el texto original se guarda antes aparte en el dispositivo (clave `:ilegible`, ver [Arquitectura](#️-arquitectura)).

</details>

---

## 🏗️ Arquitectura

Hecha con **JavaScript puro (ES modules) + Vite**, empaquetada como **APK de Android con Capacitor**. Sin frameworks de UI.

```mermaid
flowchart TB
    F["🧩 features/<br/>vistas y formularios"] --> U["🎨 ui/<br/>componentes"]
    F --> C["🧭 core/<br/>router · estado UI · tema"]
    F --> D
    U --> D["📦 data/<br/>modelo y lógica · sin DOM · con pruebas"]
    C --> D
    F --> S["🔌 services/<br/>plataforma · notificaciones · archivos"]
    S --> W["🌐 Web"]
    S --> N["🤖 Android (Capacitor)"]
```

**Reglas de dependencias.** `data/` no conoce el DOM. `ui/` y `features/` usan `data/` y `core/`. `services/` aísla todo lo específico de la plataforma.
Las vistas exportan `{ title, nav, back?, fab?, render(el) }` y se registran en `main.js`.
Los botones con `data-action="..."` se resuelven en `ui/actions.js`.

<details>
<summary><b>📁 Estructura de carpetas</b></summary>

<br>

```
index.html                  estructura base de la app (topbar, vista, tabbar, sheet, toast)
src/
  main.js                   arranque: registra vistas, carga datos, inicia servicios o la recuperación
  core/                     infraestructura de la app
    router.js               rutas por hash (#/vista), render, botón +
    ui-state.js             estado efímero de la UI (periodo, filtros, calendario)
    theme.js                tema claro/oscuro/sistema
  data/                     modelo y lógica de negocio (sin DOM, con pruebas)
    store.js                estado, carga segura, persistencia, CRUD
    storage.js              adaptador de almacenamiento (localStorage) y claves auxiliares
    schema.js               versión de esquema, validación de estructura y migraciones
    backup.js               formato del archivo de respaldo: armar, validar, resumir
    finance.js              saldos, totales, agrupación por periodo
    scheduled.js            programados: avanzar, pagar, proyectar, alertas
    goals.js                metas: aportes y progreso
    budgets.js              presupuestos: estado, gastado, ritmo de gasto, duplicar, desvincular
    constants.js            catálogos (categorías, monedas, colores)
  services/                 integración con la plataforma
    platform.js             ¿web o nativo?
    native-shell.js         botón atrás, barra de estado, splash, resume
    notifications/          API común; web.js (navegador) / native.js (Android)
    backup-file.js          entrega del respaldo: Compartir (Android) o descarga (web)
  ui/                       componentes reutilizables
    sheet.js  rows.js  charts.js  period-bar.js  form-controls.js  bell.js  actions.js
    restore-picker.js       elegir un respaldo y confirmar (Ajustes y recuperación)
  features/<funcionalidad>/ vista (view.js) y formularios de cada sección
    dashboard  transactions  calendar  reports  goals  budgets  accounts  scheduled  settings  recovery
  styles/                   tokens · base · layout · components · features
public/                     icono, manifest y service worker (PWA)
scripts/make-icons.mjs      genera las imágenes de resources/
android/                    proyecto nativo generado por Capacitor
tests/                      pruebas unitarias; fixtures/seed.js son los datos de ejemplo de las pruebas
```

</details>

<details>
<summary><b>🗄️ Datos guardados y migraciones</b></summary>

<br>

**Datos guardados.** Todo vive en `localStorage`, bajo la clave `cuadre-datos` y tres claves auxiliares derivadas de ella. De cada auxiliar solo se guarda la copia más reciente:

| Clave | Contenido |
|---|---|
| `cuadre-datos` | los datos de la app, con `schemaVersion` |
| `…:antes-de-restaurar` | datos previos a la última restauración (para **Deshacer restauración**) |
| `…:antes-de-migrar` | texto guardado antes de la última migración de esquema |
| `…:ilegible` | texto ilegible reemplazado desde la pantalla de recuperación |

Si `cuadre-datos` no existe, `readRaw()` lee la clave anterior al renombrado, `gestor-gastos-demo-v1` (`LEGACY_KEY`), y `load()` guarda esos datos en la clave actual. La clave anterior nunca se escribe ni se borra.

**Carga y migraciones.** `load()` en `store.js` lee el texto guardado y lo valida y migra con `schema.js`. Si no puede (JSON dañado, estructura inválida, esquema más nuevo, migración fallida o almacenamiento inaccesible), no escribe nada y `main.js` muestra la pantalla de recuperación sin iniciar el router ni las notificaciones. Para cambiar el formato de los datos, agrega un paso al final de `MIGRATIONS` en `schema.js` (el paso `n` lleva de la versión `n` a la `n + 1`) y su prueba en `tests/schema.test.js`. Las categorías por defecto de `CATEGORIAS` solo se copian en una instalación nueva: para que una categoría nueva llegue a quien ya tiene datos hace falta un paso de migración (como el `1 → 2`, que agrega las que falten sin restaurar las que el usuario borró). Antes de guardar datos migrados se escribe la copia `:antes-de-migrar`; si esa copia falla, los datos migrados solo se usan en memoria.

</details>

---

## 📝 Notas

> [!WARNING]
> No cambies `appId` en `capacitor.config.json`: la app ya instalada perdería el acceso a sus datos (ver [arriba](#-respaldo-de-tus-datos)).

- Los datos se guardan en el almacenamiento local del dispositivo; el WebView de Android los conserva.
- El APK de depuración sirve para instalarlo en tu teléfono. Para Google Play hace falta un *release* firmado (Android Studio → Build → Generate Signed App Bundle).

<div align="center">

<br>

Hecho con 💜 para que las cuentas siempre cuadren.

</div>
