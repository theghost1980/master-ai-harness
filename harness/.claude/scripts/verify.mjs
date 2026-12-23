import { spawn, spawnSync } from 'child_process';
import fs from 'fs';
import { createRequire } from 'module';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Ejecuta los comandos de verificación declarados en PROJECT.md y muestra solo
 * lo necesario: una línea por comando, y el final del log de los que fallan.
 * Verificar cuesta así pocos tokens, también en Modo Ahorro.
 *
 *   node .claude/scripts/verify.mjs            verificación rápida
 *   node .claude/scripts/verify.mjs completa   verificación completa
 *
 * Salida: 0 = verificado | 1 = algo falló | 2 = no se pudo verificar.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const { evaluate } = createRequire(import.meta.url)('../hooks/guard-bash.js');

const LEVELS = ['rapida', 'completa'];
const TAIL_LINES = 40;
const TIMEOUT_MS = Number(process.env.HARNESS_VERIFY_TIMEOUT_MS) || 10 * 60 * 1000;

const withoutAccents = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Comandos entre comillas invertidas en la línea "Verificación <nivel>" de PROJECT.md. */
function declaredCommands(level) {
  const file = path.join(root, 'PROJECT.md');
  if (!fs.existsSync(file)) return [];
  const line = fs.readFileSync(file, 'utf8').split(/\r?\n/).find((l) => withoutAccents(l).includes(`verificacion ${level}:`));
  return line ? [...line.matchAll(/`([^`]+)`/g)].map((m) => m[1].trim()) : [];
}

function killTree(child) {
  if (process.platform === 'win32') spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F']);
  else process.kill(-child.pid, 'SIGKILL');
}

function run(command, logFile) {
  return new Promise((resolve) => {
    const log = fs.openSync(logFile, 'w');
    const child = spawn(command, {
      cwd: root,
      shell: true,
      detached: process.platform !== 'win32', // grupo propio, para poder cortar todo el árbol
      stdio: ['ignore', log, log],
      env: { ...process.env, CI: '1', NO_COLOR: '1' }, // sin modo watch ni colores
    });
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killTree(child);
    }, TIMEOUT_MS);
    const finish = (status) => {
      clearTimeout(timer);
      fs.closeSync(log);
      resolve(timedOut ? 'tiempo agotado' : status);
    };
    child.on('error', (error) => finish(error.message));
    child.on('exit', (code) => finish(code === 0 ? null : `exit ${code}`));
  });
}

function tail(logFile) {
  const text = fs.readFileSync(logFile, 'utf8').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  const omitted = lines.length - TAIL_LINES;
  return (omitted > 0 ? [`... (${omitted} líneas más en el log)`] : []).concat(lines.slice(-TAIL_LINES)).join('\n');
}

async function main() {
  const level = withoutAccents(process.argv[2] || 'rapida');
  if (!LEVELS.includes(level)) {
    console.log(`SIN VERIFICAR: nivel desconocido "${process.argv[2]}". Usa: ${LEVELS.join(' | ')}`);
    return 2;
  }
  const commands = declaredCommands(level);
  if (commands.length === 0) {
    console.log(`SIN VERIFICAR: PROJECT.md no declara comandos en "Verificación ${level}". Pídeselos al Human Dev.`);
    return 2;
  }
  // Los lanza este script, no el agente: pasan por el mismo guardarraíl.
  for (const command of commands) {
    const verdict = evaluate({ tool_name: 'Bash', tool_input: { command } }, { cwd: root });
    if (verdict.decision !== 'allow') {
      console.log(`SIN VERIFICAR: "${command}" no es un comando de verificación. ${verdict.reason}`);
      return 2;
    }
  }

  const logDir = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-verify-'));
  let failures = 0;
  for (const [index, command] of commands.entries()) {
    const logFile = path.join(logDir, `${index + 1}.log`);
    const start = Date.now();
    const failure = await run(command, logFile);
    const seconds = ((Date.now() - start) / 1000).toFixed(1);
    if (failure === null) {
      console.log(`OK     ${command} (${seconds}s)`);
    } else {
      failures++;
      console.log(`FALLA  ${command} (${failure}, ${seconds}s)\n${tail(logFile)}\nLog: ${logFile}`);
    }
  }
  if (failures === 0) fs.rmSync(logDir, { recursive: true, force: true });
  const passed = commands.length - failures;
  console.log(`${failures ? 'NO VERIFICADO' : 'VERIFICADO'} (${level}): ${passed}/${commands.length} comandos`);
  if (!failures && level === 'rapida') {
    console.log('Si el cambio toca autenticación, permisos, dinero, migraciones o borrado de datos, no basta: ejecuta "completa".');
  }
  return failures ? 1 : 0;
}

process.exitCode = await main();
