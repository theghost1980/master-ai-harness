---
description: Auditoría rápida de seguridad, dependencias y exposición de secretos antes de desplegar
---

1. Verifica que `.gitignore` excluya `.env*`, claves privadas y carpetas de build.
   - Si un secreto llegó a git, dalo por comprometido: **primero se rota la clave**. Después el Human Dev limpia el historial (`git filter-repo`, con copia previa) y borra los despliegues antiguos que lo incluyan.
2. Comprueba que ningún componente cliente importe credenciales o claves privadas sin prefijo público.
3. Revisa `package.json` para asegurar que no haya dependencias innecesarias o con vulnerabilidades conocidas.
4. Si el proyecto usa base de datos con RLS o endpoints Cron, verifica políticas de acceso y validación de cabecera `Authorization`. En PostgreSQL:
   - Una política que consulta su propia tabla entra en recursión (error `42P17`): mueve la consulta a una función `SECURITY DEFINER` con `search_path` fijo.
   - `REVOKE UPDATE ON tabla` borra también los `GRANT UPDATE (columna)`: vuelve a concederlos en la misma migración. Audita con `has_any_column_privilege`, porque `has_table_privilege` no ve los permisos por columna.
5. Entrega un informe breve con hallazgos y correcciones sin imprimir valores de entorno.

## Ampliación: inyección y anti-prompt injection
- Revisa entradas sin validar o sanitización deficiente, e inyección de HTML/script, SQL/NoSQL, comandos de shell y *path traversal*.
- En módulos que envían datos a un LLM: separación estricta entre instrucciones del sistema y datos externos/no confiables, delimitadores claros, validación de salidas estructuradas, mínimo privilegio en herramientas/acciones y defensa frente a instrucciones maliciosas embebidas.
- Confirma que no haya secretos *hardcodeados*, ni en logs, ni expuestos desde el cliente.

## Salida
- Clasifica hallazgos por severidad: `[CRÍTICO]`, `[ALTO]`, `[MEDIO]`, `[BAJO]`, `[OK]`.
- Los `[CRÍTICO]`/`[ALTO]` bloquean el cierre hasta resolverse o justificarse.
