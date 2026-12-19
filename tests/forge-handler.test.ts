import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const projectRoot = process.cwd();

// Exercise the emitted Forge entry point, where the deployed module interop failed.
execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', '-p', 'tsconfig.forge.json'], {
  cwd: projectRoot,
  stdio: 'pipe',
});

const compiledEntry = pathToFileURL(resolve(projectRoot, 'src/forge-build/index.js')).href;
const backend = await import(compiledEntry) as { handler?: unknown };

test('compiled Forge backend handler initializes through @forge/resolver', () => {
  assert.equal(typeof backend.handler, 'function');
});
