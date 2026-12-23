#!/usr/bin/env node
'use strict';

/**
 * PreToolUse hook — matcher: "Read|Edit|Write|MultiEdit|NotebookEdit|Grep"
 *
 *  - Bloquea leer, buscar en o editar archivos privados (Regla 4), también a
 *    través de un enlace simbólico. Ver protected-paths.js.
 *  - Pide confirmación antes de modificar los propios guardarraíles.
 */

const fs = require('fs');
const path = require('path');
const { classifyProtectedPath, isGuardrailPath } = require('./protected-paths');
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

  const candidates = includedGlobs(toolInput.glob);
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

  for (const candidate of candidates) {
    const hit = classifyProtectedPath(candidate);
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
