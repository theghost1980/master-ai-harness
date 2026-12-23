---
description: Revisión de código antes de cerrar una tarea o un bloque de trabajo
---

# Workflow: Review

Revisión enfocada en riesgo real, no en estilo. Entrega hallazgos clasificados:

- `[BLOQUEANTE]` — rompe flujo, corrompe datos o expone secretos.
- `[RIESGO]` — probable en producción o difícil de depurar.
- `[MEJORA]` — claridad, DRY, reusabilidad.
- `[OK]` — verificado sin problemas.

## Checklist

Aplica la skill `coding-patterns` (sección "Al revisar"): errores, permisos, concurrencia y calidad de los tests.

### Corrección
- ¿El código hace lo que dice? ¿Cubre casos límite, vacío y error?
- ¿Hay *race conditions*, doble envío o falta de idempotencia?
- En UI: ¿hay *stale closures* o *hydration mismatches* (SSR)?

### Tipado y limpieza
- Tipado estricto: sin `any` ni equivalentes sin justificar, sin casts inseguros, sin tipos duplicados.
- Sin código/enums/constantes/hooks/endpoints huérfanos.
- DRY cumplido (`architecture-dry`); reusabilidad agnóstica donde aplique, sin sobre-ingeniería.

### Seguridad
- Entradas validadas y sanitizadas; sin inyección (HTML/script/SQL).
- Sin secretos *hardcodeados* ni en logs; sin exposición de `.env*`, `_docs/`, `*SECRET*`.
- Si envía datos a un LLM: separación instrucciones/datos y defensa anti-*prompt injection*.

### Numérico y fechas
- Aplica `numeric-integrity` si hay montos, monedas, tasas, fechas/zonas horarias o reservas.

## Salida
- Lista de hallazgos por severidad, con archivo y línea.
- Recomendación: aprobar, aprobar con cambios menores o rehacer.
- Indica si el código está verificado (regla 8): una revisión por lectura no sustituye a los tests.
- No ejecutes `git commit`/`push` sin autorización.
