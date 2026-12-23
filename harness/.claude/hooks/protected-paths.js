'use strict';

/**
 * Fuente única de "qué archivo es privado" para guard-bash y guard-secret-files.
 * (El nombre evita "secret" a propósito: `*SECRET*` está en .gitignore.)
 */

const os = require('os');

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

/** Archivos que definen los propios guardarraíles: cambiarlos exige confirmación. */
function isGuardrailPath(rawPath) {
  return /(^|\/)\.claude\/((hooks|scripts)(\/|$)|settings(\.local)?\.json$)/i.test(toPosix(rawPath));
}

module.exports = { classifyProtectedPath, isGuardrailPath, toPosix };
