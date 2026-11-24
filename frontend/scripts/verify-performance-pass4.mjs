// Run from repository root after generating the pass 4 measurements.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { gzipSync, brotliCompressSync } from 'node:zlib';
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
const m = read('docs/r2/performance-20261124-pass4/measurements.json');
assert.ok(!fs.readFileSync('docs/r2/PERFORMANCE_R21_PASS4_2026-11-24.md', 'utf8').includes('<!-- FINAL_'), 'Complete report');
const git = args => execFileSync('git', args, { encoding: 'utf8' }).trim();
assert.equal(git(['branch', '--show-current']), m.branch);
git(['merge-base', '--is-ancestor', m.baselineSha, 'HEAD']);
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
for (const artifact of m.artifactHashes) {
  const bytes = fs.readFileSync(path.join(m.evidenceRoot, artifact.file));
  assert.equal(bytes.length, artifact.bytes, artifact.file);
  assert.equal(hash(bytes), artifact.sha256, artifact.file);
}
assert.equal(hash(fs.readFileSync(m.asset.file)), m.asset.sha256, 'portrait asset');
const fontCss = fs.readFileSync(m.fontStylesheet.file, 'utf8');
assert.equal(hash(fontCss), m.fontStylesheet.sha256, 'font CSS');
assert.deepEqual([...fontCss.matchAll(/@font-face\s*\{([^}]+)\}/g)].map(match => match[1]), m.fontStylesheet.faces, 'Exact upstream font faces');
assert.deepEqual(m.fontStylesheet.compression, { raw: Buffer.byteLength(fontCss), gzip: gzipSync(fontCss).length, brotli: brotliCompressSync(fontCss).length });
assert.equal(m.fontStylesheet.faceCount, 101);
assert.equal(fontCss.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]+\}/g, '').trim(), '', 'Only font-face declarations');
assert.ok([...fontCss.matchAll(/url\(([^)]+)\)/g)].every(match => /^https:\/\/fonts.gstatic.com\/.+\.woff2$/.test(match[1])));
assert.equal(fs.readFileSync(path.join(m.builds.after, 'fonts/google-fonts.css'), 'utf8'), fontCss, 'Built font CSS');
assert.equal(hash(fs.readFileSync(path.join(m.builds.after, 'images/carlos-p-garcia.webp'))), m.asset.sha256, 'Built portrait');
const builtHtml = fs.readFileSync(path.join(m.builds.after, 'index.html'), 'utf8');
assert.ok(builtHtml.includes('href="/fonts/google-fonts.css"') && !builtHtml.includes('fonts.googleapis.com'));
for (const record of m.records) assert.deepEqual(record.data, read(path.join(m.evidenceRoot, record.file)), record.file);
const summary = values => {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? { n: s.length, p50: s[Math.ceil(s.length * .5) - 1], p95: s[Math.ceil(s.length * .95) - 1], min: s[0], max: s.at(-1) } : { n: 0 };
};
for (const { data: r, file } of m.records) {
  if (r.navigation?.samplesMs) assert.deepEqual(r.navigation.warmMs, summary(r.navigation.samplesMs), file);
  if (r.cold?.samples?.length) {
    assert.deepEqual(r.cold.lcpMs, summary(r.cold.samples.filter(s => s.lcp > 0).map(s => s.lcp)), file);
    assert.deepEqual(r.cold.longTaskMs, summary(r.cold.samples.map(s => s.longTasks.reduce((a, b) => a + b, 0))), file);
  }
  if (r.checkpoints) assert.equal(r.growthBytes, r.checkpoints.at(-1).heapBytes.at(-1) - r.checkpoints[0].heapBytes.at(-1), file);
}
const lookup = file => m.records.find(r => r.file === file).data;
for (const pair of m.finalComparisons.cold) for (const [label, metrics] of Object.entries(pair.versions)) {
  const r = lookup('queue-final-assets/' + pair.pair + '/' + label + '-cold.json');
  assert.deepEqual(metrics, { lcpMs: r.cold.lcpMs, longTaskMs: r.cold.longTaskMs, cls: r.cold.cls });
  assert.equal(r.diagnostics.liveAssets, true);
  assert.equal(r.diagnostics.noCpuProfile, true);
  assert.equal(r.cold.samples.length, 5);
}
for (const [directory, comparison] of [['queue-final-navigation', m.finalComparisons.navigation], ['queue-final-live-navigation', m.finalComparisons.liveNavigation]]) for (const pair of comparison) for (const [label, metrics] of Object.entries(pair.versions)) {
  const r = lookup(directory + '/' + pair.pair + '/' + label + '-frontend.json');
  assert.deepEqual(metrics.dispatchToContentMs, summary(r.navigation.samplesMs));
  assert.deepEqual(metrics.inputToContentMs, summary(r.detailedNavigation.samples.slice(12).map(row => row.inputToReadyMs)));
  assert.deepEqual(metrics.eventsMs, summary(r.probes.eventEntries.map(event => event.duration)));
  assert.equal(metrics.apiRequests, 59);
  assert.ok(metrics.staleRequests.some(request => request.error === 'net::ERR_ABORTED' || request.errorText === 'net::ERR_ABORTED'));
  assert.equal(r.diagnostics.navigationProbeVersion, 2);
  assert.equal(r.navigation.samplesMs.length, 40);
  if (directory === 'queue-final-live-navigation') {
    assert.equal(r.diagnostics.liveAssets, true);
    assert.equal(r.liveDelivery.warmAssetState.fontsStatus, 'loaded');
    assert.deepEqual(metrics.warmAssetState, r.liveDelivery.warmAssetState);
  }
}
for (const [directory, comparison] of [['queue-final-memory', m.finalComparisons.memory], ['queue-final-memory-repeat-retry', m.finalComparisons.memoryRepeat]]) for (const [label, metrics] of Object.entries(comparison)) {
  const r = lookup(directory + '/' + label + '-memory.json');
  assert.equal(r.conditions.snapshots, false);
  assert.equal(r.conditions.cycles, 1000);
  assert.equal(metrics.startBytes, r.checkpoints[0].heapBytes.at(-1));
  assert.equal(metrics.endBytes, r.checkpoints.at(-1).heapBytes.at(-1));
  assert.deepEqual(metrics.checkpointHeapBytes, summary(r.checkpoints.map(c => c.heapBytes.at(-1))));
  assert.equal(metrics.growthBytes, metrics.endBytes - metrics.startBytes);
  assert.equal(metrics.last500NetBytes, metrics.endBytes - r.checkpoints.find(c => c.cycle === 500).heapBytes.at(-1));
  assert.deepEqual(metrics.domNodes, summary(r.checkpoints.map(c => c.dom.nodes)));
  assert.deepEqual(metrics.listeners, summary(r.checkpoints.map(c => c.dom.jsEventListeners)));
  assert.equal(metrics.maximumGcSpreadBytes, Math.max(...r.checkpoints.map(c => Math.max(...c.heapBytes) - Math.min(...c.heapBytes))));
}
const baselineRetention = lookup('minimal-snapshots/baseline-retention.json');
const candidateRetention = lookup('queue-final-snapshots/after-retention.json');
const falseRecords = queues => queues.filter(q => q.state === 'false').reduce((n, q) => n + q.eagerFalseRecords, 0);
assert.equal(falseRecords(baselineRetention.stateQueues.after) - falseRecords(baselineRetention.stateQueues.before), 1000, 'Baseline redundant false update growth');
assert.equal(falseRecords(candidateRetention.stateQueues.before), 0, 'Candidate warmup queue');
assert.equal(falseRecords(candidateRetention.stateQueues.after), 0, 'Candidate end queue');
for (const r of m.historicalComparisons) {
  if (r.cold) {
    assert.deepEqual(r.cold.lcpMs, summary(r.cold.lcpSamplesMs), r.file);
    assert.deepEqual(r.cold.longTaskMs, summary(r.cold.longTaskSamplesMs), r.file);
  }
  if (r.navigation) {
    assert.deepEqual(r.navigation.warmMs, summary(r.navigation.samplesMs), r.file);
    assert.deepEqual(r.navigation.inputToReadyMs, summary(r.navigation.inputSamplesMs), r.file);
  }
}
const normalize = s => s.replace(/^\uFEFF/, '').replaceAll('\r\n', '\n');
const sourceMaps = {};
for (const version of ['baseline', 'after']) {
  const dist = m.builds[version];
  const sizes = file => {
    const b = fs.readFileSync(path.join(dist, file));
    return { raw: b.length, gzip: gzipSync(b).length, brotli: brotliCompressSync(b).length };
  };
  const sum = files => files.reduce((a, file) => {
    const b = sizes(file); return { raw: a.raw + b.raw, gzip: a.gzip + b.gzip, brotli: a.brotli + b.brotli };
  }, { raw: 0, gzip: 0, brotli: 0 });
  const manifest = read(path.join(dist, '.vite/manifest.json')), entryGraph = new Set();
  const visit = item => { if (entryGraph.has(item.file)) return; entryGraph.add(item.file); (item.imports || []).forEach(key => visit(manifest[key])); };
  visit(manifest['index.html']);
  const allJs = fs.readdirSync(path.join(dist, 'assets')).filter(f => f.endsWith('.js')).map(f => 'assets/' + f);
  assert.deepEqual(sum([...entryGraph]), m.bundles[version].entry);
  assert.deepEqual(sum(allJs), m.bundles[version].total);
  assert.equal(allJs.length, m.bundles[version].chunks);
  const verified = new Set();
  for (const file of allJs) {
    const map = read(path.join(dist, file + '.map'));
    map.sources.forEach((source, i) => {
      if (!source.startsWith('../../src/')) return;
      const repoFile = 'frontend/src/' + source.slice('../../src/'.length);
      const expected = version === 'baseline' ? execFileSync('git', ['show', m.baselineSha + ':' + repoFile], { encoding: 'utf8' }) : fs.readFileSync(repoFile, 'utf8');
      assert.equal(normalize(map.sourcesContent[i]), normalize(expected), version + ': ' + repoFile);
      verified.add(repoFile);
    });
  }
  sourceMaps[version] = verified.size;
}
const changed = git(['diff', '--name-only', m.baselineSha]).split('\n').filter(Boolean);
assert.ok(changed.every(f => f.startsWith('frontend/') || f.startsWith('docs/r2/')));
assert.ok(!changed.some(f => /(^|\/)(migrations|\.env)|Neon|staging|vercel\.json|package(-lock)?\.json/.test(f)));
console.log(JSON.stringify({ status: 'passed', rawRecordsMatched: m.records.length, artifactHashesMatched: m.artifactHashes.length,
  sourceMaps, quantilesAndGrowthRecomputed: true, bundlesRecomputed: true, branchAndAncestryMatched: true, protectedPathsUntouched: true }));
