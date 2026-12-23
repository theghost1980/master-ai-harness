'use strict';

/**
 * Analizador ligero de líneas de comando (Bash y PowerShell).
 *
 * Separa la línea en comandos simples respetando comillas, escapes, comentarios,
 * redirecciones, heredocs y sustituciones `$(...)`. Así los hooks distinguen
 * "ejecutar git push" de "buscar o escribir el texto git push".
 *
 * No es un shell completo: no expande variables, alias ni comodines.
 */

const HEREDOC_DELIMITER = /^(-?)[ \t]*(?:'([^']*)'|"([^"]*)"|\\?([^\s;&|<>()'"]+))/;

/**
 * @param {string} source línea de comando
 * @param {'bash'|'powershell'} dialect
 * @param {string} [closeWith] detiene el análisis al cerrar este delimitador
 * @returns {{segments: {words: string[], redirects: {op: string, target: string}[], stdin: string}[], incomplete: boolean}}
 *   `incomplete` indica comillas, paréntesis o heredocs sin cerrar.
 */
function parseCommands(source, dialect, closeWith) {
  const src = String(source);
  const isPowerShell = dialect === 'powershell';
  const escapeChar = isPowerShell ? '`' : '\\';
  const segments = [];
  const pendingHeredocs = [];
  let incomplete = false;
  let i = 0;

  function readSingleQuoted() {
    let text = '';
    i++;
    while (i < src.length) {
      if (src[i] === "'") {
        if (isPowerShell && src[i + 1] === "'") {
          text += "'";
          i += 2;
          continue;
        }
        i++;
        return text;
      }
      text += src[i++];
    }
    incomplete = true;
    return text;
  }

  function readDoubleQuoted() {
    let text = '';
    i++;
    while (i < src.length) {
      const c = src[i];
      if (c === '"') {
        if (isPowerShell && src[i + 1] === '"') {
          text += '"';
          i += 2;
          continue;
        }
        i++;
        return text;
      }
      if (c === escapeChar && i + 1 < src.length) {
        const next = src[i + 1];
        if (!isPowerShell && !'"\\$`\n'.includes(next)) text += c;
        if (next !== '\n') text += next;
        i += 2;
      } else if (c === '$' && src[i + 1] === '(') {
        i += 2;
        readList(')');
        text += '$()';
      } else if (c === '`') {
        i++;
        readList('`');
        text += '$()';
      } else {
        text += c;
        i++;
      }
    }
    incomplete = true;
    return text;
  }

  /** PowerShell: @'...'@ y @"..."@ */
  function readHereString() {
    const quote = src[i + 1];
    const end = src.indexOf(`\n${quote}@`, i);
    if (end === -1) {
      incomplete = true;
      const rest = src.slice(i + 2);
      i = src.length;
      return rest;
    }
    const text = src.slice(i + 2, end);
    i = end + 3;
    if (quote === '"') collectSubstitutions(text);
    return text;
  }

  function collectSubstitutions(text) {
    let at = text.indexOf('$(');
    while (at !== -1) {
      segments.push(...parseCommands(text.slice(at + 2), dialect, ')').segments);
      at = text.indexOf('$(', at + 2);
    }
  }

  function readHeredocBodies() {
    while (pendingHeredocs.length) {
      const doc = pendingHeredocs.shift();
      let body = '';
      let closed = false;
      while (i < src.length) {
        let eol = src.indexOf('\n', i);
        if (eol === -1) eol = src.length;
        const line = src.slice(i, eol).replace(/\r$/, '');
        i = Math.min(eol + 1, src.length);
        if ((doc.stripTabs ? line.replace(/^\t+/, '') : line) === doc.delimiter) {
          closed = true;
          break;
        }
        body += line + '\n';
      }
      if (!closed) incomplete = true;
      doc.segment.stdin += body;
      if (doc.expands) collectSubstitutions(body);
    }
  }

  function readList(close) {
    let segment = { words: [], redirects: [], stdin: '' };
    let word = null;
    let redirectOp = null;

    const append = (text) => {
      word = (word === null ? '' : word) + text;
    };
    const endWord = () => {
      if (word === null) return;
      if (redirectOp === '<<<') segment.stdin += word + '\n';
      else if (redirectOp) segment.redirects.push({ op: redirectOp, target: word });
      else segment.words.push(word);
      redirectOp = null;
      word = null;
    };
    const endSegment = () => {
      endWord();
      redirectOp = null;
      if (segment.words.length || segment.redirects.length) segments.push(segment);
      segment = { words: [], redirects: [], stdin: '' };
    };
    const startRedirect = (op) => {
      // El descriptor de `2>archivo` no es un argumento.
      if (word !== null && /^\d$/.test(word)) word = null;
      endWord();
      redirectOp = op;
    };

    while (i < src.length) {
      const c = src[i];
      const next = src[i + 1];

      if (close && c === close) {
        endSegment();
        i++;
        return;
      }
      if (c === '\n') {
        endSegment();
        i++;
        readHeredocBodies();
      } else if (/\s/.test(c)) {
        endWord();
        i++;
      } else if (c === '#' && word === null) {
        while (i < src.length && src[i] !== '\n') i++;
      } else if (c === escapeChar) {
        if (next === undefined) append(c);
        else if (next === '\r' && src[i + 2] === '\n') i++;
        else if (next !== '\n') append(next);
        i += 2;
      } else if (c === "'") {
        append(readSingleQuoted());
      } else if (c === '"') {
        append(readDoubleQuoted());
      } else if (isPowerShell && c === '@' && word === null && (next === "'" || next === '"')) {
        append(readHereString());
      } else if (c === '`') {
        i++;
        readList('`');
        append('$()');
      } else if (c === '$' && next === '(') {
        i += 2;
        readList(')');
        append('$()');
      } else if (c === '$' && next === '{') {
        const end = src.indexOf('}', i);
        const stop = end === -1 ? src.length : end + 1;
        append(src.slice(i, stop));
        i = stop;
      } else if ((c === '<' || c === '>') && next === '(') {
        i += 2;
        readList(')');
        append('()');
      } else if (!isPowerShell && src.startsWith('<<<', i)) {
        startRedirect('<<<');
        i += 3;
      } else if (!isPowerShell && src.startsWith('<<', i)) {
        const m = src.slice(i + 2).match(HEREDOC_DELIMITER);
        startRedirect(null);
        i += 2;
        if (m) {
          i += m[0].length;
          const quoted = m[2] !== undefined || m[3] !== undefined || m[0].includes('\\');
          const delimiter = [m[2], m[3], m[4]].find((d) => d !== undefined);
          pendingHeredocs.push({ delimiter, stripTabs: m[1] === '-', expands: !quoted, segment });
        }
      } else if (c === '<' || c === '>' || (c === '&' && next === '>')) {
        const op = src.slice(i).match(/^(&>>|&>|>>|>\||<>|>|<)/)[0];
        startRedirect(op);
        i += op.length;
        const duplicated = src.slice(i).match(/^&(\d|-)/); // 2>&1, >&2
        if (duplicated) {
          i += duplicated[0].length;
          redirectOp = null;
        } else if (src[i] === '&') {
          i++;
        }
      } else if (c === ';' || c === '|' || c === '&' || c === ')') {
        endSegment();
        i++;
      } else if (c === '(') {
        i++;
        readList(')');
        if (word !== null || isPowerShell) append('()');
      } else if (isPowerShell && (c === '{' || c === '}')) {
        endSegment();
        i++;
      } else {
        append(c);
        i++;
      }
    }
    endSegment();
    if (close) incomplete = true;
  }

  readList(closeWith);
  if (pendingHeredocs.length) incomplete = true;
  return { segments, incomplete };
}

module.exports = { parseCommands };
