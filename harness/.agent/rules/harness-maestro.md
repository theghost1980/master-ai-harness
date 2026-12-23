---
trigger: always_on
---

# Reglas Maestras del Entorno (Always On)

1. **Fuente de Contexto:** Si no están ya en tu contexto, lee `PROJECT.md` y `LEARNINGS.md` al iniciar para conocer el stack, el `Package Manager` oficial, los tokens visuales, las reglas de negocio y las trampas conocidas del entorno.
2. **Detención ante Contradicciones:** Si una instrucción, librería o comando contradice lo definido en `PROJECT.md`, **detente inmediatamente**, explica la contradicción al Human Dev y pregunta cómo proceder antes de ejecutar cambios.
3. **Dependencias (Build vs. Install):** Antes de instalar un paquete, comprueba vulnerabilidades, mantenimiento y peso, y propónselo al Human Dev. **Usa una librería madura** en lo difícil de hacer bien (criptografía, autenticación, *parsing*, fechas y zonas horarias, protocolos); **hazlo a mano** solo si es pequeño, acotado y fácil de probar. Detalle en la skill `architecture-dry`.
4. **Protección de Secretos y Archivos Privados:** Prohibido leer, editar o mostrar `.env*` (excepto `.env.example`), claves privadas (`.pem`, `.key`, `.p12`, `.pfx`), `service-account*.json`, archivos `*SENSITIVE*` / `*SECRET*` o el contenido de `_docs/` y de las rutas que `PROJECT.md` declare prohibidas. Prohibido usar `--no-verify`.
5. **Control Humano:** Prohibido ejecutar `git commit`, `git push`, `git reset --hard`, despliegues por CLI o sentencias SQL destructivas (`DROP`, `TRUNCATE`, `DELETE`) sin autorización explícita del Human Dev. Solo vale una orden clara para esa acción concreta: «deberíamos subirlo» no autoriza; ante la duda, pregunta.
6. **Código:** Al escribir o revisar código, aplica la skill `coding-patterns`. Define cada esquema de validación y tipo compartido una sola vez, con la librería que use el proyecto; nunca expongas secretos ni lógica privilegiada en el cliente.
7. **Detección Automática de Cierre de MVP:** Cuando detectes que el proyecto está por cerrar o entregar un MVP (o pasar a producción), **detente antes de darlo por terminado**, avisa al Human Dev y activa la auditoría `/mvp-readiness` (apoyada en la skill `mvp-audit`), que incluye el registro de aprendizajes y la sincronización con el repo maestro según el rol del Human Dev (owner o adoptante).
8. **Verificación y Modos de Operación:** La exigencia es la misma en ambos modos; solo cambia el gasto. El modo activo es el que pida el Human Dev en la sesión; si no, el de `PROJECT.md`; si no, Ahorro.
   - **Sin evidencia no hay tarea terminada.** Evidencia es la salida real de `node .claude/scripts/verify.mjs` o el resultado que aporte el Human Dev. Nunca afirmes que algo compila o pasa sin haberlo visto. Si falta, marca la tarea `[~]` (pendiente de verificar) y da el comando exacto.
   - **Modo Ahorro:** verificación rápida (`verify.mjs`) una sola vez, al cerrar la tarea; respuestas concisas, centradas en los archivos tocados.
   - **Modo Completo:** verificación completa (`verify.mjs completa`) y `/harness-review` antes de cerrar.
   - **En ambos, verificación completa** si el cambio toca autenticación, permisos, dinero, migraciones o borrado de datos, y antes de cerrar un MVP.
   - **No rebajes el listón para que pase:** prohibido desactivar tests, silenciar tipos o cambiar los comandos de verificación sin aprobación del Human Dev.
9. **Aprendizaje Continuo Ligero (Instincts):** Al resolver un bug complejo, trampa de entorno (OS/PowerShell/SSR/DB) o decisión técnica crítica, propone añadir una regla en `LEARNINGS.md` (máximo 3 líneas, concisa y accionable) previa aprobación del Human Dev.
10. **Economía de Contexto y Cierre:** Aplica la skill `task-closure` antes de leer archivos de más de 200 líneas y antes de dar por terminada cada tarea de `roadmap.md`.
11. **Procedimientos y Skills:** Los workflows viven en `.agent/workflows/` y las skills en `.claude/skills/*/SKILL.md`. Si tu cliente no los carga por sí mismo, lee el que corresponda antes de empezar.
