import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

/**
 * Comprueba que lo que el harness referencia existe y se carga de verdad.
 * Solo para el repo maestro. Uso: npm run test:refs
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const harness = path.join(root, 'harness');
const skillsDir = path.join(harness, '.claude/skills');
const workflowsDir = path.join(harness, '.agent/workflows');
const rulesDir = path.join(harness, '.agent/rules');

// Los crea cada proyecto a partir de la plantilla del repo maestro.
const INSTANTIATED = { 'PROJECT.md': 'PROJECT.template.md' };
// Comandos propios de Claude Code que la documentación puede nombrar.
const BUILTIN_COMMANDS = new Set(['review', 'context']);
const RULE_MAX_BYTES = 24000; // Antigravity trunca las reglas a partir de aquí

const errors = [];
const read = (file) => fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const markdownIn = (dir) => fs.readdirSync(dir).filter((f) => f.endsWith('.md'));

function frontmatter(text) {
  const block = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!block) return {};
  return Object.fromEntries([...block[1].matchAll(/^([\w-]+):\s*(.+)$/gm)].map((m) => [m[1], m[2]]));
}

// 1. Imports de CLAUDE.md
const claude = read(path.join(harness, 'CLAUDE.md'));
const imports = [...claude.matchAll(/^@(\S+)$/gm)].map((m) => m[1]);
for (const target of imports) {
  const file = INSTANTIATED[target] ? path.join(root, INSTANTIATED[target]) : path.join(harness, target);
  if (!fs.existsSync(file)) errors.push(`CLAUDE.md importa ${target}, que no existe`);
}

// 2. Reglas: importadas por Claude Code y activas en Antigravity
for (const name of markdownIn(rulesDir)) {
  const text = read(path.join(rulesDir, name));
  if (!imports.includes(`.agent/rules/${name}`)) errors.push(`CLAUDE.md no importa la regla ${name}`);
  if (frontmatter(text).trigger !== 'always_on') errors.push(`${name}: falta "trigger: always_on"`);
  if (Buffer.byteLength(text) > RULE_MAX_BYTES) errors.push(`${name}: supera ${RULE_MAX_BYTES} bytes`);
}

// 3. Skills válidas, y un comando por cada workflow
const skills = fs.readdirSync(skillsDir);
const exposedWorkflows = new Set();
for (const name of skills) {
  const text = read(path.join(skillsDir, name, 'SKILL.md'));
  const meta = frontmatter(text);
  if (meta.name !== name) errors.push(`skill ${name}: "name" no coincide con la carpeta`);
  if (!meta.description) errors.push(`skill ${name}: falta "description"`);
  if (BUILTIN_COMMANDS.has(name)) errors.push(`skill ${name}: choca con un comando de Claude Code`);
  for (const [, workflow] of text.matchAll(/\.agent\/workflows\/([\w-]+\.md)/g)) exposedWorkflows.add(workflow);
}
const workflows = markdownIn(workflowsDir);
for (const workflow of exposedWorkflows) {
  if (!workflows.includes(workflow)) errors.push(`una skill apunta a ${workflow}, que no existe`);
}
for (const workflow of workflows) {
  if (!exposedWorkflows.has(workflow)) errors.push(`${workflow} no tiene comando en .claude/skills/`);
}

// 4. Todo `/comando` citado existe
const documents = [
  ...['README.md', 'README.en.md', 'CONTRIBUTING.md', 'harness/CLAUDE.md'].map((f) => path.join(root, f)),
  ...markdownIn(rulesDir).map((f) => path.join(rulesDir, f)),
  ...workflows.map((f) => path.join(workflowsDir, f)),
  ...skills.map((s) => path.join(skillsDir, s, 'SKILL.md')),
];
for (const file of documents) {
  for (const [, command] of read(file).matchAll(/`\/([a-z][a-z-]*)`/g)) {
    if (!skills.includes(command) && !BUILTIN_COMMANDS.has(command)) {
      errors.push(`${path.relative(root, file)} cita /${command}, que no existe`);
    }
  }
}

// 5. La plantilla declara lo que leen verify.mjs y los hooks
const template = read(path.join(root, 'PROJECT.template.md'));
for (const field of ['Modo por defecto', 'Verificación rápida', 'Verificación completa', 'Rutas prohibidas para la IA']) {
  if (!template.includes(`**${field}:**`)) errors.push(`PROJECT.template.md no declara "${field}"`);
}

if (errors.length) {
  console.error(errors.map((e) => `FALTA  ${e}`).join('\n'));
  process.exit(1);
}
console.log(`Referencias OK: ${imports.length} imports, ${workflows.length} workflows, ${skills.length} skills`);
