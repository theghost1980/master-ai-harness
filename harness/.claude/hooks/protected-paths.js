'use strict';

/**
 * Fuente única de "qué archivo es privado" para guard-bash, guard-secret-files y check-staged.
 * (El nombre evita "secret" a propósito: `*SECRET*` está en .gitignore.)
 */

const fs = require('fs');
const os = require('os');
const path = require('path');

const TEMPLATE = /\.(example|sample|template|dist)(\.|$)/i;
const KEY_EXT = /\.(pem|key|p12|pfx|keystore|jks)$/i;
const DATA_EXT = /\.(json|ya?ml|toml|ini|conf|cfg|xml|csv|txt|properties)$/i;
const CREDENTIAL_FILE = /^(\.netrc|_netrc|\.pgpass|\.git-credentials)$/i;
const SSH_KEY = /^id_(rsa|dsa|ecdsa|ed25519)$/i;

// Marcador explícito del equipo: SECRET / SENSITIVE en mayúsculas, con cualquier extensión.
const MARKER = /(^|[^A-Za-z])(SENSITIVE|SECRETS?)([^A-Za-z]|$)/;
// En minúsculas o camelCase solo cuenta en archivos de datos: `secret-rotation.ts` es código.
const DATA_NAME = /(^|[^a-z])(sensitive|secrets?|credentials?)([^a-z]|$)|[a-z](Secrets?|Credentials?)([^a-z]|$)/;

// Expresiones de código que terminan en ".env" y no son archivos.
const ENV_EXPRESSION = /^(process|import\.meta)\.env$/;

const HARNESS_SELF = 'guard-secret-files.js';

function toPosix(p) {
  return String(p).replace(/\\/g, '/');
}

/** @returns {{rule: string, reason: string} | null} */
function classifyProtectedPath(rawPath) {
  const full = toPosix(rawPath).replace(/\/+$/, '');
  const base = full.split('/').pop();
  if (!base || base === HARNESS_SELF) return null;

  if (/(^|\/)_docs(\/|$)/i.test(full)) {
    return { rule: '_docs', reason: 'El contenido de _docs/ es privado.' };
  }
  if (SSH_KEY.test(base) || (/(^|\/)\.ssh\//i.test(full) && !/\.pub$/i.test(base))) {
    return { rule: 'ssh-key', reason: 'Claves SSH privadas protegidas.' };
  }
  if (TEMPLATE.test(base)) return null;

  if (/^\.env($|[.*?[]|rc$)/i.test(base) || (/\.env$/i.test(base) && !ENV_EXPRESSION.test(base))) {
    return { rule: 'env', reason: 'Archivo .env (o variante) protegido. Usa .env.example.' };
  }
  if (KEY_EXT.test(base)) {
    return { rule: 'key-file', reason: 'Clave/certificado privado protegido.' };
  }
  if (/service-account/i.test(base)) {
    return { rule: 'service-account', reason: 'Credenciales de service account protegidas.' };
  }
  const home = toPosix(os.homedir()).toLowerCase();
  const isHomeNpmrc = [`${home}/.npmrc`, '~/.npmrc', '$home/.npmrc'].includes(full.toLowerCase());
  if (CREDENTIAL_FILE.test(base) || /(^|\/)\.aws\/credentials$/i.test(full) || isHomeNpmrc) {
    return { rule: 'credentials', reason: 'Archivo de credenciales protegido.' };
  }
  if (MARKER.test(base) || (DATA_EXT.test(base) && DATA_NAME.test(base))) {
    return { rule: 'secret-name', reason: 'Archivo marcado como sensible o de credenciales.' };
  }
  return null;
}

/** Carpetas desde `cwd` hacia arriba, hasta la raíz del repositorio. */
function projectDirs(cwd) {
  const dirs = [];
  let dir = path.resolve(cwd);
  for (;;) {
    dirs.push(dir);
    const parent = path.dirname(dir);
    if (parent === dir || fs.existsSync(path.join(dir, '.git'))) return dirs;
    dir = parent;
  }
}

/** Ruta absoluta en formato posix, con `~`, `$HOME` y `$PWD` resueltos. */
function resolvePath(target, cwd) {
  let p = toPosix(target)
    .replace(/^~(?=\/|$)|^\$\{?HOME\}?(?=\/|$)|^\$env:USERPROFILE(?=\/|$)|^%USERPROFILE%(?=\/|$)/i, toPosix(os.homedir()))
    .replace(/^\$\{?PWD\}?(?=\/|$)/, toPosix(cwd));
  const base = toPosix(path.resolve(cwd));
  if (/^[a-z]:/i.test(base)) p = p.replace(/^\/([a-z])(?=\/|$)/i, '$1:'); // Git Bash: /c/x
  if (!/^([a-z]:|\/)/i.test(p)) p = `${base}/${p}`;
  return path.posix.normalize(p);
}

// ---------------------------------------------------------------- Rutas que declara el proyecto

const DECLARED_LINE = /\*\*Rutas prohibidas para la IA:\*\*([^\r\n]*)/i;
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wildcards = (text) => escapeRegExp(text).replace(/(\\\*){2}/g, '.*').replace(/\\\*/g, '[^/]*');

/** `datos/clientes/` -> esa carpeta; `*.xlsx` (sin barra) -> ese nombre en cualquier carpeta. */
function toMatcher(declared, root) {
  const clean = toPosix(declared).trim().replace(/^\/+/, '').replace(/\/(\*\*?)?$/, '');
  if (!clean || clean === '.') return null;
  const base = toPosix(path.resolve(root));
  const source =
    clean.includes('*') && !clean.includes('/')
      ? `${escapeRegExp(base)}/(.*/)?${wildcards(clean)}`
      : wildcards(resolvePath(clean, root));
  return new RegExp(`^${source}(/|$)`, 'i');
}

/** Rutas entre comillas invertidas de "Rutas prohibidas para la IA" en el PROJECT.md más cercano. */
function declaredPrivatePaths(cwd) {
  const file = projectDirs(cwd).map((dir) => path.join(dir, 'PROJECT.md')).find((f) => fs.existsSync(f));
  const line = file && fs.readFileSync(file, 'utf8').match(DECLARED_LINE);
  if (!line) return [];
  return [...line[1].matchAll(/`([^`]+)`/g)].map((m) => toMatcher(m[1], path.dirname(file))).filter(Boolean);
}

/** @returns {{rule: string, reason: string} | null} */
function classifyDeclaredPath(rawPath, cwd, matchers) {
  if (!matchers.length) return null;
  const full = resolvePath(rawPath, cwd);
  return matchers.some((m) => m.test(full))
    ? { rule: 'project-private', reason: 'Ruta prohibida para la IA según PROJECT.md: pide al Human Dev lo que necesites.' }
    : null;
}

/** Archivos que definen los propios guardarraíles: cambiarlos exige confirmación. */
function isGuardrailPath(rawPath) {
  return /(^|\/)(\.githooks(\/|$)|\.claude\/((hooks|scripts)(\/|$)|settings(\.local)?\.json$))/i.test(toPosix(rawPath));
}

module.exports = {
  classifyDeclaredPath,
  classifyProtectedPath,
  declaredPrivatePaths,
  isGuardrailPath,
  projectDirs,
  resolvePath,
  toPosix,
};
