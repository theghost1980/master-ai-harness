# Master AI Harness (Claude Code + Google Antigravity)

> 🌐 **Idioma / Language:** Español · [English](README.en.md)

Harness de IA **100% agnóstico y configurable por proyecto**. Toda la definición específica de cada repositorio vive en un único archivo: **`PROJECT.md`**. Este repositorio es la **fuente maestra**: aquí se mejora el harness una sola vez y luego se **promueve** a cada proyecto.

## Inicializar un proyecto nuevo (desde el repo remoto)

Forma recomendada de arrancar un proyecto **desde cero** usando el repo remoto `https://github.com/theghost1980/master-ai-harness`.

### 1. Trae el harness desde el repo remoto

Clona el repo maestro en una carpeta temporal y copia su contenido a la **raíz de tu proyecto**:

```bash
# bash / Git Bash
git clone https://github.com/theghost1980/master-ai-harness.git .harness-src
cp -R .harness-src/harness/. .                  # trae .agent/, .claude/, .githooks/, CLAUDE.md, LEARNINGS.md, HARNESS-SYNC-LOG.md
cp .harness-src/PROJECT.template.md PROJECT.md
cp .harness-src/roadmap.template.md roadmap.md
cp .harness-src/gitignore.template .gitignore   # opcional; o fusiona con tu .gitignore existente
rm -rf .harness-src
```

```powershell
# PowerShell
git clone https://github.com/theghost1980/master-ai-harness.git .harness-src
Copy-Item -Recurse -Force .harness-src/harness/.agent, .harness-src/harness/.claude, .harness-src/harness/.githooks, .harness-src/harness/CLAUDE.md, .harness-src/harness/LEARNINGS.md, .harness-src/harness/HARNESS-SYNC-LOG.md .
Copy-Item -Force .harness-src/PROJECT.template.md PROJECT.md
Copy-Item -Force .harness-src/roadmap.template.md roadmap.md
Copy-Item -Force .harness-src/gitignore.template .gitignore   # opcional
Remove-Item -Recurse -Force .harness-src
```

Al terminar, en la **raíz** de tu proyecto quedan:

```
tu-proyecto/
├── .agent/            # reglas y workflows (harness)
├── .claude/           # settings, hooks y skills (harness)
├── .githooks/         # pre-commit que frena archivos privados (harness)
├── CLAUDE.md          # entrada del agente
├── LEARNINGS.md       # base de aprendizajes universales + los de tu proyecto
├── HARNESS-SYNC-LOG.md# bitácora de sincronizaciones del harness
├── PROJECT.md         # ← instanciado desde PROJECT.template.md (rellénalo)
├── roadmap.md         # ← instanciado desde roadmap.template.md
└── .gitignore         # ← opcional, desde gitignore.template
```

> Si tu proyecto ya tiene un `.claude/` o un `.gitignore`, **fusiona** en lugar de sobrescribir.

### 2. Rellena `PROJECT.md` y entiende `LEARNINGS.md` y `HARNESS-SYNC-LOG.md`

- **`PROJECT.md`:** el único archivo específico del proyecto. Complétalo con stack, `Package Manager`, tokens visuales, reglas de negocio, modo por defecto y **comandos de verificación** (sin ellos, ninguna tarea puede quedar verificada). Anota aquí la **URL del repo maestro** (`https://github.com/theghost1980/master-ai-harness`) para futuras sincronizaciones.
- **`LEARNINGS.md`:** trae la **base de aprendizajes universales** del harness. **Suma aquí** las trampas y decisiones propias de tu proyecto (máx. 3 líneas por lección, con aprobación del Human Dev). Las lecciones específicas se quedan en tu repositorio local.
- **`HARNESS-SYNC-LOG.md`:** se mantiene **limpio** como bitácora de sincronizaciones del harness (una entrada cada vez que adoptas cambios del repo maestro).

### 3. Verifica los hooks y arranca

```bash
# En tu proyecto (los archivos del harness están en la raíz):
node .claude/hooks/test-hooks.mjs

# En el repo maestro:
npm run test:hooks
```

Si todo pasa, empieza a trabajar: `CLAUDE.md` importa las reglas *always-on*, `PROJECT.md` y `LEARNINGS.md`, así que Claude Code los carga en cada sesión (compruébalo con `/context`). Mantén ambos archivos cortos: su contenido ocupa contexto siempre.

### 4. Activa el `pre-commit` (recomendado)

Los hooks de Claude Code solo frenan a la IA. Este frena también tus commits si llevan archivos privados (`.env`, claves, `_docs/`, `*SECRET*`). Mira solo el nombre, no el contenido. Actívalo **una vez en cada clon**:

```bash
git config core.hooksPath                 # si muestra algo, ya usas otros hooks: no sigas
git config core.hooksPath .githooks
git add --chmod=+x .githooks/pre-commit   # para que funcione también en Linux y macOS
```

> **¿Ya usas Husky u otros hooks de git?** `core.hooksPath` los desactivaría, también los que tengas en `.git/hooks/`. En ese caso no lo cambies: añade `node .claude/hooks/check-staged.js` a tu `pre-commit`.

## Características Clave
- **Configuración Centralizada (`PROJECT.md`):** Define ahí el nombre, stack, package manager (`pnpm`, `npm`, `bun`, etc.) y reglas de dominio. Los hooks leen `PROJECT.md` dinámicamente para detectar contradicciones.
- **Detención ante Contradicciones:** Si surge un conflicto entre una librería/comando y `PROJECT.md`, el agente se detiene y consulta al Human Dev. El hook `guard-bash` bloquea, por ejemplo, usar `npm` cuando `PROJECT.md` declara `pnpm`.
- **Política Build vs. Install:** Exige auditar vulnerabilidades y necesidad real antes de instalar. Prefiere librerías maduras en lo difícil de hacer bien (criptografía, autenticación, fechas, *parsing*) y código propio en lo pequeño y fácil de probar.
- **Patrones de código:** la skill `coding-patterns` da criterios comunes para escribir y revisar en cualquier lenguaje: errores, permisos, concurrencia, tests y fallos típicos de IA.
- **Protección de Secretos:** Bloquea lectura/edición de `.env*` y llaves privadas tanto en herramientas de archivo como en comandos PowerShell/Bash, e impide volcar variables de entorno o filtrar `.env` por terminal. Cada proyecto puede declarar más **rutas prohibidas para la IA** en `PROJECT.md`, y un `pre-commit` opcional evita versionar archivos privados.
- **Control Humano:** `git commit`, `git push`, abrir o mergear PRs, publicar paquetes, descartar cambios y borrar carpetas que no sean artefactos de build **piden tu confirmación**. Push forzado, `reset --hard`, reescritura de historial, despliegues por CLI y SQL destructivo quedan **bloqueados**: los ejecutas tú.
- **Límite de los hooks:** reducen accidentes, **no son un sandbox**. Un script propio puede eludirlos; compleméntalos con el sandbox del cliente, permisos mínimos en tus credenciales y protección de rama + CI.
- **Comandos:** `/implement-feature`, `/harness-review`, `/security-audit`, `/mvp-readiness` y `/promote-harness`. El de revisión no se llama `/review` porque ese nombre es del revisor propio de Claude Code.
- **Verificación con evidencia:** ninguna tarea se da por hecha sin una comprobación real. `node .claude/scripts/verify.mjs` ejecuta los comandos que declares en `PROJECT.md` y resume el resultado en pocas líneas. **Modo Ahorro** hace la comprobación rápida; **Modo Completo**, toda la suite más `/harness-review`. Los cambios sensibles (permisos, dinero, migraciones) siempre pasan la completa.
- **Cierre de MVP:** El agente detecta el cierre de MVP, ejecuta `/mvp-readiness` y guía la sincronización según tu rol (owner vs. adoptante).

## Estructura del repositorio

La clave es distinguir **`master-ai-harness/`** (el repo maestro) de **`harness/`** (lo que se copia a cada proyecto):

```
master-ai-harness/                 # Repo maestro (este repositorio)
├── README.md                      # Este archivo (ES)
├── README.en.md                   # Versión en inglés
├── CONTRIBUTING.md                # Cómo contribuir cambios agnósticos
├── LICENSE
├── .gitignore
├── .github/
│   ├── workflows/hooks-test.yml        # CI: tests de hooks + validación JSON
│   └── branch-protection-main.json     # Protección de `main` para `gh api`
├── PROJECT.template.md            # Plantilla → se copia como PROJECT.md
├── roadmap.template.md            # Plantilla → se copia como roadmap.md
├── gitignore.template             # Plantilla → se copia como .gitignore
├── package.json                   # Scripts `test:hooks` y `test:refs` (comodidad del repo maestro)
├── scripts/check-harness.mjs      # Valida imports, comandos y referencias
└── harness/                       # ← ESTO es lo que se copia al proyecto
    ├── CLAUDE.md
    ├── LEARNINGS.md
    ├── HARNESS-SYNC-LOG.md
    ├── .githooks/pre-commit       # detiene commits con archivos privados
    ├── .agent/
    │   ├── rules/harness-maestro.md
    │   └── workflows/
    │       ├── implement-feature.md
    │       ├── review.md
    │       ├── security-audit.md
    │       ├── mvp-readiness.md
    │       └── promote-harness.md
    └── .claude/
        ├── settings.json
        ├── hooks/
        │   ├── guard-bash.js          # decide sobre comandos Bash y PowerShell
        │   ├── guard-secret-files.js  # decide sobre lectura/edición de archivos
        │   ├── shell-parse.js         # separa la línea en comandos reales
        │   ├── protected-paths.js     # qué archivos son privados
        │   ├── hook-io.js             # contrato permitir/preguntar/bloquear
        │   ├── check-staged.js        # lo que ejecuta el pre-commit
        │   ├── package.json           # CommonJS aunque el proyecto sea ESM
        │   └── test-hooks.mjs
        ├── scripts/verify.mjs         # verificación con salida resumida
        └── skills/
            ├── architecture-dry/SKILL.md
            ├── coding-patterns/SKILL.md
            ├── db-script-recipe/SKILL.md
            ├── numeric-integrity/SKILL.md
            ├── task-closure/SKILL.md
            ├── mvp-audit/SKILL.md
            │   # Comandos: apuntan a .agent/workflows/
            ├── implement-feature/SKILL.md
            ├── harness-review/SKILL.md
            ├── security-audit/SKILL.md
            ├── mvp-readiness/SKILL.md
            └── promote-harness/SKILL.md
```

## Ciclo al cerrar un MVP

1. **Detección:** al completar el bloque principal de `roadmap.md` (o al pedir cerrar/entregar el MVP), el agente se detiene y activa el workflow **`/mvp-readiness`** (apoyado en la skill `mvp-audit`).
2. **Auditoría:** se entrega un informe clasificado (`[BLOQUEANTE MVP]`, `[RIESGO PROD]`, `[MEJORA]`, `[OK]`) y se resuelven los hallazgos críticos.
3. **Registro:** los aprendizajes se anotan en **`LEARNINGS.md`** (máx. 3 líneas por entrada, con aprobación del Human Dev). Si toca el harness, se registra en **`HARNESS-SYNC-LOG.md`**.
4. **Envío, según tu rol:**
   - **Owner del repo maestro (`theghost1980/master-ai-harness`):** consolida las lecciones universales en `LEARNINGS.md`, actualiza `HARNESS-SYNC-LOG.md` y los archivos agnósticos del harness, y los envía al remoto mediante **rama + Pull Request** para revisión antes de mergear.
   - **Otros usuarios / adoptantes:** guarda los aprendizajes específicos de tu proyecto en tu `LEARNINGS.md` local (y/o `PROJECT.md`). Si quieres aportar mejoras universales o aprendizajes agnósticos, abre un **Pull Request** contra `master-ai-harness` siguiendo [`CONTRIBUTING.md`](./CONTRIBUTING.md), sin filtrar datos privados ni reglas de negocio específicas.

Ejemplo de rama + PR (owner):

```bash
git switch -c harness/mejora-<tema>
# ... aplicar cambios agnósticos (reglas, workflows, skills, hooks) ...
git add <archivos>
git commit -m "harness: <mejora>"
git push -u origin harness/mejora-<tema>
# abrir un Pull Request contra main
```

El PR debe pasar el CI (`Hooks Test`) y ser revisado/aprobado por el Human Dev antes del merge. El agente **no** ejecuta `commit`, `push` ni merge sin autorización explícita.

## Contribuir (cambios agnósticos)

Ver **[`CONTRIBUTING.md`](./CONTRIBUTING.md)** para el flujo detallado. Reglas rápidas:
- Nada específico de un proyecto, ni rutas locales privadas, ni datos personales.
- Nunca incluir secretos (`.env*`, claves, credenciales).
- Mantener intactas las reglas esenciales y la detección automática de cierre de MVP.
- Todo cambio en hooks debe venir con su test en `test-hooks.mjs`.

## Requisitos
- **Node.js 18+** (hooks y `test-hooks.mjs`; el CI usa Node 20).
- **Claude Code 2.1.295+**: `settings.json` usa `onFailure: "block"` para que un hook que falle bloquee en lugar de dejar pasar.
- Al actualizar el harness en un proyecto, copia **juntos** `.agent/`, `.claude/`, `.githooks/` y `CLAUDE.md`. Conserva tus `PROJECT.md` y `LEARNINGS.md`, y si personalizaste `CLAUDE.md` o `settings.json`, fusiona.
- Un cliente de agente compatible con reglas/skills/hooks (p. ej. Claude Code).

## Verificar los hooks localmente
```bash
# En el repo maestro:
node harness/.claude/hooks/test-hooks.mjs
# o
npm run test:hooks

# En un proyecto adoptado (archivos en la raíz):
node .claude/hooks/test-hooks.mjs
```

## Integración continua
El workflow `.github/workflows/hooks-test.yml` ejecuta la suite de hooks, comprueba con `npm run test:refs` que imports, workflows y comandos existen, y valida `package.json`, `harness/.claude/hooks/package.json`, `harness/.claude/settings.json` y `.github/branch-protection-main.json` en cada **push a `main`** y en cada **pull request**.

## Protección de `main` (repo maestro)
El archivo `.github/branch-protection-main.json` define la protección de la rama `main` (PR obligatorio, force pushes bloqueados y el status check **`Hooks Test`** exigido). Se aplica con:

```bash
gh api --method PUT repos/{owner}/{repo}/branches/main/protection \
  --input .github/branch-protection-main.json
```

Ver `CONTRIBUTING.md` para la ruta alternativa desde la interfaz web.

## Configuración recomendada en GitHub

- **About (descripción + Topics):**
  ```bash
  gh repo edit theghost1980/master-ai-harness \
    --description "Harness de IA agnóstico (Claude Code + Google Antigravity): reglas, workflows, skills y hooks reutilizables por proyecto." \
    --add-topic ai --add-topic ai-agents --add-topic harness --add-topic claude-code \
    --add-topic antigravity --add-topic guardrails --add-topic developer-tools
  ```
  (o por web: repo → ⚙️ **About** → *Description* / *Topics*).
- **Protección de `main`:** PR obligatorio, force pushes bloqueados y status check `Hooks Test` exigido (ver sección anterior).
- **CI:** `.github/workflows/hooks-test.yml` corre en push a `main` y en cada Pull Request.
