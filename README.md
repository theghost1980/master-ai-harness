# Master AI Harness (Claude Code + Google Antigravity)

Harness de IA **100% agnóstico y configurable por proyecto**. Toda la definición específica de cada repositorio vive en un único archivo: **`PROJECT.md`**. Este repositorio es la **fuente maestra**: aquí se mejora el harness una sola vez y luego se **promueve** a cada proyecto.

## Características Clave
- **Configuración Centralizada (`PROJECT.md`):** Define ahí el nombre, stack, package manager (`pnpm`, `npm`, `bun`, etc.) y reglas de dominio. Los hooks leen `PROJECT.md` dinámicamente para detectar contradicciones.
- **Detención ante Contradicciones:** Si surge un conflicto entre una librería/comando y `PROJECT.md`, el agente se detiene y consulta al Human Dev. El hook `guard-bash` bloquea, por ejemplo, usar `npm` cuando `PROJECT.md` declara `pnpm`.
- **Política Build vs. Install:** Exige auditar vulnerabilidades y necesidad real antes de instalar paquetes externos; prioriza construir componentes y clientes ligeros a mano cuando no haya alternativas sólidas y seguras.
- **Protección de Secretos:** Bloquea lectura/edición de `.env*` y llaves privadas tanto en herramientas de archivo como en comandos PowerShell/Bash, e impide volcar variables de entorno o filtrar `.env` por terminal.
- **Control Humano:** `git commit/push`, resets destructivos, despliegues por CLI y SQL destructivo quedan bloqueados hasta que el Human Dev autorice.
- **Cierre de MVP:** El agente detecta el cierre de MVP, ejecuta `/mvp-readiness` y pide al Human Dev promover los aprendizajes al repo maestro.

## Estructura del repositorio

La clave es distinguir **`master-ai-harness/`** (el repo maestro) de **`harness/`** (lo que se copia a cada proyecto):

```
master-ai-harness/                 # Repo maestro (este repositorio)
├── README.md                      # Este archivo
├── CONTRIBUTING.md                # Cómo contribuir cambios agnósticos
├── LICENSE
├── .gitignore
├── .github/
│   ├── workflows/hooks-test.yml        # CI: tests de hooks + validación JSON
│   └── branch-protection-main.json     # Protección de `main` para `gh api`
├── PROJECT.template.md            # Plantilla → se copia como PROJECT.md
├── roadmap.template.md            # Plantilla → se copia como roadmap.md
├── gitignore.template             # Plantilla → se copia como .gitignore
├── package.json                   # Script `test:hooks` (comodidad del repo maestro)
└── harness/                       # ← ESTO es lo que se copia al proyecto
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

## Adoptar el harness en un proyecto nuevo

1. Copia el **contenido** de `harness/` en la raíz del proyecto (incluyendo las carpetas ocultas `.agent/` y `.claude/`).
2. Copia `PROJECT.template.md` a la raíz del proyecto como **`PROJECT.md`** y edítalo con los datos del repo (stack, `Package Manager`, tokens, reglas de negocio). Anota aquí la **URL del repositorio maestro** del harness para futuras sincronizaciones.
3. Copia `roadmap.template.md` a la raíz del proyecto como **`roadmap.md`**.
4. *(Opcional)* Copia `gitignore.template` a la raíz del proyecto como **`.gitignore`** y ajústalo. Ya ignora `.env*` (excepto `.env.example`), `_docs/`, `*SECRET*`, `*SENSITIVE*`, claves y carpetas de build/caché.
5. Verifica los guardarraíles:
   ```bash
   node .claude/hooks/test-hooks.mjs
   ```

## Ciclo al cerrar un MVP

1. **Detección:** al completar el bloque principal de `roadmap.md` (o al pedir cerrar/entregar el MVP), el agente se detiene y activa el workflow **`/mvp-readiness`** (apoyado en la skill `mvp-audit`).
2. **Auditoría:** se entrega un informe clasificado (`[BLOQUEANTE MVP]`, `[RIESGO PROD]`, `[MEJORA]`, `[OK]`) y se resuelven los hallazgos críticos.
3. **Registro:** los aprendizajes se anotan en **`LEARNINGS.md`** (máx. 3 líneas por entrada, con aprobación del Human Dev). Si toca el harness, se registra en **`HARNESS-SYNC-LOG.md`**.
4. **Envío de mejoras al repo maestro (vía rama + PR):**
   ```bash
   # en el repositorio maestro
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
- Un cliente de agente compatible con reglas/skills/hooks (p. ej. Claude Code).

## Verificar los hooks localmente
```bash
node harness/.claude/hooks/test-hooks.mjs
# o
npm run test:hooks
```

## Integración continua
El workflow `.github/workflows/hooks-test.yml` ejecuta la suite de hooks y valida `package.json`, `harness/.claude/settings.json` y `.github/branch-protection-main.json` en cada **push a `main`** y en cada **pull request**.

## Protección de `main` (repo maestro)
El archivo `.github/branch-protection-main.json` define la protección de la rama `main` (PR obligatorio, force pushes bloqueados y el status check **`Hooks Test`** exigido). Se aplica con:

```bash
gh api --method PUT repos/{owner}/{repo}/branches/main/protection \
  --input .github/branch-protection-main.json
```

Ver `CONTRIBUTING.md` para la ruta alternativa desde la interfaz web.
