#!/usr/bin/env node
/**
 * Bench regression checker.
 *
 * Usage:
 *   node scripts/check-bench-regression.js [--baseline <path>] [--results <path>]
 *
 * Reads bench-results.json (or --results path) and compares each benchmark's
 * mean duration against a baseline JSON file.  Exits with code 1 if any
 * benchmark has increased by more than 5% vs the baseline.
 *
 * To create / update the baseline:
 *   cp bench-results.json bench-baseline.json
 */

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const DEFAULT_RESULTS = resolve('bench-results.json');
const DEFAULT_BASELINE = resolve('bench-baseline.json');

// ---------------------------------------------------------------------------
// Parse CLI args
// ---------------------------------------------------------------------------

let resultsPath = DEFAULT_RESULTS;
let baselinePath = DEFAULT_BASELINE;

const args = process.argv.slice(2);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--results' && args[i + 1] !== undefined) {
    resultsPath = resolve(args[i + 1]);
    i++;
  } else if (args[i] === '--baseline' && args[i + 1] !== undefined) {
    baselinePath = resolve(args[i + 1]);
    i++;
  }
}

// ---------------------------------------------------------------------------
// Load files
// ---------------------------------------------------------------------------

if (!existsSync(resultsPath)) {
  console.error(`Results file not found: ${resultsPath}`);
  console.error('Run `npm run bench` first to generate bench-results.json');
  process.exit(1);
}

if (!existsSync(baselinePath)) {
  console.warn(`Baseline file not found: ${baselinePath}`);
  console.warn(
    'No regression check performed. Create one with: cp bench-results.json bench-baseline.json',
  );
  process.exit(0);
}

const results = JSON.parse(readFileSync(resultsPath, 'utf-8'));
const baseline = JSON.parse(readFileSync(baselinePath, 'utf-8'));

// ---------------------------------------------------------------------------
// Vitest bench JSON format helpers
// ---------------------------------------------------------------------------

/**
 * Extract a flat map of { benchName → mean_ns } from a vitest bench JSON.
 * The exact shape depends on the vitest version; we handle the common formats.
 */
function extractMeans(data) {
  const means = new Map();

  // Format: { testResults: [{ assertionResults: [{ title, stats: { mean } }] }] }
  const testResults = data?.testResults ?? data?.files ?? [];
  for (const file of testResults) {
    const assertions =
      file?.assertionResults ?? file?.tests ?? file?.children ?? [];
    for (const assertion of assertions) {
      const name = assertion?.fullName ?? assertion?.title ?? assertion?.name;
      const mean =
        assertion?.stats?.mean ??
        assertion?.result?.stats?.mean ??
        assertion?.duration;
      if (typeof name === 'string' && typeof mean === 'number') {
        means.set(name, mean);
      }
      // Recurse into suites
      const children = assertion?.children ?? assertion?.tests ?? [];
      for (const child of children) {
        const cName = child?.fullName ?? child?.title ?? child?.name;
        const cMean =
          child?.stats?.mean ?? child?.result?.stats?.mean ?? child?.duration;
        if (typeof cName === 'string' && typeof cMean === 'number') {
          means.set(cName, cMean);
        }
      }
    }
  }

  return means;
}

const resultMeans = extractMeans(results);
const baselineMeans = extractMeans(baseline);

if (resultMeans.size === 0) {
  console.warn('No benchmark data found in results file (format may differ).');
  console.warn('Skipping regression check.');
  process.exit(0);
}

// ---------------------------------------------------------------------------
// Compare
// ---------------------------------------------------------------------------

const THRESHOLD = 0.05; // 5%
let regressions = 0;

console.log('Benchmark regression check');
console.log('='.repeat(60));

for (const [name, currentMean] of resultMeans) {
  const baselineMean = baselineMeans.get(name);
  if (baselineMean === undefined) {
    console.log(`  [NEW] ${name}: ${currentMean.toFixed(3)} ns (no baseline)`);
    continue;
  }

  const delta = (currentMean - baselineMean) / baselineMean;
  const pct = (delta * 100).toFixed(1);
  const label = delta > THRESHOLD ? 'FAIL' : delta < 0 ? 'IMPROVED' : 'OK';

  console.log(
    `  [${label}] ${name}: ${currentMean.toFixed(3)} ns vs baseline ${baselineMean.toFixed(3)} ns (${pct}%)`,
  );

  if (delta > THRESHOLD) {
    regressions++;
  }
}

console.log('='.repeat(60));

if (regressions > 0) {
  console.error(
    `\n${regressions} benchmark(s) regressed by more than ${THRESHOLD * 100}%. See above.`,
  );
  process.exit(1);
} else {
  console.log('\nAll benchmarks within acceptable range.');
  process.exit(0);
}
