---
name: task-closure
description: Economía de ventana de contexto y checklist de cierre limpio antes de dar por terminada una tarea.
---

# Economía de Contexto & Cierre de Tarea

1. **Lectura Selectiva:** Antes de leer un archivo de más de 200 líneas, inspecciona solo las líneas relevantes con `offset` y `limit`. No vuelques archivos enteros innecesariamente.
2. **Verificación Pre-Cierre:**
   - Ejecuta el chequeo de tipos definido en `PROJECT.md` (ej. `pnpm typecheck`).
   - Confirma que no quedaron secretos ni `console.log` con datos sensibles.
   - Marca la tarea como completada en `roadmap.md`.
3. **Higiene de Sesión:** Al finalizar un módulo grande, sugiere al Human Dev abrir una sesión limpia para el siguiente bloque del `roadmap.md`.

## Checklist de cierre
- [ ] ¿Leíste solo lo necesario (`offset`/`limit` en archivos grandes)?
- [ ] ¿El `typecheck` del `PROJECT.md` pasó (o indicaste el comando exacto en Modo Ahorro)?
- [ ] ¿Sin secretos ni `console.log` sensibles en el diff?
- [ ] ¿Marcaste el checkbox en `roadmap.md`?
- [ ] ¿Sugeriste sesión limpia si termina un módulo grande?
