---
name: db-script-recipe
description: Ejecución segura de scripts administrativos contra base de datos sin leer .env en el contexto de la IA.
---

# Receta Segura para Scripts de Base de Datos

1. Nunca leas `.env` ni `.env.local` para copiar credenciales.
2. Ejecuta scripts puntuales inyectando variables directamente desde Node 20+:
   ```powershell
   node --env-file=.env.local scripts/nombre-script.mjs
   ```
3. Todo script de escritura debe ser **idempotente** (`upsert` o verificación previa) y nunca ejecutar `DROP`, `TRUNCATE` ni `DELETE` masivos.

## Checklist antes de ejecutar
- [ ] ¿Es idempotente?
- [ ] ¿Tiene plan de reversa?
- [ ] ¿Hay backup/punto de restauración si toca datos?
- [ ] ¿Los `DELETE`/`UPDATE` masivos están acotados con `WHERE` y revisados?
- [ ] ¿Tienes autorización explícita del Human Dev para cambios destructivos?

## Para el agente (Modo Ahorro)
- No ejecutes migraciones contra bases no locales sin autorización.
- Entrega el SQL exacto al Human Dev para que lo revise y ejecute.
