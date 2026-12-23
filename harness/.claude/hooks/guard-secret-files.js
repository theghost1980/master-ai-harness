#!/usr/bin/env node
'use strict';

/**
 * PreToolUse hook — matcher: "Read|Edit|Write|MultiEdit|NotebookEdit|Grep"
 *
 *  - Bloquea leer, buscar en o editar archivos privados (Regla 4), también a
 *    través de un enlace simbólico, y las rutas prohibidas que declare PROJECT.md.
 *    Ver protected-paths.js.
 *  - Pide confirmación antes de modificar los propios guardarraíles.
 */

const fs = require('fs');
const path = require('path');
const { classifyDeclaredPath, classifyProtectedPath, declaredPrivatePaths, isGuardrailPath } = require('./protected-paths');
const { runHook } = require('./hook-io');

const READ_ONLY_TOOLS = new Set(['Read', 'Grep']);

/** Ruta real si existe; `null` si aún no existe o no se puede resolver. */
function resolveLink(target, cwd) {
  try {
    return fs.realpathSync(path.resolve(cwd, target));
  } catch {
    return null;
  }
}

/** `*.{ts,pem}` -> `*.ts`, `*.pem` */
function expandBraces(pattern) {
  const m = pattern.match(/^(.*?)\{([^{}]*)\}(.*)$/);
  return m ? m[2].split(',').flatMap((option) => expandBraces(m[1] + option + m[3])) : [pattern];
}

/** Patrones incluidos por el `glob` de Grep; los que empiezan por "!" excluyen. */
function includedGlobs(glob) {
  const patterns = String(glob || '').match(/(?:\{[^}]*\}|[^\s,{])+/g) || [];
  return patterns.filter((g) => !g.startsWith('!')).flatMap(expandBraces);
}

function evaluate(input) {
  const toolInput = input.tool_input || {};
  const target = toolInput.file_path || toolInput.path || toolInput.notebook_path;
  const cwd = input.cwd || process.cwd();

  const globs = includedGlobs(toolInput.glob);
  const candidates = [...globs];
  if (target) {
    candidates.push(target);
    const real = resolveLink(target, cwd);
    // Solo la parte propia del proyecto: que el repo viva bajo una ruta llamada
    // `_docs` no convierte en privado todo su contenido.
    const realCwd = resolveLink('.', cwd);
    if (real) {
      const relative = realCwd ? path.relative(realCwd, real) : real;
      candidates.push(relative.startsWith('..') ? real : relative);
    }
  }

  const privatePaths = declaredPrivatePaths(cwd);
  for (const candidate of candidates) {
    // Los globs de Grep son relativos a su `path`; el resto, a la carpeta de la sesión.
    const located = globs.includes(candidate) ? path.join(target || '.', candidate) : candidate;
    const hit = classifyProtectedPath(candidate) || classifyDeclaredPath(located, cwd, privatePaths);
    if (hit) return { decision: 'deny', rule: hit.rule, reason: `${hit.reason} Archivo: ${candidate}` };
  }

  if (!READ_ONLY_TOOLS.has(input.tool_name) && candidates.some(isGuardrailPath)) {
    return {
      decision: 'ask',
      rule: 'guardrail-edit',
      reason: `Se va a modificar un guardarraíl del harness: ${target}`,
    };
  }
  return { decision: 'allow' };
}

if (require.main === module) runHook('guard-secret-files', evaluate);

module.exports = { evaluate };
