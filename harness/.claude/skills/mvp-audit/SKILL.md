---
name: mvp-audit
description: Criterios prácticos para auditar un MVP antes de cerrarlo o desplegarlo a producción, priorizando riesgos reales y tests críticos.
---

# Auditoría Pre-MVP y Pre-Producción

1. **Detección de Momento MVP:**
   - Activa esta revisión si el Human Dev pide cerrar/entregar el MVP, preparar salida a producción/demo o completar el bloque principal de `roadmap.md`.
   - En **Modo Ahorro**, no corras comandos rutinarios en terminal por iniciativa propia: revisa el código inspeccionado y entrega los comandos exactos para que el Human Dev los ejecute.

2. **Enfoque en Riesgo Real (No Burocracia):**
   - Prioriza fallos que rompan flujos principales, expongan datos/secretos, permitan *prompt injection*, corrompan datos o generen *race conditions*.
   - Señala código huérfano, duplicación real y falta de reusabilidad agnóstica solo cuando aporten claridad o prevengan errores; evita reescribir piezas estables sin motivo.

3. **Selección de Tests Críticos:**
   - Agrupa las pruebas recomendadas en:
     1. **Críticos de negocio:** flujos principales de punta a punta.
     2. **Invariantes y seguridad:** permisos, validaciones, límites de entrada y defensa anti-*prompt injection*.
     3. **Resiliencia:** errores de red/API, reintentos/idempotencia y estados vacíos/inválidos.
   - Marca explícitamente qué dejar fuera de la suite inicial del MVP.

4. **Cierre y Sincronización Remota:**
   - Resume qué se corrigió o quedó pendiente y qué entra en `LEARNINGS.md`.
   - Según el rol del Human Dev: **owner del repo maestro (`theghost1980/master-ai-harness`)** → consolidar las lecciones universales (máx. 3 líneas) y `HARNESS-SYNC-LOG.md`, y subirlos por rama + PR; **otros usuarios/adoptantes** → guardar los aprendizajes del proyecto en su `LEARNINGS.md` local (y/o `PROJECT.md`) y, si aportan mejoras universales, abrir un PR contra `master-ai-harness` siguiendo `CONTRIBUTING.md`.
