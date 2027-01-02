import { describe, expect, it } from 'vitest';
import fs from 'fs';
import path from 'path';

const SRC = path.resolve(import.meta.dirname, '../../src');
/** Modules too large for the browser. */
const SERVER_ONLY = [
  'server/catalog/products-1000.ts',
  'domains/catalog/fixtures/products.fixture.ts',
  'domains/catalog/fixtures/seller-offers.fixture.ts',
].map((p) => path.join(SRC, p));

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

function resolve(from: string, spec: string): string | undefined {
  if (!spec.startsWith('@/') && !spec.startsWith('.')) return undefined;
  const base = spec.startsWith('@/')
    ? path.join(SRC, spec.slice(2))
    : path.resolve(path.dirname(from), spec);
  return [`${base}.ts`, `${base}.tsx`, path.join(base, 'index.ts'), base].find(
    (file) => fs.existsSync(file) && fs.statSync(file).isFile()
  );
}

/** Runtime imports only: `import type` and `export type` are erased. */
function imports(file: string): string[] {
  const source = fs.readFileSync(file, 'utf-8');
  const pattern = /^\s*(?:import|export)(?!\s+type\b)(?:[^'";]*?\sfrom)?\s*['"]([^'"]+)['"]/gm;
  return [...source.matchAll(pattern)]
    .map((match) => resolve(file, match[1]!))
    .filter((resolved): resolved is string => Boolean(resolved));
}

describe('Client bundle boundaries', () => {
  it('no client component can reach the full catalog', () => {
    const entries = walk(SRC).filter((file) =>
      /^(?:\s|\/\*[\s\S]*?\*\/|\/\/.*\n)*['"]use client['"]/.test(fs.readFileSync(file, 'utf-8'))
    );
    const cameFrom = new Map<string, string | null>(entries.map((file) => [file, null]));
    const queue = [...entries];
    const leaks: string[] = [];

    for (let i = 0; i < queue.length; i++) {
      const file = queue[i]!;
      if (SERVER_ONLY.includes(file)) {
        const chain: string[] = [];
        for (let at: string | null = file; at; at = cameFrom.get(at) ?? null) {
          chain.unshift(path.relative(SRC, at));
        }
        leaks.push(chain.join(' -> '));
        continue;
      }
      for (const next of imports(file)) {
        if (!cameFrom.has(next)) {
          cameFrom.set(next, file);
          queue.push(next);
        }
      }
    }

    expect(entries.length).toBeGreaterThan(20);
    expect(leaks).toEqual([]);
  });
});
