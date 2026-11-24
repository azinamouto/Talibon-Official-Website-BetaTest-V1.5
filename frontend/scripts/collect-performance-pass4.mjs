import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import assert from 'node:assert/strict';
const evidenceRoot = 'docs/r2/evidence/performance-20261124-pass4';
const files = [];
const walk = directory => {
  for (const name of fs.readdirSync(directory)) {
    const file = path.join(directory, name);
    if (fs.statSync(file).isDirectory()) walk(file); else files.push(file);
  }
};
walk(evidenceRoot);
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const recordFiles = files.filter(file => /(?:baseline|after)-(?:frontend|cold|memory|delivery|navigation-probes|navigation-analysis|first-navigation-analysis|analysis|retention)\.json$/.test(file) || ['portrait-asset.json', 'object-retainer-paths.json'].includes(path.basename(file)));
const records = recordFiles.filter(file => /\/(queue-final-[^/]+|font-final-[^/]+|first-navigation-traces|minimal-snapshots|react-scopes)\//.test(file.replaceAll('\\', '/'))
  || file.replaceAll('\\', '/').endsWith('/final-memory/baseline-memory.json') || ['portrait-asset.json', 'object-retainer-paths.json'].includes(path.basename(file)))
  .map(file => ({ file: path.relative(evidenceRoot, file).replaceAll('\\', '/'), data: read(file) }));
const lookup = file => records.find(r => r.file === file).data;
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const fontBytes = fs.readFileSync('frontend/public/fonts/google-fonts.css');
const checks = read(evidenceRoot + '/queue-final-checks.json');
assert.ok(checks.every(check => check.exitCode === 0 || check.verifiedRerun?.exitCode === 0), 'Final checks must pass before collection');
const browserLog = fs.readFileSync(evidenceRoot + '/queue-final-browser.log', 'utf8').replace(/\x1b\[[0-9;]*m/g, '');
const browserPassed = Number(browserLog.match(/(\d+) passed/)?.[1]) + (checks.at(-1).verifiedRerun?.passed || 0);
assert.ok(browserPassed > 0, 'Recorded browser summary required');
const summarize = values => {
  const s = [...values].sort((a, b) => a - b);
  return { n: s.length, p50: s[Math.ceil(s.length * .5) - 1], p95: s[Math.ceil(s.length * .95) - 1], min: s[0], max: s.at(-1) };
};
const memorySummary = r => ({ startBytes: r.checkpoints[0].heapBytes.at(-1), endBytes: r.checkpoints.at(-1).heapBytes.at(-1),
  growthBytes: r.growthBytes, checkpointHeapBytes: summarize(r.checkpoints.map(c => c.heapBytes.at(-1))),
  last500NetBytes: r.checkpoints.at(-1).heapBytes.at(-1) - r.checkpoints.find(c => c.cycle === 500).heapBytes.at(-1),
  domNodes: summarize(r.checkpoints.map(c => c.dom.nodes)), listeners: summarize(r.checkpoints.map(c => c.dom.jsEventListeners)),
  maximumGcSpreadBytes: Math.max(...r.checkpoints.map(c => Math.max(...c.heapBytes) - Math.min(...c.heapBytes))) });
const m = {
  schemaVersion: 4,
  branch: 'perf/talgov-r21-20261123',
  baselineSha: '60656ee0444da5b413434a9fa9019eefb8c9f7ba',
  finalSha: 'Commit containing this report; see final handoff.',
  measuredAt: new Date().toISOString(), evidenceRoot,
  builds: { baseline: 'frontend/node_modules/.cache/performance-20261124-pass4-baseline/dist', after: 'frontend/node_modules/.cache/performance-20261124-pass4-queue' },
  finalSource: 'Avoid redundant closed-menu state dispatches on pathname changes; preserve reopening and query-only navigation. Local same-image WebP portrait and identical font-face stylesheet. No memoization retained.',
  assetOnlyBuild: 'frontend/node_modules/.cache/performance-20261124-pass4-font',
  portraitOnlyBuild: 'frontend/node_modules/.cache/performance-20261124-pass4-portrait',
  memoOnlyBuild: 'frontend/node_modules/.cache/performance-20261124-pass4-memo/dist',
  rejectedCombinedBuild: 'frontend/node_modules/.cache/performance-20261124-pass4-combined/dist',
  conditions: {
    node: process.version, browser: '158.0.4370.33', cpuSlowdown: 4,
    timing: 'Configured throughput 209715.2 bytes/s (1.6*1024*1024/8; approximately 1.68 decimal Mbps), 150 ms latency; fixture delay 120 ms. 390x844 cold, 1280x900 warm, DPR 1. Gzip local HTML/JS/CSS/SVG. Browser network emulation is not an independently validated aggregate/media bandwidth shaper.',
    timingCache: 'Fresh browser contexts; routing disables HTTP caching. Warm imported modules and five warmup cycles. 300 ms focus dwell excluded. Readiness is DOM content, not animation completion or presented pixels.',
    finalCold: 'Two opposite-order equivalent pairs, five fresh contexts per version/pair, 20 s observation after navigation commit; real public images/fonts/video allowed, map iframe blocked, foreign TalGov APIs prohibited. Real-asset failures/pending media remain explicit.',
    finalNavigation: 'Queue+font+portrait candidate: two opposite-order equivalent pairs, 40 warm samples each, untraced v2 probes; foreign assets blocked in warm timing runs. Prior font-only and rejected-combined numbers are historical, never relabeled as current. Version 2 clears native resource timing buffer before each navigation and requires a current matching request.',
    liveNavigation: 'Complementary two opposite-order40-sample desktop pairs with existing public assets allowed. Same throttling, route sequence, fixtures, warmups and excluded intent dwell. After five warmups, await currently requested document.fonts.ready without requesting extra faces. Start/end font status and full public delivery receipts recorded. Media may be pending/canceled on route exit; map excluded. Do not pool with blocked-asset timing or claim real-device/hosted performance.',
    memory: 'Two opposite-order separate raw-CDP Edge profile pairs; no Network/Debugger, Playwright, observers, allocation tracking or per-navigation CDP evaluation. 25 warmups then 1000 cycles in batches of100;450ms settled wait, three forced GCs.4x CPU, no network emulation; foreign assets DNS blocked. Native resource buffer unchanged. Both final versions use durable out-of-page checkpoints and300s Runtime.evaluate watchdog; each route keeps30s deadline. Separate500-cycle snapshot diagnostics use saved baseline and current candidate. The earlier font-only transport failure and fresh retry are historical, not current-source results.',
    environmentControl: 'No owned heavy build/test jobs concurrent with benchmarks. Uncontrolled OS activity, thermal/frequency effects and external origin variability were not independently isolated.',
    quantiles: 'Nearest rank. Five-sample cold p95 is maximum; small samples do not establish field tails or confidence intervals. Heap checkpoints are time ordered, not independent repetitions.',
    experimentalDifferences: 'Memo-only first navigation pair used version 1 probes: its readiness/event timing is valid, but saturated resource buffer yields stale request details, excluded by offline analysis. Reverse memo confirmation and final pairs use corrected version 2. First memo asset pair excluded NCDA; subsequent real-asset blocks include NCDA. Compare within blocks, never pool them as identical conditions.',
  },
  bundles: { baseline: lookup('queue-final-assets/pair-1/baseline-cold.json').bundle, after: lookup('queue-final-assets/pair-1/after-cold.json').bundle },
  finalComparisons: {
    cold: ['pair-1', 'pair-2'].map(pair => ({ pair, order: pair === 'pair-1' ? ['baseline', 'after'] : ['after', 'baseline'],
      versions: Object.fromEntries(['baseline', 'after'].map(label => {
        const r = lookup('queue-final-assets/' + pair + '/' + label + '-cold.json');
        return [label, { lcpMs: r.cold.lcpMs, longTaskMs: r.cold.longTaskMs, cls: r.cold.cls }];
      })) })),
    navigation: ['pair-1', 'pair-2'].map(pair => ({ pair, order: pair === 'pair-1' ? ['baseline', 'after'] : ['after', 'baseline'],
      versions: Object.fromEntries(['baseline', 'after'].map(label => {
        const r = lookup('queue-final-navigation/' + pair + '/' + label + '-frontend.json');
        return [label, { dispatchToContentMs: r.navigation.warmMs, inputToContentMs: r.detailedNavigation.warmInputToReadyMs,
          eventsMs: r.navigation.interactionDurationMs, apiRequests: r.navigation.apiRequests, staleRequests: r.staleRequests }];
      })) })),
    liveNavigation: ['pair-1', 'pair-2'].map(pair => ({ pair, order: pair === 'pair-1' ? ['baseline', 'after'] : ['after', 'baseline'],
      versions: Object.fromEntries(['baseline', 'after'].map(label => {
        const r = lookup('queue-final-live-navigation/' + pair + '/' + label + '-frontend.json');
        return [label, { dispatchToContentMs: r.navigation.warmMs, inputToContentMs: r.detailedNavigation.warmInputToReadyMs,
          eventsMs: r.navigation.interactionDurationMs, apiRequests: r.navigation.apiRequests, staleRequests: r.staleRequests,
          warmAssetState: r.liveDelivery.warmAssetState }];
      })) })),
    memory: Object.fromEntries(['baseline', 'after'].map(label => [label, memorySummary(lookup('queue-final-memory/' + label + '-memory.json'))])),
    memoryRepeat: Object.fromEntries(['baseline', 'after'].map(label => [label, memorySummary(lookup('queue-final-memory-repeat-retry/' + label + '-memory.json'))])),
  },
  asset: { file: 'frontend/public/images/carlos-p-garcia.webp', sha256: hash(fs.readFileSync('frontend/public/images/carlos-p-garcia.webp')), ...lookup('portrait-asset.json') },
  fontStylesheet: { file: 'frontend/public/fonts/google-fonts.css', ...read(evidenceRoot + '/font-css.json'),
    compression: { raw: fontBytes.length, gzip: gzipSync(fontBytes).length, brotli: brotliCompressSync(fontBytes).length } },
  historicalComparisons: recordFiles.filter(file => /\/(final-assets|final-navigation|portrait-only-assets|portrait-only-navigation)\//.test(file.replaceAll('\\', '/')) && /-(cold|frontend)\.json$/.test(file))
    .map(file => { const r = read(file); return { file: path.relative(evidenceRoot, file).replaceAll('\\', '/'), diagnostics: r.diagnostics,
      cold: r.cold?.samples.length ? { lcpMs: r.cold.lcpMs, lcpSamplesMs: r.cold.samples.map(s => s.lcp), longTaskMs: r.cold.longTaskMs, longTaskSamplesMs: r.cold.samples.map(s => s.longTasks.reduce((a, b) => a + b, 0)) } : null,
      navigation: r.navigation ? { warmMs: r.navigation.warmMs, samplesMs: r.navigation.samplesMs, inputToReadyMs: r.detailedNavigation?.warmInputToReadyMs,
        inputSamplesMs: r.detailedNavigation?.samples.slice(12).map(s => s.inputToReadyMs), eventDurationMs: r.navigation.interactionDurationMs } : null }; }),
  failedMemoryAttempt: read(evidenceRoot + '/memory-first-attempt-failure.json'),
  failedQueueMemoryRepeat: read(evidenceRoot + '/queue-final-memory-repeat/after-failure.json'),
  classification: {
    final: ['queue-final-assets', 'queue-final-navigation', 'queue-final-memory', 'queue-final-memory-repeat-retry'],
    unqualifiedQueueMemoryRepeat: 'queue-final-memory-repeat: transport closed before first100-cycle checkpoint; never a completed comparison',
    complementaryLive: 'queue-final-live-navigation: settled-font desktop fixture runs; not complete real-device/mobile/hosted qualification',
    historicalAssetOnly: ['font-final-assets', 'font-final-navigation', 'font-final-memory-retry'],
    unqualifiedMemoryAttempt: 'font-final-memory contains no completed report; see failedMemoryAttempt and its preserved log.',
    baselineMemory: 'queue-final-memory/baseline-memory.json',
    diagnostic: ['queue-final-cold-traces', 'queue-final-matched-cold-traces', 'queue-final-warm-traces', 'queue-final-snapshots', 'font-final-cold-traces', 'font-final-warm-traces', 'first-navigation-traces', 'minimal-snapshots', 'react-scopes', 'object-retainer-paths.json'],
    rejected: { memo: 'Reverted: lower React diagnostic scopes did not produce consistent production navigation-tail benefits.', combined: 'final-assets and final-navigation contain the rejected memo+portrait trial; not current source.' },
    portraitOnly: 'portrait-only-* contain the earlier image-only trial; not current source.',
    firstNavigation: 'Saved baseline and font-only candidate diagnostic; not final queue source. Interrupted combined first-navigation stage produced no qualified report.',
  },
  validation: {
    typeAndLint: { passed: true, command: 'npm run lint (tsc --noEmit; repository has no separate frontend ESLint command)' },
    build: { passed: true, flags: '--manifest --sourcemap', existingWarnings: ['large eager entry', 'mixed static/dynamic GovernmentServicesView import'] },
    react: { passed: 2, phase: 'Current queue candidate', files: ['navigation-close-lifecycle.test.tsx'], historicalCombinedPassed: 14, historicalFiles: ['navigation-clock-performance', 'performance-lifecycle', 'route-prefetch', 'homepage-sections'] },
    reactReceipt: read(evidenceRoot + '/queue-react-test-receipt.json'),
    checks,
    browser: { currentPassed: browserPassed, historicalCombinedPassed: 22, historicalPortraitOnlyPassed: 3, historicalFontOnlyPassed: 10, build: 'production Vite preview', files: ['optimization.spec.ts', 'route-performance.spec.ts'], finalCases: ['mobile menu pathname/back/reopen/close', 'image/language/keyboard Home', 'anonymous staff aliases', 'closed/retryable staff initialization', 'admin/editor workspace controls'], setupFailures: ['Diagnostic config imported TS inside node_modules: ERR_UNKNOWN_FILE_EXTENSION, no tests executed.', 'Web-server cwd defaulted to diagnostic config directory: MODULE_NOT_FOUND, no tests executed.'], applicationFailures: 0 },
    scrollCls: [{ width: 390, value: 0.005727634150176321 }, { width: 1280, value: 0.0071993986238235545 }],
    scope: 'Focused browser/React regression and production lab fixtures. No hosted/backend MFA, private-download, audit-write, CMS-publish integration suite or full release gate represented as rerun.',
  },
  limitations: [
    'Local laboratory evidence only; no hosted server/API latency, real-device qualification, field INP or total browser/GPU/media memory claim.',
    'Failed Wikimedia images, excluded map iframe and finite video observation prevent complete real-asset release qualification.',
    'No zero-growth/leak-free claim from finite forced-GC route-pair tests. Snapshot dominators are graph-model estimates and overlap.',
    'Historical pass 3 224 ms event lacks causal phase/ID evidence; new traces cannot identify that historical event retroactively.',
  ],
  records,
  artifactHashes: files.map(file => { const bytes = fs.readFileSync(file); return { file: path.relative(evidenceRoot, file).replaceAll('\\', '/'), bytes: bytes.length, sha256: hash(bytes) }; }),
};
fs.mkdirSync('docs/r2/performance-20261124-pass4', { recursive: true });
fs.writeFileSync('docs/r2/performance-20261124-pass4/measurements.json', JSON.stringify(m, null, 2) + '\n');
console.log(JSON.stringify({ records: records.length, hashes: m.artifactHashes.length }));
