'use strict';

/**
 * Contrato con Claude Code, común a los hooks PreToolUse:
 *  - permitir  => exit 0 sin salida (sigue el flujo normal de permisos).
 *  - preguntar => exit 0 con JSON `permissionDecision: "ask"` (decide el Human Dev).
 *  - bloquear  => exit 2 con el motivo en stderr.
 *
 * Ante una entrada ilegible o un error interno se BLOQUEA: un guardarraíl roto
 * no debe comportarse como si no existiera.
 */
function runHook(name, evaluate) {
  let raw = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', (chunk) => (raw += chunk));
  process.stdin.on('end', () => {
    let result;
    try {
      result = evaluate(JSON.parse(raw));
    } catch (error) {
      result = { decision: 'deny', rule: 'hook-error', reason: `No se pudo evaluar la acción: ${error.message}` };
    }

    if (result.decision === 'ask') {
      const output = {
        hookSpecificOutput: {
          hookEventName: 'PreToolUse',
          permissionDecision: 'ask',
          permissionDecisionReason: `[${name}] ${result.reason} (${result.rule})`,
        },
      };
      process.stdout.write(JSON.stringify(output));
    } else if (result.decision === 'deny') {
      process.stderr.write(
        `[${name}] BLOQUEADO (${result.rule}): ${result.reason}\n` +
          'No busques otra forma de hacerlo: explica al Human Dev qué necesitas y por qué. Si procede, lo ejecutará por su cuenta.\n'
      );
      process.exitCode = 2;
    }
  });
}

module.exports = { runHook };
