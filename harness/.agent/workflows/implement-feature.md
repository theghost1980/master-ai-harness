---
description: Implementa una tarea del roadmap.md respetando PROJECT.md, los patrones de código y la auditoría de dependencias
---

1. Lee `PROJECT.md` y localiza en `roadmap.md` la **única tarea activa** solicitada.
2. Si existe cualquier contradicción entre lo pedido y `PROJECT.md`, detente y avisa al Human Dev.
3. Si hace falta algo que el proyecto no tiene, decide entre instalarlo o construirlo con la skill `architecture-dry` y propónlo al Human Dev antes de instalar.
4. Carga la skill `coding-patterns`, lee el código vecino y presenta un **mini-plan (3–5 puntos)**: archivos exactos a crear o modificar, qué puede romperse y qué tests lo demostrarán.
5. Implementa con sus tests según esa skill, sin tocar nada ajeno a la tarea.
6. Verifica con `node .claude/scripts/verify.mjs` (añade `completa` si lo pide la regla 8). No lances antes los tests o el typecheck por separado: duplica el gasto. Si falla, corrige la causa y repite; tras dos intentos fallidos por el mismo motivo, detente y explica al Human Dev qué has descartado.
7. Cierra con la skill `task-closure`: estado en `roadmap.md`, resumen con la evidencia y, si descubriste trampas o decisiones clave, propuesta para `LEARNINGS.md`.
