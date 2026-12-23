---
description: Consolidar aprendizajes del proyecto y proponer mejoras al Master Harness
---

# Workflow: Promote Harness

Ejecuta este workflow al cerrar un hito o un MVP, o cuando acumules aprendizajes que valga la pena llevar al **Master Harness** (fuente maestra). El objetivo es mejorar el harness una sola vez y propagarlo.

> **Convención de rutas.** En el **repo maestro** los archivos del harness viven bajo `harness/`. En un **proyecto destino**, tras copiar el contenido de `harness/`, quedan en la **raíz** del proyecto (`.agent/`, `.claude/`, `CLAUDE.md`, `LEARNINGS.md`, `HARNESS-SYNC-LOG.md`). En este documento, las rutas se escriben en su forma **ya sincronizada (raíz del proyecto)**; antepón `harness/` cuando operes sobre el repo maestro.

## 1. Recopilar
- Revisa `LEARNINGS.md` (en el repo maestro: `harness/LEARNINGS.md`) y marca las entradas listas para promover.
- Identifica fricciones reales: reglas que estorbaron, workflows que faltaron, skills incompletas, hooks con falsos positivos/negativos.

## 2. Depurar (máx. 3 líneas por entrada)
- Reescribe cada aprendizaje como una **regla accionable** y concisa.
- Elimina duplicados y cosas específicas de un solo proyecto que no aportan al maestro.

## 3. Clasificar el destino

| Tipo | Ruta en proyecto (sincronizado) | Ruta en repo maestro |
| --- | --- | --- |
| Reglas | `.agent/rules/harness-maestro.md` | `harness/.agent/rules/harness-maestro.md` |
| Workflows | `.agent/workflows/` | `harness/.agent/workflows/` |
| Comandos (uno por workflow) | `.claude/skills/<comando>/` | `harness/.claude/skills/<comando>/` |
| Skills | `.claude/skills/` | `harness/.claude/skills/` |
| Hooks | `.claude/hooks/`, `.githooks/` | `harness/.claude/hooks/`, `harness/.githooks/` |
| Docs del harness | `CLAUDE.md`, `LEARNINGS.md`, `HARNESS-SYNC-LOG.md` | `harness/CLAUDE.md`, `harness/LEARNINGS.md`, `harness/HARNESS-SYNC-LOG.md` |
| Plantillas (solo maestro) | `PROJECT.md`, `roadmap.md`, `.gitignore` (ya instanciados) | `PROJECT.template.md`, `roadmap.template.md`, `gitignore.template`, `README.md` |

## 4. Preparar el cambio
- Redacta el diff propuesto para cada archivo del harness.
- Si tocas hooks, actualiza `test-hooks.mjs` y verifica:
  - En un proyecto destino: `node .claude/hooks/test-hooks.mjs`
  - En el repo maestro: `npm run test:hooks` (equivale a `node harness/.claude/hooks/test-hooks.mjs`)

## 5. Sincronizar (bajo control del Human Dev)
- Presenta al Human Dev el resumen y los diffs propuestos y actúa **según su rol**:
  - **Owner del repo maestro (`theghost1980/master-ai-harness`):** aplica las lecciones universales en `LEARNINGS.md` (máx. 3 líneas por lección), actualiza `HARNESS-SYNC-LOG.md` y los archivos agnósticos del harness, y **sube** los cambios mediante rama + PR contra `main` (ver `CONTRIBUTING.md`).
  - **Otros usuarios / adoptantes:** conserva los aprendizajes específicos del proyecto en su `LEARNINGS.md` local (y/o `PROJECT.md`); si quieren aportar mejoras universales, abren un **PR** contra `master-ai-harness` siguiendo `CONTRIBUTING.md`, sin datos privados ni reglas de negocio específicas.
- Registra la operación en `HARNESS-SYNC-LOG.md` (fecha, versión, resumen).
- Recuerda: nada se promueve ni se sube sin autorización explícita.
