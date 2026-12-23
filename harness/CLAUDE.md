# CLAUDE.md — Master AI Harness

Entrada de Claude Code. **Agnóstica al proyecto:** lo específico vive en `PROJECT.md`; las reglas, en `.agent/rules/harness-maestro.md` (fuente única, compartida con Antigravity). No dupliques reglas aquí.

<!-- Claude Code carga estos archivos al iniciar la sesión. Si falta alguno, se ignora. -->
@.agent/rules/harness-maestro.md
@PROJECT.md
@LEARNINGS.md

## Comandos (workflows)
`/implement-feature`, `/harness-review`, `/security-audit`, `/mvp-readiness` y `/promote-harness` ejecutan los procedimientos de `.agent/workflows/`. Para revisar con el checklist del harness usa `/harness-review`: `/review` es el revisor propio de Claude Code.
