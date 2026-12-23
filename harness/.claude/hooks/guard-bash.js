#!/usr/bin/env node
'use strict';

/**
 * PreToolUse hook — matcher: "Bash|PowerShell"
 *
 * Analiza la línea de comando (shell-parse.js) y decide por comando real, no por
 * texto: `git push` se evalúa; `grep "git push"` no.
 *
 *  - deny: contradicción de package manager, secretos, volcado de entorno,
 *    saltarse hooks, historial/deploy/SQL destructivos, borrados peligrosos.
 *  - ask:  acciones legítimas que decide el Human Dev (commit, push, publicar,
 *    descartar cambios, borrar carpetas que no son artefactos de build).
 *
 * LÍMITE: reduce accidentes, no es un sandbox. Un script propio o una ruta
 * construida en tiempo de ejecución pueden eludirlo. El aislamiento real lo dan
 * los permisos del sistema, el sandbox del cliente y la protección de rama/CI.
 */

const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseCommands } = require('./shell-parse');
const { classifyProtectedPath, isGuardrailPath, toPosix } = require('./protected-paths');
const { runHook } = require('./hook-io');

const MAX_DEPTH = 5;

const deny = (rule, reason) => ({ decision: 'deny', rule, reason });
const ask = (rule, reason) => ({ decision: 'ask', rule, reason });

// ---------------------------------------------------------------- Package manager

const ALL_PMS = ['pnpm', 'npm', 'yarn', 'bun'];
const LOCKFILES = {
  'pnpm-lock.yaml': 'pnpm',
  'package-lock.json': 'npm',
  'yarn.lock': 'yarn',
  'bun.lock': 'bun',
  'bun.lockb': 'bun',
};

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

/**
 * Package manager oficial: PROJECT.md manda; si no lo declara, el lockfile.
 * Devuelve `null` si no hay evidencia (no se inventa una contradicción).
 */
function getDeclaredPackageManager(cwd) {
  const dirs = projectDirs(cwd);
  for (const dir of dirs) {
    const file = path.join(dir, 'PROJECT.md');
    if (!fs.existsSync(file)) continue;
    const line = fs.readFileSync(file, 'utf8').match(/Package Manager[^\r\n]*/i);
    const pm = line && line[0].match(/\b(pnpm|npm|yarn|bun)\b/i);
    if (pm) return { pm: pm[1].toLowerCase(), source: 'PROJECT.md' };
  }
  for (const dir of dirs) {
    const lock = Object.keys(LOCKFILES).find((name) => fs.existsSync(path.join(dir, name)));
    if (lock) return { pm: LOCKFILES[lock], source: lock };
  }
  return null;
}

// ---------------------------------------------------------------- Utilidades

const TEXT_COMMANDS = new Set(['echo', 'printf', 'write-host', 'write-output', ':', 'true']);
const SEARCH_COMMANDS = new Set(['grep', 'egrep', 'fgrep', 'rg', 'ag', 'select-string', 'sls']);
// Su primer argumento es un patrón o programa, no un archivo.
const PATTERN_FIRST = new Set([...SEARCH_COMMANDS, 'sed', 'awk', 'gawk', 'jq', 'yq']);
// Nombran archivos sin mostrar su contenido.
const NAME_ONLY = new Set(['ls', 'dir', 'get-childitem', 'gci', 'stat', 'test', '[', '[[', 'test-path', 'touch', 'mkdir', 'find', 'ssh']);
const REMOVE_COMMANDS = new Set(['rm', 'remove-item', 'ri', 'rd', 'rmdir', 'del', 'erase', 'rimraf']);
const WRITE_COMMANDS = new Set([...REMOVE_COMMANDS, 'cp', 'mv', 'tee', 'truncate', 'copy-item', 'move-item', 'set-content', 'add-content', 'out-file']);
const DB_CLIENTS = new Set(['psql', 'mysql', 'mariadb', 'sqlite3', 'sqlcmd', 'duckdb', 'turso']);
const SHELLS = new Set(['bash', 'sh', 'zsh', 'dash', 'ksh']);
const INTERPRETERS = new Set(['node', 'python', 'python3', 'py', 'ruby', 'perl', 'deno', 'bun', 'tsx']);
const RUNNERS = new Set(['npx', 'bunx', 'pnpx']);
const RESERVED = new Set(['if', 'then', 'else', 'elif', 'do', 'while', 'until', '!', '{', '}', 'fi', 'done']);
// Prefijos que ejecutan otro comando -> opciones suyas que consumen un valor.
const WRAPPERS = {
  sudo: ['-u', '-g'], doas: ['-u'], time: [], nohup: [], command: [], builtin: [], exec: ['-a'],
  nice: ['-n'], timeout: ['-s', '-k'], setsid: [], stdbuf: [], corepack: [], 'cross-env': [],
  xargs: ['-I', '-n', '-P', '-d', '-L', '-a', '-s', '-E'], env: ['-u', '-C'],
};

const ASSIGNMENT = /^[A-Za-z_]\w*\+?=/;
const SQL_DESTRUCTIVE = /\bDROP\s+(TABLE|DATABASE|SCHEMA|COLUMN|VIEW|INDEX)\b|\bTRUNCATE\s+(TABLE\s+)?["`\w]|\bDELETE\s+FROM\b/i;

const commandName = (word) => toPosix(word).split('/').pop().replace(/\.(exe|cmd|bat|ps1)$/i, '').toLowerCase();
const firstPositional = (args) => args.find((a) => !a.startsWith('-'));
/** Opción corta (también agrupada: `-fd`) presente en los argumentos. */
const hasShort = (args, letter) => args.some((a) => /^-[A-Za-z]+$/.test(a) && a.includes(letter));

/** Quita asignaciones, palabras reservadas y prefijos hasta llegar al comando real. */
function unwrap(words) {
  let rest = words.slice();
  const assignments = [];
  const wrappers = [];
  while (rest.length) {
    if (ASSIGNMENT.test(rest[0])) {
      assignments.push(rest.shift());
      continue;
    }
    if (RESERVED.has(rest[0])) {
      rest.shift();
      continue;
    }
    if (/^\$[\w:]+$/.test(rest[0]) && rest[1] === '=') { // PowerShell: $x = comando
      rest = rest.slice(2);
      continue;
    }
    const name = commandName(rest[0]);
    if (!Object.hasOwn(WRAPPERS, name)) break;
    if (name === 'command' && /^-[vV]$/.test(rest[1] || '')) return { words: [], assignments, wrappers };
    wrappers.push(name);
    rest.shift();
    while (rest.length && rest[0].startsWith('-')) {
      const option = rest.shift();
      if (WRAPPERS[name].includes(option)) rest.shift();
    }
    if (name === 'timeout') rest.shift(); // duración
  }
  return { words: rest, assignments, wrappers };
}

// ---------------------------------------------------------------- Secretos

/** Argumentos de un comando que podrían exponer el contenido de un archivo. */
function fileArguments(name, args, ctx) {
  if (TEXT_COMMANDS.has(name) && !ctx.hasXargs) return [];
  if (NAME_ONLY.has(name) && !ctx.hasXargs && !args.some((a) => /^-(exec|execdir|ok)$/.test(a))) return [];

  if (name === 'git') {
    const { sub, rest } = splitGit(args);
    if (['check-ignore', 'ls-files', 'status'].includes(sub)) return [];
    if (sub === 'rm' && rest.includes('--cached')) return [];
    if (sub === 'log' && !rest.some((a) => /^(-p|-u|--patch)$/.test(a))) return [];
  }

  const isMessageTool = name === 'git' || name === 'gh';
  let patternPending = PATTERN_FIRST.has(name);
  const files = [];
  for (let k = 0; k < args.length; k++) {
    const arg = args[k];
    if (/^--?(env-file(-if-exists)?|exclude(-dir)?|ignore(-path|-file)?)(=|$)/i.test(arg)) {
      if (!arg.includes('=')) k++; // usa o excluye el archivo; no lo muestra
      continue;
    }
    if (isMessageTool && /^(-[a-zA-Z]*m|--message|--title|--body|-t|-b)$/.test(arg)) {
      k++;
      continue;
    }
    if (patternPending && /^(-e|--regexp|-Pattern)$/i.test(arg)) {
      patternPending = false;
      k++;
      continue;
    }
    if (patternPending && !arg.startsWith('-')) {
      patternPending = false;
      continue;
    }
    files.push(arg);
  }
  return files;
}

function classifyArgument(arg) {
  if (/^https?:\/\//i.test(arg)) return null;
  for (const item of arg.split(',')) {
    // `HEAD:.env`, `file=@.env`, `-Path:.env` -> .env
    const candidate = item.split(/[=@]|:(?![\\/])/).pop();
    const hit = classifyProtectedPath(candidate);
    // `-e API_SECRET` es un nombre de variable, no un archivo.
    if (hit && !(hit.rule === 'secret-name' && !/[./\\]/.test(candidate))) return { ...hit, path: candidate };
  }
  return null;
}

function checkSecrets(name, args, segment, ctx) {
  for (const { target } of segment.redirects) {
    const hit = classifyArgument(target);
    if (hit) return deny('env-read-terminal', `${hit.reason} Archivo: ${hit.path}`);
  }
  const files = fileArguments(name, args, ctx);
  const hits = files.map(classifyArgument);
  const found = hits.find(Boolean);
  if (!found) return null;

  // `cp .env.example .env`: no expone nada, pero puede pisar un .env existente.
  const isCopy = ['cp', 'copy-item', 'copy'].includes(name);
  if (isCopy && found.rule === 'env' && hits.filter(Boolean).length === 1 && hits[hits.length - 1]) {
    return ask('env-create', `Crea o sobrescribe ${found.path}. Confirma que no exista uno con valores reales.`);
  }
  return deny('env-read-terminal', `${found.reason} Archivo: ${found.path}`);
}

function checkEnvDump(name, args, unwrapped) {
  const reason = 'Prohibido volcar variables de entorno completas (Regla 4).';
  if (!name) return unwrapped.wrappers.includes('env') ? deny('env-dump', reason) : null;
  if (name === 'printenv') return deny('env-dump', reason);
  if (name === 'set' && args.length === 0) return deny('env-dump', reason);
  if (['export', 'declare', 'typeset'].includes(name) && args.every((a) => /^-[xp]+$/.test(a))) return deny('env-dump', reason);
  if (args.some((a) => /^env:[\\/]?\*?$/i.test(a)) && !TEXT_COMMANDS.has(name)) return deny('env-dump', reason);
  return null;
}

/** Código en línea: `node -e "..."`, `python - <<EOF`. */
function checkInlineCode(name, args, segment) {
  if (!INTERPRETERS.has(name)) return null;
  const flag = args.findIndex((a) => /^(-e|-p|-pe|-c|--eval|--print|eval)$/.test(a));
  const code = (flag === -1 ? '' : args.slice(flag + 1).join(' ')) + '\n' + segment.stdin;
  if (/(^|['"`/\\\s])\.env(?!\.(example|sample|template|dist)\b)(['"`.]|$)/m.test(code)) {
    return deny('env-read-terminal', 'El código en línea accede a un archivo .env real (Regla 4).');
  }
  if (/^\s*process\.env\s*$/m.test(code) || /\(\s*(process\.env|os\.environ)\s*[,)]/.test(code)) {
    return deny('env-dump', 'El código en línea vuelca variables de entorno completas (Regla 4).');
  }
  return null;
}

// ---------------------------------------------------------------- Git / GitHub

/** Separa opciones globales (`-C dir`, `-c clave=valor`) del subcomando. */
function splitGit(args) {
  const config = [];
  let k = 0;
  while (k < args.length && args[k].startsWith('-')) {
    if (args[k] === '-c') config.push(args[k + 1] || '');
    k += ['-c', '-C', '--git-dir', '--work-tree', '--namespace', '--exec-path'].includes(args[k]) ? 2 : 1;
  }
  return { sub: args[k] || '', rest: args.slice(k + 1), config };
}

/** `git commit -n` / `-nm msg` equivalen a --no-verify. */
function commitSkipsHooks(args) {
  for (let k = 0; k < args.length; k++) {
    if (args[k] === '--') return false;
    if (/^(--message|--file|--author|--date)$/.test(args[k])) k++;
    if (!/^-[A-Za-z]/.test(args[k] || '')) continue;
    for (const letter of args[k].slice(1)) {
      if (letter === 'n') return true;
      if ('mFCct'.includes(letter)) {
        if (args[k].endsWith(letter)) k++;
        break;
      }
      if ('Su'.includes(letter)) break;
    }
  }
  return false;
}

function checkGit(args) {
  const { sub, rest, config } = splitGit(args);
  const has = (...flags) => rest.some((a) => flags.includes(a));
  const noVerify = deny('no-verify', 'Prohibido saltarse los hooks de git (Regla 4).');

  if (config.some((c) => /^core\.hookspath=/i.test(c))) return noVerify;
  if (sub !== 'grep' && rest.some((a) => /^--no-v(e(r(i(fy?)?)?)?)?$/.test(a))) return noVerify;

  switch (sub) {
    case 'commit':
      return commitSkipsHooks(rest) ? noVerify : ask('git-commit', 'Commit: requiere tu autorización (Regla 5).');
    case 'push':
      if (
        hasShort(rest, 'f') || hasShort(rest, 'd') ||
        rest.some((a) => /^(--force.*|--mirror|--delete|--prune|\+.+|:.+)$/.test(a))
      ) {
        return deny('git-destructive', 'Push que reescribe o borra ramas remotas (Regla 5).');
      }
      return ask('git-push', 'Push al remoto: requiere tu autorización (Regla 5).');
    case 'reset':
      if (has('--hard')) return deny('git-destructive', 'git reset --hard descarta trabajo sin recuperación (Regla 5).');
      return has('--merge', '--keep') ? ask('git-discard', 'Puede descartar cambios locales.') : null;
    case 'clean':
      if (has('--dry-run') || hasShort(rest, 'n')) return null;
      return hasShort(rest, 'f') || has('--force')
        ? deny('git-destructive', 'git clean -f borra archivos sin versionar (Regla 5).')
        : null;
    case 'branch': {
      const forced = hasShort(rest, 'D') || ((hasShort(rest, 'd') || has('--delete')) && (hasShort(rest, 'f') || has('--force')));
      return forced ? deny('git-destructive', 'Borrado forzado de rama (Regla 5).') : null;
    }
    case 'filter-branch':
    case 'filter-repo':
      return deny('git-history-rewrite', 'Reescritura del historial de git (Regla 5).');
    case 'rebase':
      return has('--abort', '--quit', '--show-current-patch')
        ? null
        : deny('git-history-rewrite', 'Reescritura del historial de git (Regla 5).');
    case 'checkout':
      return has('--', '.', '--force') || hasShort(rest, 'f') ? ask('git-discard', 'Puede descartar cambios locales.') : null;
    case 'switch':
      return has('--force', '--discard-changes') || hasShort(rest, 'f') ? ask('git-discard', 'Descarta cambios locales.') : null;
    case 'restore': {
      const onlyIndex = (has('--staged') || hasShort(rest, 'S')) && !(has('--worktree') || hasShort(rest, 'W'));
      return onlyIndex ? null : ask('git-discard', 'Descarta cambios locales.');
    }
    case 'stash':
      return has('clear', 'drop') ? ask('git-discard', 'Elimina cambios guardados en stash.') : null;
    case 'config':
      return rest.some((a) => /^core\.hookspath$/i.test(a)) ? ask('git-hooks', 'Consulta o cambia qué hooks de git se ejecutan.') : null;
    default:
      return null;
  }
}

const GH_ASK = {
  pr: ['create', 'merge', 'close'],
  repo: ['create', 'delete', 'archive', 'rename', 'edit'],
  release: ['create', 'delete', 'edit', 'upload'],
  secret: ['set', 'delete'],
  variable: ['set', 'delete'],
  workflow: ['run', 'enable', 'disable'],
};

function checkGh(args) {
  const [area, action] = args.filter((a) => !a.startsWith('-'));
  if (GH_ASK[area] && GH_ASK[area].includes(action)) {
    return ask('gh-remote', `gh ${area} ${action} modifica el repositorio remoto.`);
  }
  if (area === 'api') {
    const method = args.join(' ').match(/(?:-X|--method)[ =]?([A-Za-z]+)/);
    const sendsBody = args.some((a) => /^(-f|-F|--field|--raw-field|--input)(=|$)/.test(a));
    if (method ? method[1].toUpperCase() !== 'GET' : sendsBody) {
      return ask('gh-remote', 'gh api con escritura sobre GitHub.');
    }
  }
  return null;
}

// ---------------------------------------------------------------- Deploy, DB y publicación

// Herramienta -> subcomandos (o "sub acción") bloqueados.
const DEPLOY = {
  netlify: /^(deploy|env|link|unlink)\b/,
  terraform: /^(apply|destroy)\b/,
  pulumi: /^(up|destroy)\b/,
  kubectl: /^(apply|delete|replace|scale|rollout)\b/,
  helm: /^(install|upgrade|uninstall|delete|rollback)\b/,
  docker: /^push\b/,
  aws: /^(deploy|cloudformation)\b/,
  fly: /^deploy\b/,
  flyctl: /^deploy\b/,
  railway: /^up\b/,
  firebase: /^deploy\b/,
  wrangler: /^(deploy|publish)\b/,
  gcloud: /^(app|run) deploy\b/,
  heroku: /./,
  serverless: /^(deploy|remove)\b/,
  sam: /^deploy\b/,
  eas: /^submit\b/,
};
// `vercel` sin subcomando (o con una carpeta) despliega: solo se permite lo inocuo.
const VERCEL_SAFE = /^(whoami|ls|list|inspect|logs|dev|build|help)$/;

const DB_RESET = {
  supabase: /^db reset\b/,
  prisma: /^(migrate reset\b|db push\b.*--(force-reset|accept-data-loss)\b)/,
  'drizzle-kit': /^drop\b/,
  dropdb: /./,
};

const PLATFORM_TOOLS = new Set(['vercel', ...Object.keys(DEPLOY), ...Object.keys(DB_RESET), 'rimraf']);

function checkPlatform(name, args) {
  const line = args.join(' ');
  const positionals = args.filter((a) => !a.startsWith('-')).join(' ');
  if (args.some((a) => /^(--help|--version|-h)$/.test(a))) return null;

  if (DB_RESET[name] && DB_RESET[name].test(line)) {
    return deny('db-destructive', 'Reinicia o borra la base de datos (Regla 5).');
  }
  const deploys =
    name === 'vercel'
      ? args.some((a) => /^--(prod|prebuilt)$/.test(a)) || !VERCEL_SAFE.test(firstPositional(args) || '')
      : DEPLOY[name] && DEPLOY[name].test(positionals);
  if (deploys) {
    return deny('deploy-platform', 'Despliegue o gestión de infraestructura por CLI: lo ejecuta el Human Dev (Regla 5).');
  }
  if (name === 'supabase' && /^(db push|functions deploy)\b/.test(positionals)) {
    return ask('deploy-platform', 'Aplica cambios en el proyecto remoto de Supabase.');
  }
  return null;
}

function checkSql(name, args, segment, ctx) {
  const isJustText = TEXT_COMMANDS.has(name) || SEARCH_COMMANDS.has(name) || ['cat', 'git', 'gh', 'truncate'].includes(name);
  if (isJustText && !ctx.hasDbClient) return null;
  const text = [name, ...args].join(' ') + '\n' + segment.stdin;
  return SQL_DESTRUCTIVE.test(text) ? deny('db-destructive', 'SQL destructivo sobre la base de datos (Regla 5).') : null;
}

// ---------------------------------------------------------------- Borrados

const BUILD_ARTIFACTS = new Set([
  'node_modules', '.next', '.nuxt', '.svelte-kit', '.turbo', '.cache', '.parcel-cache', '.vite', 'dist', 'build',
  'out', 'coverage', 'tmp', 'temp', '__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache',
  'test-results', 'playwright-report',
]);
const SYSTEM_DIR = /^(\/(etc|usr|bin|sbin|lib|lib64|boot|sys|proc|dev|opt|root|system|library)|[a-z]:\/(windows|program files( \(x86\))?|programdata))(\/|$)/;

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

/** Igual que `resolvePath`, en minúsculas y sin barra final: solo para comparar. */
function toAbsolute(target, cwd) {
  return resolvePath(target, cwd).toLowerCase().replace(/\/+$/, '') || '/';
}

/** `projectCwd` es la carpeta de la sesión; `cwd`, la vigente tras los `cd` del comando. */
function classifyRemoval(target, { cwd, projectCwd }) {
  const withoutGlob = target.replace(/(^|[\\/])(\*|\.\*|\*\.\*)$/, '$1') || '.';
  const abs = toAbsolute(withoutGlob, cwd);
  const roots = [toAbsolute('.', cwd), toAbsolute('.', projectCwd)];
  const home = toAbsolute('~', cwd);
  const isAncestor = (dir) => dir === abs || dir.startsWith(abs === '/' ? '/' : `${abs}/`);
  const depth = abs.split('/').filter(Boolean).length - (/^[a-z]:/.test(abs) ? 1 : 0);

  if (depth <= 1 || roots.some(isAncestor) || isAncestor(home) || SYSTEM_DIR.test(abs) || /\/\.git(\/|$)/.test(abs)) {
    return deny('rm-destructive', `Borrado recursivo sobre una ruta crítica: ${target}`);
  }
  if (!/[$%]/.test(target)) {
    const insideArtifact = roots.some(
      (root) => abs.startsWith(`${root}/`) && abs.slice(root.length + 1).split('/').some((part) => BUILD_ARTIFACTS.has(part))
    );
    if (insideArtifact) return null;
  }
  return ask('rm-recursive', `Borrado recursivo de ${target}: no es un artefacto de build conocido.`);
}

function checkRemoval(name, args, unwrapped, ctx) {
  if (!REMOVE_COMMANDS.has(name)) return null;
  const recursive =
    name === 'rimraf' ||
    args.some((a) => /^(--recursive|-r(e(c(u(r(se?)?)?)?)?)?|\/s)$/i.test(a)) ||
    (name === 'rm' && args.some((a) => /^-[a-z]{1,5}$/i.test(a) && /r/i.test(a) && !/^-force$/i.test(a)));
  if (!recursive) return null;

  const targets = [];
  for (let k = 0; k < args.length; k++) {
    if (/^-(ErrorAction|ea|Include|Exclude|Filter)$/i.test(args[k])) k++;
    else if (!/^-/.test(args[k]) && !/^\/[a-z]$/i.test(args[k])) targets.push(...args[k].split(',').filter(Boolean));
  }
  if (targets.length === 0) {
    // `... | xargs rm -rf`, `gci | Remove-Item -Recurse`: objetivo desconocido.
    return unwrapped.wrappers.includes('xargs') || ctx.isPipeline
      ? ask('rm-recursive', 'Borrado recursivo cuyo objetivo se decide en tiempo de ejecución.')
      : null;
  }
  return worst(targets.map((t) => classifyRemoval(t, ctx)));
}

// ---------------------------------------------------------------- Evaluación

function worst(results) {
  const found = results.filter(Boolean);
  return found.find((r) => r.decision === 'deny') || found.find((r) => r.decision === 'ask') || null;
}

function checkPackageManager(name, args, ctx) {
  if (!ALL_PMS.includes(name)) return null;
  const isVersionQuery = args.length === 1 && /^(-v|--version)$/.test(args[0]);
  if (!isVersionQuery && !ctx.cwdUnknown) {
    if (ctx.declaredPm === undefined) ctx.declaredPm = getDeclaredPackageManager(ctx.cwd);
    if (ctx.declaredPm && ctx.declaredPm.pm !== name) {
      return deny(
        'package-manager',
        `${ctx.declaredPm.source} define "${ctx.declaredPm.pm}" como package manager, pero se intentó ejecutar "${name}". Detente y consulta al Human Dev.`
      );
    }
  }
  return firstPositional(args) === 'publish' || /^npm publish\b/.test(args.join(' '))
    ? ask('publish', 'Publica el paquete en un registro.')
    : null;
}

/** Comando que ejecuta un runner: `npx vercel`, `pnpm --filter web exec prisma ...`. */
function nestedToolCommand(name, args) {
  if (!RUNNERS.has(name) && !ALL_PMS.includes(name)) return null;
  const sub = firstPositional(args);
  if (!RUNNERS.has(name) && /^(add|install|i|ci|remove|rm|uninstall|update|up|why|info|view|run|publish)$/.test(sub || '')) return null;
  const at = args.findIndex((a) => PLATFORM_TOOLS.has(commandName(a).replace(/@.*$/, '')));
  return at === -1 ? null : [args[at].replace(/@.*$/, ''), ...args.slice(at + 1)];
}

/** Texto que otro intérprete ejecutará como comando. */
function nestedShellSource(name, args, segment) {
  if (SHELLS.has(name)) {
    const flag = args.findIndex((a) => /^-[a-z]*c$/.test(a));
    if (flag !== -1) return { source: args[flag + 1] || '', dialect: 'bash' };
    return segment.stdin ? { source: segment.stdin, dialect: 'bash' } : null;
  }
  if (name === 'eval') return { source: args.join(' '), dialect: 'bash' };
  if (name === 'powershell' || name === 'pwsh') {
    const flag = args.findIndex((a) => /^-c(ommand)?$/i.test(a));
    if (flag !== -1) return { source: args.slice(flag + 1).join(' '), dialect: 'powershell' };
    const isBare = args.length && !args.some((a) => /^-f(ile)?$/i.test(a));
    return isBare ? { source: args.filter((a) => !a.startsWith('-')).join(' '), dialect: 'powershell' } : null;
  }
  if (name === 'iex' || name === 'invoke-expression') return { source: args.join(' '), dialect: 'powershell' };
  if (name === 'cmd') {
    const flag = args.findIndex((a) => /^\/[ck]$/i.test(a));
    return flag === -1 ? null : { source: args.slice(flag + 1).join(' '), dialect: 'powershell' };
  }
  return null;
}

function evaluateSegment(segment, ctx, depth) {
  const unwrapped = unwrap(segment.words);
  const name = unwrapped.words.length ? commandName(unwrapped.words[0]) : '';
  const args = unwrapped.words.slice(1);
  const results = [];
  const recurse = (words) => evaluateSegment({ words, redirects: [], stdin: '' }, ctx, depth + 1);

  if (depth > MAX_DEPTH) return ask('too-complex', 'Comando demasiado anidado para analizarlo.');

  if (unwrapped.assignments.some((a) => /^HUSKY=0$/.test(a)) || (name !== 'git' && !TEXT_COMMANDS.has(name) && !SEARCH_COMMANDS.has(name) && args.includes('--no-verify'))) {
    results.push(deny('no-verify', 'Prohibido saltarse los hooks (Regla 4).'));
  }
  results.push(checkEnvDump(name, args, unwrapped));
  results.push(checkSecrets(name, unwrapped.words.length === 1 ? unwrapped.words : args, segment, ctx));
  results.push(checkInlineCode(name, args, segment));
  results.push(checkPackageManager(name, args, ctx));
  results.push(checkSql(name, args, segment, ctx));
  results.push(checkRemoval(name, args, unwrapped, ctx));
  results.push(checkPlatform(name, args));
  if (name === 'git') results.push(checkGit(args));
  if (name === 'gh') results.push(checkGh(args));

  if (name === 'chmod' && args.some((a) => /^(0?777|a\+rwx)$/.test(a))) {
    results.push(deny('chmod-777', 'chmod 777 abre permisos de forma insegura.'));
  }
  if (/^(mkfs(\.\w+)?|fdisk|diskpart|format-volume)$/.test(name) || (name === 'dd' && args.some((a) => /^(if|of)=/.test(a)))) {
    results.push(deny('disk-destructive', 'Operación destructiva sobre disco.'));
  }

  const writesTo = segment.redirects.filter((r) => r.op !== '<').map((r) => r.target);
  if (WRITE_COMMANDS.has(name) || (name === 'sed' && args.some((a) => /^(-i|--in-place)/.test(a)))) writesTo.push(...args);
  if (writesTo.some(isGuardrailPath)) {
    results.push(ask('guardrail-edit', 'Modifica los guardarraíles del harness (.claude/hooks, scripts o settings).'));
  }

  if (name === 'find') {
    if (args.includes('-delete')) results.push(ask('rm-recursive', 'find -delete borra todo lo que coincida.'));
    const at = args.findIndex((a) => /^-(exec|execdir|ok)$/.test(a));
    if (at !== -1) {
      const command = args.slice(at + 1).filter((a) => a !== ';' && a !== '+');
      results.push(recurse(command));
      if (commandName(command[0] || '') === 'rm') results.push(ask('rm-recursive', 'find -exec rm borra todo lo que coincida.'));
    }
  }
  if (name === 'start-process') {
    const words = args.filter((a) => !/^-(FilePath|ArgumentList|Args|Wait|NoNewWindow|PassThru)$/i.test(a));
    results.push(recurse(words.flatMap((a) => a.split(',')).filter(Boolean)));
  }

  const tool = nestedToolCommand(name, args);
  if (tool) results.push(recurse(tool));
  const nested = nestedShellSource(name, args, segment);
  if (nested) results.push(evaluateSource(nested.source, nested.dialect, ctx, depth + 1));

  return worst(results);
}

/** Sigue los `cd` del comando: lo que viene después se evalúa en esa carpeta. */
function trackDirectory(segment, ctx) {
  const { words } = unwrap(segment.words);
  const name = words.length ? commandName(words[0]) : '';
  if (name === 'popd' || name === 'pop-location') {
    ctx.cwdUnknown = true;
    return;
  }
  if (!['cd', 'chdir', 'pushd', 'set-location', 'sl', 'push-location'].includes(name)) return;
  const args = words.slice(1).filter((a) => !/^(-(Path|LiteralPath|P|L)|--|\/d)$/i.test(a));
  const next = resolvePath(args[0] || '~', ctx.cwd);
  ctx.declaredPm = undefined;
  ctx.cwdUnknown = args[0] === '-' || /[$%]/.test(next); // `cd "$DIR"`: no se puede saber
  if (!ctx.cwdUnknown) ctx.cwd = next;
}

function evaluateSource(source, dialect, { cwd, projectCwd }, depth) {
  if (depth > MAX_DEPTH) return ask('too-complex', 'Comando demasiado anidado para analizarlo.');
  const { segments, incomplete } = parseCommands(source, dialect);
  const heads = segments.map((s) => s.words.map(commandName));
  const ctx = {
    cwd,
    projectCwd,
    cwdUnknown: false,
    declaredPm: undefined, // se resuelve solo si hace falta
    isPipeline: segments.length > 1,
    hasXargs: heads.some((words) => words.includes('xargs')),
    hasDbClient: heads.some((words) => words.some((w) => DB_CLIENTS.has(w))),
  };
  const result = worst(
    segments.map((segment) => {
      const decision = evaluateSegment(segment, ctx, depth);
      trackDirectory(segment, ctx);
      return decision;
    })
  );
  if (!result && incomplete) return ask('unparsed', 'No se pudo analizar el comando (comillas o bloques sin cerrar).');
  return result;
}

function evaluate(input, options) {
  const toolInput = input.tool_input || {};
  if (!toolInput.command) return { decision: 'allow' };
  const cwd = (options && options.cwd) || input.cwd || process.cwd();
  const dialect = input.tool_name === 'PowerShell' ? 'powershell' : 'bash';
  return evaluateSource(toolInput.command, dialect, { cwd, projectCwd: cwd }, 0) || { decision: 'allow' };
}

if (require.main === module) runHook('guard-bash', evaluate);

module.exports = { evaluate, getDeclaredPackageManager };
