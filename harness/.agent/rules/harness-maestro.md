---
trigger: always_on
---

# Reglas Maestras del Entorno (Always On)

1. **Fuente de Contexto:** Lee `PROJECT.md` y `LEARNINGS.md` al iniciar para conocer el stack, el `Package Manager` oficial, los tokens visuales, las reglas de negocio y las trampas conocidas del entorno.
2. **Detención ante Contradicciones:** Si una instrucción, librería o comando contradice lo definido en `PROJECT.md`, **detente inmediatamente**, explica la contradicción al Human Dev y pregunta cómo proceder antes de ejecutar cambios.
3. **Auditoría de Dependencias (Build vs. Install):** Antes de instalar cualquier paquete externo, revisa si tiene vulnerabilidades conocidas, mantenimiento activo y peso real. Si la pieza es acotada o no hay alternativa segura y sólida, **constrúyela a mano** dentro del proyecto.
4. **Protección de Secretos y Archivos Privados:** Prohibido leer, editar o mostrar `.env*` (excepto `.env.example`), claves privadas (`.pem`, `.key`, `.p12`, `.pfx`), `service-account*.json`, archivos `*SENSITIVE*` / `*SECRET*` o el contenido de `_docs/`. Prohibido usar `--no-verify`.
5. **Control Humano:** Prohibido ejecutar `git commit`, `git push`, `git reset --hard`, despliegues por CLI o sentencias SQL destructivas (`DROP`, `TRUNCATE`, `DELETE`) sin autorización explícita del Human Dev.
6. **Arquitectura DRY:** Centraliza esquemas de validación (ej. Zod) y tipos compartidos; nunca expongas secretos ni lógica privilegiada en componentes cliente.
7. **Detección Automática de Cierre de MVP:** Cuando detectes que el proyecto está por cerrar o entregar un MVP (o pasar a producción), **detente antes de darlo por terminado**, avisa al Human Dev y activa la auditoría `/mvp-readiness` (apoyada en la skill `mvp-audit`). Al cerrar, actúa según el rol del Human Dev:
   - **Owner del repo maestro (`theghost1980/master-ai-harness`):** consolida las lecciones universales en `LEARNINGS.md` (máx. 3 líneas por lección), actualiza `HARNESS-SYNC-LOG.md` y los archivos agnósticos del harness si aplica, y envíalos al remoto mediante **rama + Pull Request** para revisión antes de mergear.
   - **Otros usuarios / adoptantes:** guarda los aprendizajes específicos del proyecto en tu `LEARNINGS.md` local (y/o `PROJECT.md`). Si quieres aportar mejoras universales o aprendizajes agnósticos, abre un **Pull Request** contra `master-ai-harness` siguiendo `CONTRIBUTING.md`, sin filtrar datos privados ni reglas de negocio específicas.
8. **Modos de Operación del Harness (Modo Completo vs. Modo Ahorro):**
   - **Modo Ahorro:** El agente prioriza ahorro de cuota y contexto. Evita ejecutar comandos rutinarios en terminal (`typecheck`, `build`, `test`, `install`) por iniciativa propia y delega su ejecución al Human Dev indicando el comando exacto; entrega salidas concisas y centradas en los archivos tocados.
   - **Modo Completo:** El agente puede ejecutar comprobaciones no destructivas permitidas y realizar revisiones detalladas bajo demanda o en hitos clave.
9. **Aprendizaje Continuo Ligero (Instincts):** Al resolver un bug complejo, trampa de entorno (OS/PowerShell/SSR/DB) o decisión técnica crítica, propone añadir una regla en `LEARNINGS.md` (máximo 3 líneas, concisa y accionable) previa aprobación del Human Dev.
