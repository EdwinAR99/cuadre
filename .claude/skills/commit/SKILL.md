---
name: commit
description: Estandariza los commits de este proyecto. Úsala siempre que el usuario pida un commit ("commit", "haz commit de mis cambios", "hacer commit", "commitea esto") o cuando Claude ofrezca hacer un commit y el usuario acepte. Revisa la rama, el área de staging y crea el commit con el formato "[Intención] Mensaje breve".
---

# Commit estandarizado

Esta skill define cómo se hacen los commits en este repositorio. Sigue los pasos **en orden** y detente donde se indique.

## Paso 1: Revisar la rama actual

```bash
git branch --show-current
```

- **Si es `main` o `master`:** pregúntale al usuario (con AskUserQuestion) si quiere hacer el commit en la rama principal o si prefiere cambiarse de rama primero.
  - Si quiere cambiarse, **proponle un nombre de rama** basado en los cambios que están en staging (`git diff --cached --stat`), con el formato `<intención-en-minúsculas>/<descripcion-corta-con-guiones>`, por ejemplo `feat/metas-de-ahorro` o `bugfix/formato-moneda`. Cuando confirme el nombre, crea la rama con `git switch -c <nombre>`; los cambios en staging se conservan.
  - Si decide quedarse en la rama principal, continúa.
- **Si es otra rama:** continúa al paso 2.

## Paso 2: Cambios fuera de staging

```bash
git diff --quiet                              # cambios sin stagear en archivos versionados
git ls-files --others --exclude-standard      # archivos nuevos sin seguimiento
```

- **Si hay cambios sin stagear (exit code ≠ 0) o archivos sin seguimiento:** **detente de inmediato** y dile al usuario exactamente:
  > Tienes cambios que no se encuentran en staging

  Puedes listar debajo cuáles son (`git status --short`), pero **no** los agregues a staging ni continúes con el commit.
- **Si no hay:** continúa al paso 3.

## Paso 3: Cambios en staging

```bash
git diff --cached --quiet
```

- **Si hay cambios en staging (exit code ≠ 0):** continúa al paso 4.
- **Si no hay:** dile al usuario que no se encontraron cambios disponibles para hacer commit, y detente.

## Paso 4: Crear el mensaje y hacer el commit

Revisa lo que está en staging (`git diff --cached --stat` y `git diff --cached`) para entender qué cambió y por qué.

### Título

```
[Intención] Mensaje breve del commit
```

La intención debe ser **una** de estas:

| Intención  | Cuándo usarla |
|------------|---------------|
| `Feat`     | Funcionalidad nueva |
| `Bugfix`   | Corrección de un error |
| `Refactor` | Cambio de código sin cambiar el comportamiento |
| `Test`     | Pruebas nuevas o modificadas |
| `Doc`      | Documentación (README, comentarios, guías) |
| `Design`   | Cambios visuales o de estilos (CSS, UI, assets) |

Si los cambios mezclan varias intenciones, elige la que mejor represente el cambio principal.

El mensaje breve debe describir muy brevemente qué se hizo, en español, idealmente en menos de 60 caracteres. Ejemplo: `[Feat] Agregar metas de ahorro con aportes`.

### Descripción

La descripción debe contener **exclusivamente** estas dos secciones, sin agregar nada más (ni líneas de co-autoría, ni firmas, ni texto adicional):

```
Cambios:
- <cambio 1>
- <cambio 2>

Razones:
- <por qué se hizo el cambio 1>
- <por qué se hizo el cambio 2>
```

### Ejecutar el commit

Usa un heredoc para conservar los saltos de línea:

```bash
git commit -F - <<'EOF'
[Feat] Agregar metas de ahorro con aportes

Cambios:
- Nueva vista de metas con barra de progreso
- Formulario para aportar y retirar dinero de una meta

Razones:
- Permitir al usuario ahorrar para objetivos concretos
- Reflejar en el saldo de las cuentas el dinero apartado
EOF
```

Si un hook de pre-commit falla, no uses `--no-verify`: muéstrale el error al usuario y ayúdalo a corregirlo.

Al terminar, muéstrale al usuario el título del commit y su hash corto (`git log -1 --oneline`).
