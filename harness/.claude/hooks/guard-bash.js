#!/usr/bin/env node
'use strict';

/**
 * PreToolUse hook — matcher: "Bash"
 *
 * Bloquea:
 *  - Contradicciones con el Package Manager declarado en PROJECT.md (default: pnpm).
 *  - Lectura/filtrado de .env reales y volcado de variables de entorno.
 *  - git destructivo/autónomo, deploys por CLI y SQL destructivo (Reglas Maestras 4 y 5).
 *  - Limpiezas peligrosas (rm -rf sobre raíces), chmod 777 y operaciones sobre disco.
 *
 * Entrada: JSON por stdin con `tool_input.command`.
 * Salida:  exit 0 => permitir | exit 2 => bloquear (stderr se muestra al agente).
 *
 * Se exporta `evaluate()` para poder testearlo (ver test-hooks.mjs).
 */

const fs = require('fs');
const path = require('path');

const ALL_PMS = ['pnpm', 'npm', 'yarn', 'bun'];

/**
 * Lee el Package Manager declarado en PROJECT.md (cwd del proyecto).
 * Si no hay PROJECT.md, asume 'pnpm' (stack de referencia del harness).
 */
function getDeclaredPackageManager(cwd) {
  try {
    const projectPath = path.resolve(cwd || process.cwd(), 'PROJECT.md');
    if (!fs.existsSync(projectPath)) return 'pnpm';
    const content = fs.readFileSync(projectPath, 'utf8');
    const lineMatch = content.match(/Package Manager[^\r\n]*/i);
    if (!lineMatch) return 'pnpm';
    // Acepta formatos como "Package Manager: pnpm" o "- **Package Manager:** npm".
    const pmMatch = lineMatch[0].match(/(pnpm|npm|yarn|bun)\b/i);
    return pmMatch ? pmMatch[1].toLowerCase() : 'pnpm';
  } catch {
    return 'pnpm';
  }
}

/** Normaliza el comando para detectar patrones aunque haya comillas o subshells. */
function normalizeCommand(cmd) {
  return String(cmd)
    .replace(/["'`]/g, '')
    .replace(/\$\(([^)]+)\)/g, ' $1 ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * `rm` recursivo + forzado SOLO se bloquea cuando el objetivo es peligroso
 * (raíz, home, `.`, `..`, `*`, raíz de unidad). Limpiezas puntuales como
 * `rm -rf node_modules`, `rm -rf .next` o `rm -rf dist` se permiten.
 */
function isDangerousRmTarget(rawTarget) {
  let s = String(rawTarget).replace(/^['"]|['"]$/g, '').trim();
  if (!s) return false;
  s = s.replace(/[\\/]+$/, ''); // quita slashes finales
  if (s === '') s = '/';

  const danger = new Set([
    '/', '/*', '~', '~/*', '.', '..', './*', '../*', '*', '.*',
    '$HOME', '${HOME}', '$HOME/*', '${HOME}/*', '$PWD', '$PWD/*',
  ]);
  if (danger.has(s)) return true;
  if (/^[A-Za-z]:[\\/]?\*?$/.test(s)) return true; // raíz de unidad: C:, C:\, C:/*
  return false;
}

function dangerousRm(cmd) {
  if (!/(^|[;&|\s])rm\b/i.test(cmd)) return false;
  const recursive = /\s-[a-z]*r/i.test(cmd) || /--recursive\b/i.test(cmd);
  const force = /\s-[a-z]*f/i.test(cmd) || /--force\b/i.test(cmd);
  if (!(recursive && force)) return false;

  const parts = cmd.split(/\s+/);
  const idx = parts.findIndex((p) => p === 'rm' || /\brm$/.test(p));
  if (idx === -1) return false;
  const targets = parts.slice(idx + 1).filter((t) => t && !t.startsWith('-'));
  if (targets.length === 0) return false;
  return targets.some(isDangerousRmTarget);
}

const RULES = [
  {
    id: 'env-read-terminal',
    re: /(^|[;&|\s])(cat|type|more|less|head|tail|Get-Content|gc|Select-String|sls|grep|rg|sed|awk)\b[^;&|]*\.env(?!\.example|\.template|\.sample|\.dist)\b/i,
    reason: 'Prohibido leer o filtrar archivos .env reales desde la terminal (Regla 4).',
  },
  {
    id: 'env-dump',
    re: /(^|[;&|\s])(printenv|env|Get-ChildItem\s+Env:|ls\s+Env:|dir\s+Env:)(\s|$)/i,
    reason: 'Prohibido volcar variables de entorno completas (Regla 4).',
  },
  {
    id: 'no-verify',
    re: /--no-verify\b/i,
    reason: 'Uso de --no-verify prohibido (Regla 4). Los hooks no se saltan.',
  },
  {
    id: 'deploy-platform',
    re: /(^|[;&|\s])(vercel|netlify)\s+(deploy|env|pull|link|rm|remove|--prod|--prebuilt)\b/i,
    reason: 'Prohibido ejecutar despliegues o manejo de secretos por CLI sin intervención humana (Regla 5).',
  },
  {
    id: 'deploy-cli',
    re: /(^|[;&|\s])(terraform\s+(apply|destroy)|kubectl\s+(apply|delete)|docker\s+push|aws\s+(deploy|cloudformation)|fly\s+deploy|railway\s+up|firebase\s+deploy|wrangler\s+(deploy|publish)|gcloud\s+app\s+deploy|heroku\s|serverless\s+deploy|sam\s+deploy|eas\s+submit)\b/i,
    reason: 'Despliegue por CLI requiere autorización explícita del Human Dev (Regla 5).',
  },
  {
    id: 'git-destructive',
    re: /(^|[;&|\s])git\s+(commit|push|reset\s+--hard|clean\s+-[a-z]*f[a-z]*|branch\s+-D)(\s|$)/i,
    reason: 'Prohibido ejecutar commit, push, reset destructivo, clean -f o branch -D sin autorización (Regla 5).',
  },
  {
    id: 'git-history-rewrite',
    re: /(^|[;&|\s])git\s+(filter-branch|rebase)\b/i,
    reason: 'Reescritura de historial de git: requiere autorización del Human Dev.',
  },
  {
    id: 'rm-destructive',
    test: dangerousRm,
    reason: 'rm recursivo + forzado sobre una ruta peligrosa (raíz, home, ., .., *): requiere autorización.',
  },
  {
    id: 'db-destructive',
    re: /(supabase\s+db\s+reset|prisma\s+migrate\s+reset|drizzle-kit\s+drop|\b(DROP\s+(TABLE|DATABASE|SCHEMA)|TRUNCATE(\s+TABLE)?|DELETE\s+FROM)\b)/i,
    reason: 'Comando destructivo sobre la base de datos sin autorización (Regla 5).',
  },
  {
    id: 'chmod-777',
    re: /\bchmod\s+(-R\s+)?777\b/i,
    reason: 'chmod 777 abre permisos de forma insegura.',
  },
  {
    id: 'disk-destructive',
    re: /\b(mkfs(\.\w+)?|fdisk|dd\s+if=|format-volume)\b/i,
    reason: 'Operación destructiva sobre disco.',
  },
  {
    id: 'powershell-remove-recursive',
    re: /\bRemove-Item\b(?=[^\n]*-Recurse)(?=[^\n]*-Force)/i,
    reason: 'Remove-Item -Recurse -Force es destructivo: requiere autorización.',
  },
];

function evaluate(input, options) {
  const opts = options || {};
  const command =
    (input && input.tool_input && (input.tool_input.command || input.tool_input.cmd)) || '';
  if (!command) return { decision: 'allow' };

  const cmd = normalizeCommand(command);

  // 1) Coherencia dinámica con el Package Manager definido en PROJECT.md
  const declaredPM = getDeclaredPackageManager(opts.cwd);
  if (declaredPM && ALL_PMS.includes(declaredPM)) {
    const otherPMs = ALL_PMS.filter((pm) => pm !== declaredPM);
    const conflictRegex = new RegExp(`(^|[;&|\\s])(${otherPMs.join('|')})(\\s|$)`, 'i');
    const m = cmd.match(conflictRegex);
    if (m) {
      return {
        decision: 'deny',
        rule: 'package-manager',
        reason: `PROJECT.md define "${declaredPM}" como package manager, pero se intentó ejecutar "${m[2]}". Detente y consulta al Human Dev.`,
        command,
      };
    }
  }

  // 2) Reglas universales de seguridad
  for (const rule of RULES) {
    const hit = rule.test ? rule.test(cmd) : rule.re.test(cmd);
    if (hit) {
      return { decision: 'deny', rule: rule.id, reason: rule.reason, command };
    }
  }
  return { decision: 'allow' };
}

function main() {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => {
    let input = {};
    try {
      input = raw ? JSON.parse(raw) : {};
    } catch {
      process.exit(0);
    }
    const result = evaluate(input);
    if (result.decision === 'deny') {
      process.stderr.write(
        `[guard-bash] BLOQUEADO (${result.rule}): ${result.reason}\n` +
          `Comando: ${result.command}\n` +
          `Solicita autorización explícita al Human Dev si de verdad debe ejecutarse.\n`
      );
      process.exit(2);
    }
    process.exit(0);
  });
}

if (require.main === module) main();

module.exports = {
  evaluate,
  RULES,
  dangerousRm,
  isDangerousRmTarget,
  getDeclaredPackageManager,
};
