---
description: Auditoría integral previa a cerrar un MVP o llevarlo a producción, con detección automática de cierre de MVP
---

Ejecuta esta auditoría antes de dar por terminado un MVP o promoverlo a producción. Aplica la skill `mvp-audit` y entrega un informe claro clasificado por severidad:
- `[BLOQUEANTE MVP]`
- `[RIESGO PROD]`
- `[MEJORA]`
- `[OK]`

## 1. Lógica de Negocio y Lógica de UI
- Revisa reglas de negocio, cálculos, estados límite, permisos, autorizaciones y transiciones inválidas.
- Aplica `numeric-integrity` si hay montos, monedas, tasas, fechas/zonas horarias o reservas.
- Revisa estados de carga, vacío, error y deshabilitado en UI; sincronización entre estado local, URL y servidor; y posibles *hydration mismatches* o *stale closures*.

## 2. Tipado, Código Huérfano, DRY y Reusabilidad
- Verifica tipado estricto (evitar `any` sin justificación, casts inseguros o tipos duplicados).
- Detecta *enums*, constantes, variables, hooks, endpoints o estados huérfanos/sin uso y código muerto.
- Verifica cumplimiento de DRY y extracciones compartidas (`architecture-dry`).
- Evalúa que las funciones de mayor uso y los componentes compartidos sean reusables y agnósticos cuando aplique, sin sobre-ingeniería donde no corresponde.

## 3. Seguridad, Inyección, Anti-Prompt Injection y Cero Secretos
- Busca vulnerabilidades, entradas sin validar, sanitización deficiente y patrones riesgosos (como variables globales/mutables expuestas o inyección de scripts/HTML).
- **Blindaje Anti-Prompt Injection:** En cualquier módulo que envíe prompts o datos a un LLM, verifica separación estricta entre instrucciones del sistema y datos externos/no confiables, delimitadores claros, validación de salidas estructuradas, mínimo privilegio en herramientas/acciones y defensa frente a instrucciones maliciosas embebidas en entradas.
- **Cero Fuga de Secretos:** Confirma que no haya credenciales, tokens o claves *hardcodeadas*, ni registros sensibles en logs, ni exposición de `.env*`, `_docs/`, `*SECRET*` o `*SENSITIVE*`.

## 4. Huecos, Condiciones de Carrera y Ambigüedades
- Identifica *race conditions* (doble envío, concurrencia, actualizaciones optimistas, falta de idempotencia o bloqueos).
- Detecta huecos que rompan el flujo (*null/undefined* inesperados, *timeouts*, fallos de red/terceros) y ambigüedades funcionales o de estado.

## 5. Cumplimiento del Harness, Registro y Actualización
- Evalúa si se siguió el *harness* al pie de la letra o dónde hubo desvíos o fricciones durante la construcción del MVP.
- Propón registrar las trampas o decisiones clave en `LEARNINGS.md` (máx. 3 líneas por entrada) y sugiere ajustes concretos al *harness* si algo falló o faltó.
- Solicita explícitamente al Human Dev que suba al repositorio remoto del Master Harness los cambios en `LEARNINGS.md`, `HARNESS-SYNC-LOG.md` y los archivos del harness actualizados (y ejecute `/promote-harness` si corresponde).

## 6. Estrategia de Tests Críticos y Preparación para Producción
- Define el plan mínimo de tests enfocado en lo crítico (flujos core de negocio, invariantes/permisos, validación y manejo de errores) y señala qué **no** priorizar en el MVP para no perder tiempo.
- Verifica preparación básica para producción: variables documentadas en `.env.example`, *logging* limpio, migraciones seguras (`db-script-recipe`), *timeouts*/*fallbacks* en servicios externos/IA y plan de *rollback*. 
