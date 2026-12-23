#!/usr/bin/env node
'use strict';

/**
 * Revisión previa al commit (la llama .githooks/pre-commit).
 *
 * Mira solo el NOMBRE de los archivos en staging, con el mismo criterio que los
 * hooks de la IA: no detecta una clave pegada dentro de un archivo normal.
 * Las rutas prohibidas de PROJECT.md no cuentan: que la IA no pueda leerlas no
 * significa que el equipo no pueda versionarlas.
 */

const { spawnSync } = require('child_process');
const { classifyProtectedPath } = require('./protected-paths');

const res = spawnSync('git', ['diff', '--cached', '--name-only', '--diff-filter=d', '-z'], {
  encoding: 'utf8',
  maxBuffer: 64 * 1024 * 1024,
});
if (res.status !== 0) {
  console.error(`[pre-commit] No se pudo leer el staging: ${res.stderr || res.error}`);
  process.exit(1);
}

const found = res.stdout.split('\0').filter(Boolean).map((file) => ({ file, hit: classifyProtectedPath(file) })).filter((f) => f.hit);
if (found.length) {
  console.error('[pre-commit] Commit detenido: hay archivos privados en staging.');
  for (const { file, hit } of found) console.error(`  - ${file}: ${hit.reason}`);
  console.error('Sácalos con: git restore --staged <archivo> (o git rm --cached <archivo> si ya estaba versionado).');
  console.error('Si es una plantilla sin valores reales, nómbrala con .example. Si es un falso positivo, lo decide el Human Dev.');
  process.exit(1);
}
