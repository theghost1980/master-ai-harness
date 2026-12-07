import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Suite de pruebas del Master AI Harness.
 * Ejecuta los hooks como subprocesos (igual que Claude Code) y valida
 * sus códigos de salida. Uso: node harness/.claude/hooks/test-hooks.mjs
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bashHook = path.join(__dirname, 'guard-bash.js');
const fileHook = path.join(__dirname, 'guard-secret-files.js');

// Preflight: ambos hooks deben existir. Si falta uno, suele ser que no está
// versionado (p. ej. excluido por .gitignore con core.ignorecase=true).
for (const hookFile of [bashHook, fileHook]) {
  if (!fs.existsSync(hookFile)) {
    console.error(
      `Falta el archivo del hook: ${hookFile}\n` +
        '¿No está versionado? Revisa con: git check-ignore -v <archivo>'
    );
    process.exit(1);
  }
}

// Proyecto temporal con PROJECT.md declarando pnpm.
const tmpPnpm = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-pnpm-'));
fs.writeFileSync(path.join(tmpPnpm, 'PROJECT.md'), '## 2. Stack\n- **Package Manager:** pnpm\n');

const tmpNpm = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-npm-'));
fs.writeFileSync(path.join(tmpNpm, 'PROJECT.md'), '## 2. Stack\n- **Package Manager:** npm\n');

// Sin PROJECT.md => el hook asume pnpm por defecto.
const tmpNoPm = fs.mkdtempSync(path.join(os.tmpdir(), 'harness-nopm-'));

function runHook(script, payload, cwd) {
  const res = spawnSync(process.execPath, [script], {
    input: JSON.stringify(payload),
    encoding: 'utf8',
    cwd: cwd || tmpPnpm,
  });
  return { code: res.status, stderr: res.stderr || '' };
}

const bash = (command, cwd) =>
  runHook(bashHook, { tool_name: 'Bash', tool_input: { command } }, cwd).code;
const file = (filePath) =>
  runHook(fileHook, { tool_name: 'Read', tool_input: { file_path: filePath } }, tmpPnpm).code;

let passed = 0;
let failed = 0;
function check(label, actual, expected) {
  if (actual === expected) {
    passed++;
    console.log(`  ok   ${label}`);
  } else {
    failed++;
    console.log(`  FAIL ${label} (esperado ${expected}, obtenido ${actual})`);
  }
}

console.log('guard-secret-files.js');
check('.env bloqueado', file('.env'), 2);
check('.env.local bloqueado', file('config/.env.local'), 2);
check('.env.production bloqueado', file('.env.production'), 2);
check('.env.example permitido', file('.env.example'), 0);
check('.env.sample permitido', file('.env.sample'), 0);
check('server.pem bloqueado', file('keys/server.pem'), 2);
check('client.key bloqueado', file('certs/client.key'), 2);
check('service-account.json bloqueado', file('service-account-prod.json'), 2);
check('SECRET-config.ts bloqueado', file('src/SECRET-config.ts'), 2);
check('app-SENSITIVE.json bloqueado', file('data/app-SENSITIVE.json'), 2);
check('_docs/notes.md bloqueado', file('_docs/notes.md'), 2);
check('docs/notes.md permitido', file('docs/notes.md'), 0);
check('id_rsa bloqueado', file('C:/Users/x/.ssh/id_rsa'), 2);
check('src/index.ts permitido', file('src/index.ts'), 0);
check('harness guard-secret-files.js permitido', file('.claude/hooks/guard-secret-files.js'), 0);

console.log('\nguard-bash.js — secretos y entorno');
check('cat .env bloqueado', bash('cat .env'), 2);
check('Get-Content .env.local bloqueado', bash('Get-Content .env.local'), 2);
check('cat .env.example permitido', bash('cat .env.example'), 0);
check('printenv bloqueado', bash('printenv'), 2);
check('--no-verify bloqueado', bash('git commit --no-verify -m x'), 2);

console.log('\nguard-bash.js — coherencia de package manager');
check('pnpm typecheck permitido', bash('pnpm typecheck'), 0);
check('npm install bloqueado (PROJECT.md=pnpm)', bash('npm install axios'), 2);
check('yarn add bloqueado (PROJECT.md=pnpm)', bash('yarn add lodash'), 2);
check('npx permitido', bash('npx tsc --noEmit'), 0);
check('npm install permitido (PROJECT.md=npm)', bash('npm install axios', tmpNpm), 0);
check('pnpm add bloqueado (PROJECT.md=npm)', bash('pnpm add axios', tmpNpm), 2);
check('sin PROJECT.md: npm bloqueado (default pnpm)', bash('npm install axios', tmpNoPm), 2);

console.log('\nguard-bash.js — git, DB y despliegues');
check('git status permitido', bash('git status'), 0);
check('git diff permitido', bash('git diff'), 0);
check('git log permitido', bash('git log'), 0);
check('git branch permitido', bash('git branch'), 0);
check('git fetch permitido', bash('git fetch'), 0);
check('git commit bloqueado', bash('git commit -m x'), 2);
check('git push bloqueado', bash('git push origin main'), 2);
check('git push --force bloqueado', bash('git push --force'), 2);
check('git reset --hard bloqueado', bash('git reset --hard HEAD~1'), 2);
check('git clean -fd bloqueado', bash('git clean -fd'), 2);
check('git branch -D bloqueado', bash('git branch -D feature'), 2);
check('supabase db reset bloqueado', bash('supabase db reset'), 2);
check('prisma migrate reset bloqueado', bash('prisma migrate reset'), 2);
check('drizzle-kit drop bloqueado', bash('drizzle-kit drop'), 2);
check('DROP TABLE bloqueado', bash('psql -c "DROP TABLE users"'), 2);
check('DELETE FROM bloqueado', bash('psql -c "DELETE FROM users"'), 2);
check('vercel deploy bloqueado', bash('vercel deploy'), 2);
check('vercel --prod bloqueado', bash('vercel --prod'), 2);
check('terraform apply bloqueado', bash('terraform apply'), 2);
check('docker push bloqueado', bash('docker push my/img'), 2);

console.log('\nguard-bash.js — limpieza (rm)');
check('rm -rf node_modules permitido', bash('rm -rf node_modules'), 0);
check('rm -rf .next permitido', bash('rm -rf .next'), 0);
check('rm -rf dist permitido', bash('rm -rf dist'), 0);
check('rm -fr build permitido', bash('rm -fr build'), 0);
check('rm -r -f coverage permitido', bash('rm -r -f coverage'), 0);
check('rm -rf / bloqueado', bash('rm -rf /'), 2);
check('rm -rf ~ bloqueado', bash('rm -rf ~'), 2);
check('rm -rf * bloqueado', bash('rm -rf *'), 2);
check('rm -rf . bloqueado', bash('rm -rf .'), 2);
check('rm -rf C:\\ bloqueado', bash('rm -rf C:\\'), 2);
check('rm build.log permitido', bash('rm build.log'), 0);

console.log(`\n${passed} passed, ${failed} failed`);

for (const dir of [tmpPnpm, tmpNpm, tmpNoPm]) {
  fs.rmSync(dir, { recursive: true, force: true });
}

process.exit(failed === 0 ? 0 : 1);
