# Contribuir al Master AI Harness

Gracias por mejorar el harness. Este repositorio es la **fuente maestra**: los cambios que se mergean aquí se promueven luego a cada proyecto. Por eso la regla principal es **agnosticismo total**.

## Principios de contribución

1. **Agnóstico al proyecto:** nada de nombres de proyectos, dominios, tablas, rutas locales (`C:\...`), ni rutas personales.
2. **Sin datos personales ni secretos:** nunca `.env*` (salvo `.env.example`), claves (`.pem`, `.key`, `.p12`, `.pfx`), `service-account*.json`, `_docs/`, `*SECRET*`, `*SENSITIVE*`.
3. **No romper lo esencial:** mantén intactas las reglas maestras, el control humano (git/deploy/SQL) y la **detección automática de cierre de MVP** (`/mvp-readiness` + `mvp-audit` + solicitud al Human Dev de subir `LEARNINGS.md` y mejoras al repo maestro).
4. **Tests para los hooks:** cualquier cambio en `.claude/hooks/*` debe ir acompañado de casos en `test-hooks.mjs`.
5. **Cero `--no-verify`.**

## Owner vs. adoptantes

- **Owner del repo maestro (`theghost1980/master-ai-harness`):** consolida las lecciones universales en `harness/LEARNINGS.md`, actualiza `harness/HARNESS-SYNC-LOG.md` y los archivos agnósticos del harness, y los sube mediante rama + PR contra `main`.
- **Adoptantes / otros usuarios:** mantienen los aprendizajes específicos de su proyecto en su `LEARNINGS.md` local (y/o `PROJECT.md`). Si quieren aportar mejoras universales, abren un PR contra `master-ai-harness` siguiendo esta guía, sin datos privados ni reglas de negocio específicas.

## Estructura (dónde va cada cosa)

| Tipo | Ubicación | Qué contiene |
| --- | --- | --- |
| Reglas always-on | `harness/.agent/rules/harness-maestro.md` | Invariantes de comportamiento del agente |
| Workflows | `harness/.agent/workflows/` | Procedimientos paso a paso |
| Comandos | `harness/.claude/skills/<comando>/SKILL.md` | Puntero a su workflow; no duplica el contenido |
| Skills | `harness/.claude/skills/*/SKILL.md` | Conocimiento especializado |
| Hooks | `harness/.claude/hooks/` | Guardarraíles ejecutables |
| Hook de git | `harness/.githooks/` | `pre-commit`; delega en `check-staged.js` |
| Scripts | `harness/.claude/scripts/` | Verificación con salida resumida (se prueba en `test-hooks.mjs`) |
| Config del agente | `harness/.claude/settings.json` | Permisos y hooks |
| Plantillas | `PROJECT.template.md`, `roadmap.template.md`, `gitignore.template`, `README.md` | Documentación base y arranque de proyecto |

## Correr los tests localmente

```bash
node harness/.claude/hooks/test-hooks.mjs
# o
npm run test:hooks
```

La suite valida secretos, coherencia de package manager, git/DB/despliegues y borrados, en Bash y PowerShell. Al añadir una regla, cubre lo que debe frenar **y** el uso legítimo parecido que debe seguir pasando. El CI (`.github/workflows/hooks-test.yml`) corre lo mismo en cada push a `main` y en cada PR, además de validar `package.json`, `harness/.claude/hooks/package.json` y `harness/.claude/settings.json`.

## Flujo para proponer un cambio

1. Crea una rama descriptiva:
   ```bash
   git checkout -b harness/<tema-corto>
   ```
2. Aplica el cambio **solo** en `harness/` (o en las plantillas de la raíz), manteniéndolo agnóstico.
3. Si tocaste hooks, añade/actualiza tests y corre la suite.
4. Revisa tu propio diff:
   ```bash
   git diff
   ```
5. Haz commit y push de la rama, y abre un **Pull Request contra `main`**:
   ```bash
   git add <archivos>
   git commit -m "harness: <mejora>"
   git push -u origin harness/<tema-corto>
   ```
   > `commit`, `push` y merge los decide y ejecuta el **Human Dev**. El agente no los ejecuta por iniciativa propia.

## Checklist del Pull Request

- [ ] El cambio es agnóstico y no contiene datos personales, rutas locales ni secretos.
- [ ] No rompe las reglas esenciales ni la detección de cierre de MVP.
- [ ] `npm run test:hooks` pasa localmente.
- [ ] `npm run test:refs` pasa: cada workflow tiene su comando y toda referencia existe.
- [ ] Las reglas se cambian solo en `harness-maestro.md`, no en `CLAUDE.md`.
- [ ] Si cambió un hook, `test-hooks.mjs` lo cubre.
- [ ] Se actualizó `README.md` / `CONTRIBUTING.md` si aplica.

## Protección de la rama `main` (repo maestro)

La rama `main` está protegida con `.github/branch-protection-main.json`: exige Pull Request, bloquea force pushes y exige el status check **`Hooks Test`**. Para aplicarla:

```bash
gh api --method PUT repos/{owner}/{repo}/branches/main/protection \
  --input .github/branch-protection-main.json
```

Alternativa por interfaz web: **Settings → Branches → Add branch protection rule** (regla clásica) o **Settings → Rules → Rulesets** (rulesets nuevos). Activa "Require a pull request before merging", "Require status checks to pass" seleccionando `Hooks Test`, y desactiva "Allow force pushes".

## Sincronización con proyectos

Tras el merge en `main`, los proyectos adoptan el cambio copiando el `harness/` actualizado y registrándolo en su `HARNESS-SYNC-LOG.md`. El workflow `promote-harness` guía ese proceso.
