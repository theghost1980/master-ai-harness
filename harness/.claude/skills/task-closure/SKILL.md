---
name: task-closure
description: Economía de ventana de contexto y checklist de cierre limpio antes de dar por terminada una tarea.
---

# Economía de Contexto & Cierre de Tarea

1. **Lectura Selectiva:** Antes de leer un archivo de más de 200 líneas, inspecciona solo las líneas relevantes con `offset` y `limit`. No vuelques archivos enteros innecesariamente.
2. **Verificación Pre-Cierre** (según el modo activo, regla 8):
   - Ejecuta `node .claude/scripts/verify.mjs` (Ahorro) o `node .claude/scripts/verify.mjs completa` (Completo, o cambios sensibles en cualquier modo). Solo imprime un resumen y el final del log de lo que falle: no relances los comandos sueltos para ver más.
   - Relee tu propio diff: sin secretos, sin `console.log` con datos sensibles, sin cambios ajenos a la tarea.
   - Marca el estado en `roadmap.md`: `[x]` solo si dice `VERIFICADO`; `[~]` si no se pudo verificar; `[ ]` si falla.
   - Informa con la línea de resultado literal y di qué **no** quedó cubierto.
3. **Higiene de Sesión:** Al finalizar un módulo grande, sugiere al Human Dev abrir una sesión limpia para el siguiente bloque del `roadmap.md`.
