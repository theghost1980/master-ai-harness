---
description: Implementa una tarea del roadmap.md respetando PROJECT.md, DRY y auditoría de dependencias
---

1. Lee `PROJECT.md` y localiza en `roadmap.md` la **única tarea activa** solicitada.
2. Si existe cualquier contradicción entre lo pedido y `PROJECT.md`, detente y avisa al Human Dev.
3. Antes de proponer instalar cualquier librería externa, evalúa su seguridad y si conviene más construirla a mano.
4. Presenta un **mini-plan (3–5 puntos)** indicando los archivos exactos a crear o modificar.
5. Implementa siguiendo DRY (esquemas Zod compartidos y separación cliente/servidor).
6. Ejecuta `typecheck` con el package manager definido en `PROJECT.md`, marca el checkbox en `roadmap.md` y sugiere abrir un chat limpio para la siguiente fase.

## Notas (Modo Ahorro y cierre)
- En **Modo Ahorro**, no ejecutes `typecheck`/`build`/`test` por iniciativa propia: indica al Human Dev el comando exacto (con el package manager de `PROJECT.md`).
- Aplica la skill `task-closure` al cerrar y propón entradas para `LEARNINGS.md` si descubriste trampas o decisiones clave.
