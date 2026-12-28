<div align="center">

<img src="public/icon.svg" alt="Logo de Cuadre" width="120" height="120" />

# Cuadre

### Tus cuentas claras, en el bolsillo 💸

App móvil para llevar **gastos, ingresos, varias cuentas, cobros programados con recordatorios, metas de ahorro y presupuestos**, sin servidores ni registros: todo vive en tu teléfono.

![Versión](https://img.shields.io/badge/versión-1.7.0-5b5bd6?style=for-the-badge)
![Android](https://img.shields.io/badge/Android-APK-3DDC84?style=for-the-badge&logo=android&logoColor=white)
![Privado](https://img.shields.io/badge/datos-100%25_locales-8b6cf0?style=for-the-badge&logo=letsencrypt&logoColor=white)

![JavaScript](https://img.shields.io/badge/JavaScript-ES_modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Capacitor](https://img.shields.io/badge/Capacitor-8-119EFF?style=flat-square&logo=capacitor&logoColor=white)
![Chart.js](https://img.shields.io/badge/Chart.js-4-FF6384?style=flat-square&logo=chartdotjs&logoColor=white)
![Vitest](https://img.shields.io/badge/Vitest-pruebas-6E9F18?style=flat-square&logo=vitest&logoColor=white)

[Funciones](#-funciones) · [Capturas](#-así-se-ve) · [Instalar](#-instalar-la-app) · [Respaldos](#-respaldo-de-tus-datos) · [Ejecutar en local](#️-ejecutar-el-código-en-local) · [Arquitectura](#️-arquitectura)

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

> 🌗 Tema claro, oscuro o el del sistema · 📴 Funciona sin internet · 🔒 Sin cuentas ni nube · ⬆️ Se actualiza desde la app

---

## 📸 Así se ve

<table>
<tr>
<td align="center" width="25%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/inicio-oscuro.png">
  <img src="docs/capturas/inicio-claro.png" alt="Pantalla de inicio con el saldo total, las cuentas y la gráfica de ingresos y gastos" width="200">
</picture>
<br><sub><b>Inicio</b></sub>
</td>
<td align="center" width="25%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/movimientos-oscuro.png">
  <img src="docs/capturas/movimientos-claro.png" alt="Lista de movimientos con búsqueda, filtros y totales del periodo" width="200">
</picture>
<br><sub><b>Movimientos</b></sub>
</td>
<td align="center" width="25%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/presupuestos-oscuro.png">
  <img src="docs/capturas/presupuestos-claro.png" alt="Presupuestos activos y próximos con lo gastado y lo que queda" width="200">
</picture>
<br><sub><b>Presupuestos</b></sub>
</td>
<td align="center" width="25%">
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/capturas/reportes-oscuro.png">
  <img src="docs/capturas/reportes-claro.png" alt="Reportes con ahorro neto, gráfica de ingresos y gastos y gastos por categoría" width="200">
</picture>
<br><sub><b>Reportes</b></sub>
</td>
</tr>
</table>

<sub>Capturas con datos de ejemplo. Se muestran en tema claro u oscuro según el de tu navegador.</sub>

---

## 📲 Instalar la app

Cuadre se distribuye como APK para Android, sin pasar por Google Play. No necesitas computador.

1. Desde el teléfono, abre la [**última versión en Releases**](https://github.com/EdwinAR99/cuadre/releases/latest) y descarga el archivo `cuadre-vX.Y.Z.apk`.
2. Ábrelo. Si Android lo pide, permite **instalar apps de origen desconocido** para el navegador o el gestor de archivos que estés usando.
3. Toca **Instalar**.

<details>
<summary><b>🎉 Primer uso</b></summary>

<br>

Una instalación nueva arranca **vacía**: una cuenta "Efectivo" con saldo 0, sin movimientos, programados ni metas, con las categorías por defecto. Si ya tienes un respaldo, restáuralo desde **Más → Ajustes → Datos**.

Para los recordatorios, ve a **Más → Ajustes → Notificaciones**, activa "Recordatorios de cobros" y acepta el permiso.
Los avisos se programan en el sistema a las **9:00 a. m.**, los días de aviso antes del vencimiento y el mismo día del vencimiento. Llegan aunque la app esté cerrada y se restauran si reinicias el teléfono.

</details>

<details>
<summary><b>⬆️ Actualizar a una versión nueva</b></summary>

<br>

**Desde la app** (versiones posteriores a la 1.6.0): cuando haya una versión nueva, Cuadre te avisa al abrirla. También puedes buscarla en **Más → Acerca de → Buscar actualizaciones**. Toca **Actualizar** y confirma en la ventana de Android. La primera vez, Android te pedirá permitir que Cuadre instale aplicaciones.

**A mano** (necesario si tienes la 1.6.0 o una anterior): descarga el APK nuevo desde [Releases](https://github.com/EdwinAR99/cuadre/releases/latest) e instálalo **encima** de la app, sin desinstalarla.

En ambos casos tus datos se conservan. Por si acaso, [exporta un respaldo](#-respaldo-de-tus-datos) antes.

**Privacidad:** la app consulta en GitHub cuál es la última versión, como máximo una vez al día. No envía tus datos; GitHub solo ve una petición desde tu conexión, como al abrir su página. Puedes apagar la búsqueda automática en **Más → Ajustes → Actualizaciones**.

</details>

---

## 💾 Respaldo de tus datos

> [!IMPORTANT]
> Los datos viven **solo en el teléfono**. Haz un respaldo de vez en cuando y siempre antes de instalar una versión nueva. Guárdalo **fuera del teléfono**: si lo pierdes o lo cambias, es la única copia.

| | Acción | Cómo |
|:-:|---|---|
| 📤 | **Exportar** | Más → Ajustes → Datos → **Exportar respaldo**. En Android se abre el menú Compartir: guarda el archivo `cuadre-AAAA-MM-DD.json` en Drive o envíatelo por WhatsApp o correo. En el navegador se descarga. |
| 📥 | **Restaurar** | Más → Ajustes → Datos → **Restaurar respaldo** → elige el archivo. Verás la fecha del respaldo y cuántas cuentas, movimientos, programados y metas trae. Al confirmar, **reemplaza** todos tus datos actuales; no los mezcla. |
| ↩️ | **Deshacer** | Antes de restaurar, la app guarda una copia de lo que tenías. Si te equivocaste de archivo, usa **Deshacer restauración** en la misma sección. Solo se guarda la copia de la última restauración. |

Al restaurar, los respaldos de versiones anteriores se convierten al formato actual. Un respaldo hecho con una versión **más nueva** de la app se rechaza: actualiza la app primero.

<details>
<summary><b>🚑 Si la app no puede abrir tus datos</b></summary>

<br>

Si al iniciar los datos guardados están dañados, son de una versión más nueva de la app (por ejemplo, tras instalar un APK anterior) o no se pueden convertir al formato actual, la app muestra la pantalla **Recuperar datos** en lugar de abrirse. En esa pantalla no se modifica nada hasta que elijas una opción:

- **Buscar actualización:** solo aparece en Android si los datos son de una versión más nueva; instala la última versión de la app sin tocar tus datos.
- **Restaurar respaldo:** reemplaza los datos ilegibles por los de un archivo de respaldo.
- **Exportar datos originales:** guarda el texto tal como estaba (`cuadre-datos-originales-AAAA-MM-DD.json`, o `.txt` si no es JSON), por el mismo medio que los respaldos.
- **Empezar de cero:** abre la app vacía, después de confirmar.
- **Reintentar:** solo aparece si no se pudo acceder al almacenamiento; vuelve a cargar la app.

Al restaurar o empezar de cero, el texto original se guarda antes aparte en el dispositivo (clave `:ilegible`, ver [Arquitectura](#️-arquitectura)).

</details>

---

## 🛠️ Ejecutar el código en local

Necesitas **Node.js 22** o superior.

```bash
npm install     # instala las dependencias
npm run dev     # abre http://localhost:5173 con recarga en vivo
npm test        # corre las pruebas unitarias
```

En el navegador la app funciona completa, salvo los recordatorios nativos. Los datos quedan en el `localStorage` de ese navegador.

<details>
<summary><b>🤖 Probarla en un teléfono Android</b></summary>

<br>

**Requisitos:** [Android Studio](https://developer.android.com/studio) (ábrelo una vez para que descargue el SDK), con `ANDROID_HOME` apuntando al SDK y `platform-tools` en el `Path` para tener `adb`. Si Gradle no encuentra Java, usa el JDK que trae Android Studio (`JAVA_HOME` = carpeta `jbr` de Android Studio).

Conecta el teléfono con la **depuración por USB** activada (Opciones de desarrollador) y comprueba que aparece en `adb devices`. Luego:

```bash
npm run android:install   # compila el APK y lo instala en el teléfono conectado
npm run android:apk       # solo genera android/app/build/outputs/apk/debug/app-debug.apk
```

La primera compilación tarda unos minutos porque Gradle descarga sus dependencias. También puedes usar `npm run android:open` y pulsar ▶ Run en Android Studio.

> [!WARNING]
> Tu APK se firma con **tu** `debug.keystore`, no con la llave de los releases. Si en ese teléfono ya tienes Cuadre instalado desde Releases, Android no deja instalar tu versión encima: tendrías que desinstalar, y eso borra los datos. Exporta un respaldo antes o usa otro dispositivo o un emulador.

</details>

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
    updates.js              actualizaciones: interpretar el release, comparar versiones, cuándo buscar
    constants.js            catálogos (categorías, monedas, colores)
  services/                 integración con la plataforma
    platform.js             ¿web o nativo?
    native-shell.js         botón atrás, barra de estado, splash, resume
    notifications/          API común; web.js (navegador) / native.js (Android)
    backup-file.js          entrega del respaldo: Compartir (Android) o descarga (web)
    updates.js              actualización en Android: consultar GitHub, descargar, verificar e instalar
  ui/                       componentes reutilizables
    sheet.js  rows.js  charts.js  period-bar.js  form-controls.js  bell.js  actions.js
    export-backup.js        exportar el respaldo (Ajustes y hoja de actualización)
    restore-picker.js       elegir un respaldo y confirmar (Ajustes y recuperación)
  features/<funcionalidad>/ vista (view.js) y formularios de cada sección
    dashboard  transactions  calendar  reports  goals  budgets  accounts  scheduled  settings  recovery
    updates/sheet.js        hoja de actualización y búsqueda manual y automática
  styles/                   tokens · base · layout · components · features
public/                     icono, manifest y service worker (PWA)
scripts/make-icons.mjs      genera las imágenes de resources/
android/                    proyecto nativo generado por Capacitor, más ApkInstallerPlugin.java (verifica e instala el APK)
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

Aparte está `cuadre-actualizaciones`, con las preferencias de actualización (búsqueda automática, última búsqueda y versión pospuesta). No forma parte de los datos ni de los respaldos.

Si `cuadre-datos` no existe, `readRaw()` lee la clave anterior al renombrado, `gestor-gastos-demo-v1` (`LEGACY_KEY`), y `load()` guarda esos datos en la clave actual. La clave anterior nunca se escribe ni se borra.

**Carga y migraciones.** `load()` en `store.js` lee el texto guardado y lo valida y migra con `schema.js`. Si no puede (JSON dañado, estructura inválida, esquema más nuevo, migración fallida o almacenamiento inaccesible), no escribe nada y `main.js` muestra la pantalla de recuperación sin iniciar el router ni las notificaciones. Para cambiar el formato de los datos, agrega un paso al final de `MIGRATIONS` en `schema.js` (el paso `n` lleva de la versión `n` a la `n + 1`) y su prueba en `tests/schema.test.js`. Las categorías por defecto de `CATEGORIAS` solo se copian en una instalación nueva: para que una categoría nueva llegue a quien ya tiene datos hace falta un paso de migración (como el `1 → 2`, que agrega las que falten sin restaurar las que el usuario borró). Antes de guardar datos migrados se escribe la copia `:antes-de-migrar`; si esa copia falla, los datos migrados solo se usan en memoria.

</details>

---

## 📝 Notas

> [!WARNING]
> No cambies `appId` en `capacitor.config.json`: la app ya instalada perdería el acceso a sus datos (ver [mantenimiento](docs/mantenimiento.md#️-para-que-las-actualizaciones-no-borren-los-datos)).

- Los datos se guardan en el almacenamiento local del dispositivo; el WebView de Android los conserva.
- El APK de depuración sirve para instalarlo en tu teléfono. Para Google Play hace falta un *release* firmado (Android Studio → Build → Generate Signed App Bundle).
- Versiones, releases y firma del APK: [docs/mantenimiento.md](docs/mantenimiento.md).

<div align="center">

<br>

Hecho con 💜 para que las cuentas siempre cuadren.

</div>
