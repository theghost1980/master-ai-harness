# Master AI Harness (Claude Code + Google Antigravity)

Harness de IA **100% agnóstico y configurable por proyecto**. Toda la definición específica de cada repositorio vive en un único archivo: **`PROJECT.md`**. Este repositorio es la **fuente maestra**: aquí se mejora el harness una sola vez y luego se **promueve** a cada proyecto.

## Características Clave
- **Configuración Centralizada (`PROJECT.md`):** Define ahí el nombre, stack, package manager (`pnpm`, `npm`, `bun`, etc.) y reglas de dominio. Los hooks leen `PROJECT.md` dinámicamente para detectar contradicciones.
- **Detención ante Contradicciones:** Si surge un conflicto entre una librería/comando y `PROJECT.md`, el agente se detiene y consulta al Human Dev. El hook `guard-bash` bloquea, por ejemplo, usar `npm` cuando `PROJECT.md` declara `pnpm`.
- **Política Build vs. Install:** Exige auditar vulnerabilidades y necesidad real antes de instalar paquetes externos; prioriza construir componentes y clientes ligeros a mano cuando no haya alternativas sólidas y seguras.
- **Protección de Secretos:** Bloquea lectura/edición de `.env*` y llaves privadas tanto en herramientas de archivo como en comandos PowerShell/Bash, e impide volcar variables de entorno o filtrar `.env` por terminal.
- **Control Humano:** `git commit/push`, resets destructivos, despliegues por CLI y SQL destructivo quedan bloqueados hasta que el Human Dev autorice.
- **Cierre de MVP:** El agente detecta el cierre de MVP, ejecuta `/mvp-readiness` y pide al Human Dev promover los aprendizajes al repo maestro.

## Estructura

```
master-ai-harness/
├── README.md                      # Este archivo
├── LICENSE
├── .gitignore
├── PROJECT.template.md            # Plantilla → se copia como PROJECT.md en cada proyecto
├── roadmap.template.md            # Plantilla → se copia como roadmap.md en cada proyecto
├── package.json                   # Script `test:hooks` (comodidad del repo maestro)
└── harness/                       # Contenido que se copia al proyecto
    ├── CLAUDE.md
    ├── LEARNINGS.md
    ├── HARNESS-SYNC-LOG.md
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
        │   ├── guard-bash.js
        │   ├── guard-secret-files.js
        │   └── test-hooks.mjs
        └── skills/
            ├── architecture-dry/SKILL.md
            ├── db-script-recipe/SKILL.md
            ├── numeric-integrity/SKILL.md
            ├── task-closure/SKILL.md
            └── mvp-audit/SKILL.md
```

## Uso en un Proyecto Nuevo
1. Copia el contenido de `harness/` en la raíz del proyecto (incluyendo `.agent/` y `.claude/`).
2. Copia `PROJECT.template.md` a la raíz como **`PROJECT.md`** y edítalo con los datos del repo (anota aquí la URL del repo maestro del harness).
3. Copia `roadmap.template.md` a la raíz como **`roadmap.md`**.
4. Ejecuta `node .claude/hooks/test-hooks.mjs` para verificar los guardarraíles.

## Flujo de mejora del harness (promoción)
1. Durante un proyecto, cada trampa o decisión clave se registra en `LEARNINGS.md` (máx. 3 líneas, con aprobación del Human Dev).
2. Al cerrar un hito o MVP, ejecuta `/promote-harness` para consolidar los aprendizajes y proponer cambios al harness.
3. El Human Dev sube los cambios a **este** repositorio remoto (fuente maestra).
4. Se registra la sincronización en `HARNESS-SYNC-LOG.md`.

## Requisitos
- **Node.js 18+** (hooks y `test-hooks.mjs`).
- Un cliente de agente compatible con reglas/skills/hooks (p. ej. Claude Code).

## Verificar los hooks
```bash
node harness/.claude/hooks/test-hooks.mjs
# o
npm run test:hooks
```
