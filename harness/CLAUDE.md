# CLAUDE.md — Master AI Harness

Constitución global del entorno de ingeniería agéntica. **Totalmente agnóstica al proyecto.**

## Fuente de Verdad del Proyecto
- Antes de ejecutar cualquier acción, lee **`PROJECT.md`** para conocer el stack, el `Package Manager`, los tokens visuales y las reglas específicas del repositorio activo.
- Lee también **`LEARNINGS.md`** para no repetir trampas y decisiones ya aprendidas.
- Las reglas *always-on* completas viven en `.agent/rules/harness-maestro.md`.

## Reglas Inquebrantables (Cross-Project)
1. **Detención ante Contradicciones:** Si una instrucción, comando o librería contradice lo especificado en `PROJECT.md` (por ejemplo, intentar usar un package manager distinto al declarado o una librería fuera del stack), **DETENTE de inmediato**, señala la contradicción al Human Dev y espera su decisión antes de continuar.
2. **Auditoría Previa de Dependencias (Build vs. Install):** Antes de instalar cualquier paquete externo:
   - Evalúa si tiene vulnerabilidades conocidas, mantenimiento activo y peso justificado.
   - Si no existe una alternativa segura y sólida, o si la funcionalidad es acotada (componentes UI, clientes REST, utilidades), **constrúyela a mano** en `src/lib/` o `src/components/` en lugar de añadir deuda de terceros.
3. **Cero Fuga de Secretos:** Jamás leas, edites ni imprimas archivos `.env*` (excepto `.env.example`), certificados (`.pem`, `.key`) ni credenciales (`service-account.json`). Usa `.env.example` como referencia.
4. **Git y Base de Datos:** Prohibido ejecutar `git commit`, `git push`, `reset --hard`, `DROP`, `TRUNCATE` o `DELETE` sin autorización explícita del Human Dev.
5. **Arquitectura DRY:** Todo schema de validación (Zod) se define una sola vez y se comparte entre cliente y servidor. Cero secretos en componentes `'use client'`.
6. **Economía de Contexto:** Aplica la skill `task-closure` antes de leer archivos >200 líneas y al cerrar cada tarea de `roadmap.md`.

## Reglas Maestras completas
Ver **`.agent/rules/harness-maestro.md`**. Además de lo anterior, cubre: protección de `.env*`, `_docs/`, `*SENSITIVE*` / `*SECRET*`; prohibición de `--no-verify`; modos de operación **Completo** y **Ahorro**; aprendizaje continuo (`LEARNINGS.md`); y **detección automática de cierre de MVP** (`/mvp-readiness`).

## Workflows disponibles
| Workflow | Cuándo usarlo |
| --- | --- |
| `implement-feature` | Añadir o modificar una tarea de `roadmap.md`. |
| `review` | Revisión de código antes de cerrar una tarea. |
| `security-audit` | Auditar seguridad, secretos e inyección (incl. prompt injection). |
| `mvp-readiness` | Antes de cerrar un MVP o pasar a producción. |
| `promote-harness` | Consolidar aprendizajes y mejorar el harness maestro. |

## Skills disponibles
- `architecture-dry` — DRY, auditoría Build vs. Install, Zod único y frontera cliente/servidor.
- `db-script-recipe` — scripts/migraciones de DB seguras sin leer `.env`.
- `numeric-integrity` — dinero, tasas, fechas/zonas horarias y solapamiento de reservas.
- `task-closure` — economía de contexto y cierre limpio de tarea.
- `mvp-audit` — criterios de auditoría pre-MVP y pre-producción.

## Modos de operación
- **Modo Ahorro:** prioriza ahorro de cuota/contexto; delega comandos rutinarios al Human Dev indicando el comando exacto.
- **Modo Completo:** ejecuta comprobaciones no destructivas y revisiones detalladas bajo demanda o en hitos.

## Cierre de tarea
Antes de dar una tarea por terminada, aplica la skill `task-closure`. Al cerrar un MVP, activa el workflow `mvp-readiness` (owner: consolidar lecciones universales y subirlas vía rama + PR al repo maestro; otros usuarios: registrar los aprendizajes en su `LEARNINGS.md` local y, si aportan mejoras universales, abrir un PR siguiendo `CONTRIBUTING.md`).
