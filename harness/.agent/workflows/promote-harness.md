---
description: Consolidar aprendizajes del proyecto y proponer mejoras al Master Harness
---

# Workflow: Promote Harness

Ejecuta este workflow al cerrar un hito o un MVP, o cuando acumules aprendizajes que valga la pena llevar al **Master Harness** (fuente maestra). El objetivo es mejorar el harness una sola vez y propagarlo.

## 1. Recopilar
- Revisa `LEARNINGS.md` y marca las entradas listas para promover.
- Identifica fricciones reales: reglas que estorbaron, workflows que faltaron, skills incompletas, hooks con falsos positivos/negativos.

## 2. Depurar (máx. 3 líneas por entrada)
- Reescribe cada aprendizaje como una **regla accionable** y concisa.
- Elimina duplicados y cosas específicas de un solo proyecto que no aportan al maestro.

## 3. Clasificar el destino
- **Reglas** (`rules/harness-maestro.md`): invariantes de comportamiento del agente.
- **Workflows** (`workflows/`): procedimientos repetibles.
- **Skills** (`skills/`): conocimiento especializado.
- **Hooks** (`hooks/`): guardarraíles ejecutables.
- **Templates** (`PROJECT.template.md`, `README.md`): documentación base.

## 4. Preparar el cambio
- Redacta el diff propuesto para cada archivo del harness.
- Si tocas hooks, actualiza `test-hooks.mjs` y verifica con `node harness/.claude/hooks/test-hooks.mjs`.

## 5. Sincronizar (bajo control del Human Dev)
- Presenta al Human Dev el resumen y los diffs propuestos.
- El Human Dev decide, aplica y **sube** los cambios al repositorio remoto del Master Harness.
- Registra la operación en `HARNESS-SYNC-LOG.md` (fecha, versión, resumen).
- Recuerda: nada se promueve ni se sube sin autorización explícita.
