#!/usr/bin/env node
'use strict';

/**
 * PreToolUse hook — matcher: "Read|Edit|Write|MultiEdit"
 *
 * Bloquea leer/editar archivos de secretos o privados (Regla 4).
 * Entrada: JSON por stdin con `tool_input.file_path` (o `path`/`notebook_path`).
 *
 * Salida: exit 0 => permitir | exit 2 => bloquear.
 *
 * Reglas:
 *  - `.env` y variantes (`.env.local`, `.env.production`, ...) excepto las
 *    plantillas permitidas (`.env.example`, `.env.sample`, `.env.template`, `.env.dist`).
 *  - Claves/certificados: `.pem`, `.key`, `.p12`, `.pfx`, `.keystore`, `.jks`.
 *  - Credenciales: `service-account*` (cualquier extensión).
 *  - Nombres con SENSITIVE/SECRET (token, no subcadena), salvo el propio hook.
 *  - Contenido de `_docs/`.
 *  - Claves SSH privadas.
 */

const SECRET_TOKEN = /(^|[^a-z])(sensitive|secret)([^a-z]|$)/i;

// Archivos permitidos dentro de la familia .env
const ENV_ALLOWED = /^\.env\.(example|sample|template|dist)$/i;

// Extensiones de claves/certificados
const KEY_EXT = /\.(pem|key|p12|pfx|keystore|jks)$/i;

// Único archivo del harness que contiene "secret" en el nombre pero no es un secreto.
const HARNESS_SELF = 'guard-secret-files.js';

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

function basename(p) {
  const parts = toPosix(p).split('/');
  return parts[parts.length - 1] || '';
}

function evaluate(input) {
  const ti = (input && input.tool_input) || {};
  const raw = ti.file_path || ti.path || ti.notebook_path || '';
  if (!raw) return { decision: 'allow' };

  const norm = toPosix(raw);
  const lower = norm.toLowerCase();
  const base = basename(norm);
  const baseLower = base.toLowerCase();

  // 1) .env y variantes (salvo plantillas permitidas)
  if (/^\.env($|\.)/i.test(base) && !ENV_ALLOWED.test(base)) {
    return deny('env', 'Archivo .env (o variante) protegido. Usa .env.example.', raw);
  }

  // 2) Claves y certificados
  if (KEY_EXT.test(base)) {
    return deny('key-file', 'Clave/certificado privado protegido.', raw);
  }

  // 3) Credenciales de service account (cualquier extensión)
  if (/service-account/i.test(base)) {
    return deny('service-account', 'Credenciales de service account protegidas.', raw);
  }

  // 4) Nombres con SENSITIVE / SECRET como token (salvo el propio hook)
  if (base !== HARNESS_SELF && SECRET_TOKEN.test(baseLower)) {
    return deny('secret-name', 'Archivo marcado como SENSITIVE/SECRET.', raw);
  }

  // 5) Carpeta _docs/ (no afecta a docs/ ni a documentación pública)
  if (/(^|\/)_docs(\/|$)/.test(lower)) {
    return deny('_docs', 'El contenido de _docs/ es privado.', raw);
  }

  // 6) Claves SSH privadas
  if (/(^|\/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)$/.test(baseLower) || /(^|\/)\.ssh\//.test(lower)) {
    return deny('ssh-key', 'Claves SSH privadas protegidas.', raw);
  }

  return { decision: 'allow' };
}

function deny(rule, reason, path) {
  return { decision: 'deny', rule, reason, path };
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
        `[guard-secret-files] BLOQUEADO (${result.rule}): ${result.reason}\n` +
          `Archivo: ${result.path}\n` +
          `Los secretos y archivos privados no se leen, editan ni muestran (Regla 4).\n`
      );
      process.exit(2);
    }
    process.exit(0);
  });
}

if (require.main === module) main();

module.exports = { evaluate };
