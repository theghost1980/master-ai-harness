---
description: Implementa una tarea del roadmap.md respetando PROJECT.md, DRY y auditoría de dependencias
---

1. Lee `PROJECT.md` y localiza en `roadmap.md` la **única tarea activa** solicitada.
2. Si existe cualquier contradicción entre lo pedido y `PROJECT.md`, detente y avisa al Human Dev.
3. Antes de proponer instalar cualquier librería externa, evalúa su seguridad y si conviene más construirla a mano.
4. Presenta un **mini-plan (3–5 puntos)** indicando los archivos exactos a crear o modificar.
5. Implementa siguiendo DRY (esquemas Zod compartidos y separación cliente/servidor).
6. Verifica con `node .claude/scripts/verify.mjs` (añade `completa` si lo pide la regla 8). No lances antes los tests o el typecheck por separado: duplica el gasto. Si falla, corrige la causa y repite; tras dos intentos fallidos por el mismo motivo, detente y explica al Human Dev qué has descartado.
7. Cierra con la skill `task-closure`: estado en `roadmap.md`, resumen con la evidencia y, si descubriste trampas o decisiones clave, propuesta para `LEARNINGS.md`.
