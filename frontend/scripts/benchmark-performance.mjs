// Production browser lab: local API fixtures, no hosted credentials or requests.
import { chromium } from '@playwright/test';
import { createServer } from 'node:http';
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import assert from 'node:assert/strict';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2];
assert.match(label || '', /^(baseline|after|baseline-repeat|after-repeat)$/);
const option = name => { const index = process.argv.indexOf(name); return index < 0 ? undefined : process.argv[index + 1]; };
const output = path.resolve(option('--output') || path.resolve(root, '../docs/r2/evidence/performance-20261123'));
mkdirSync(output, { recursive: true });
const dist = process.argv[3] && !process.argv[3].startsWith('--') ? path.resolve(process.argv[3]) : path.join(root, 'dist');
const trace = process.argv.includes('--trace');
const traceAll = process.argv.includes('--trace-all');
const coldOnly = process.argv.includes('--cold-only');
const allocationProfile = process.argv.includes('--allocation-profile');
const allocationTimeline = process.argv.includes('--allocation-timeline');
const gcProbes = process.argv.includes('--gc-probes');
const snapshots = process.argv.includes('--heap-snapshots');
const cleanInstrumentation = process.argv.includes('--clean-instrumentation');
const soak = process.argv.includes('--soak');
const navigationOnly = process.argv.includes('--navigation-only');
const navigationDetails = process.argv.includes('--navigation-details');
const longRun = soak || process.argv.includes('--long');
const cycles = longRun ? 100 : 20;
const checkpointEvery = longRun ? 10 : 5;
const summary = values => {
  const sorted = [...values].sort((a, b) => a - b);
  return { n: values.length, p50: sorted[Math.ceil(sorted.length * .5) - 1], p95: sorted[Math.ceil(sorted.length * .95) - 1], min: sorted[0], max: sorted.at(-1) };
};
const manifest = JSON.parse(readFileSync(path.join(dist, '.vite/manifest.json')));
const visited = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  for (const dependency of manifest[key].imports || []) visit(dependency);
}
visit('index.html');
const size = file => {
  const bytes = readFileSync(path.join(dist, file));
  return { file, raw: bytes.length, gzip: gzipSync(bytes).length, brotli: brotliCompressSync(bytes).length };
};
const entry = [...visited].map(key => size(manifest[key].file));
const allJs = readdirSync(path.join(dist, 'assets')).filter(file => file.endsWith('.js')).map(file => size('assets/' + file));
const totals = files => files.reduce((result, file) => ({ raw: result.raw + file.raw, gzip: result.gzip + file.gzip, brotli: result.brotli + file.brotli }), { raw: 0, gzip: 0, brotli: 0 });
const responses = new Map();
const server = createServer((req, res) => {
  const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
  const file = path.resolve(dist, '.' + pathname);
  if (!file.startsWith(dist + path.sep) && file !== dist) { res.writeHead(403).end(); return; }
  const target = path.extname(file) ? file : path.join(dist, 'index.html');
  try {
    if (!responses.has(target)) {
      const raw = readFileSync(target);
      const compressed = /\.(js|css|html|svg)$/.test(target);
      responses.set(target, { body: compressed ? gzipSync(raw) : raw, compressed });
    }
    const { body, compressed } = responses.get(target);
    const type = ({ '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.png': 'image/png' })[path.extname(target)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': body.length, ...(compressed ? { 'Content-Encoding': 'gzip' } : {}) });
    res.end(body);
  } catch { res.writeHead(404).end(); }
});
const origin = 'http://127.0.0.1:5198';
let browser;
async function snapshot(lab, suffix) {
  const chunks = [];
  const receive = ({ chunk }) => chunks.push(chunk);
  lab.cdp.on('HeapProfiler.addHeapSnapshotChunk', receive);
  try {
    await lab.cdp.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
    writeFileSync(path.join(output, `${label}-${suffix}.heapsnapshot`), chunks.join(''));
  } finally { lab.cdp.off('HeapProfiler.addHeapSnapshotChunk', receive); }
}
async function finishTrace(cdp, suffix = 'timeline') {
  const completed = new Promise(resolve => cdp.once('Tracing.tracingComplete', resolve));
  await cdp.send('Tracing.end');
  const { stream } = await completed;
  let raw = '';
  try {
    for (;;) {
      const chunk = await cdp.send('IO.read', { handle: stream });
      raw += chunk.base64Encoded ? Buffer.from(chunk.data, 'base64').toString() : chunk.data;
      if (chunk.eof) break;
    }
  } finally { await cdp.send('IO.close', { handle: stream }); }
  writeFileSync(path.join(output, `${label}-${suffix}.json`), raw);
}
try {
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(5198, '127.0.0.1', resolve); });
  browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || 'msedge', headless: true });
  const cold = [];
  let browserVersion = browser.version();
  const fixture = pathname => {
    if (pathname === '/api/staff/me') return { status: 401, json: { message: 'Unauthorized' } };
    if (pathname === '/api/about/profile') return { json: { title: 'Brief Profile', content: 'Synthetic performance profile. Local lab data only.' } };
    if (pathname === '/api/about/history') return { json: { title: 'Brief History', content: 'Synthetic performance history. Local lab data only.' } };
    if (/\/api\/(news|services|public-content)/.test(pathname)) return { json: { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } } };
    if (pathname === '/api/media') return { json: { data: [], hasMore: false } };
    return { json: [] };
  };
  async function setup() {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
    const requests = [], errors = [], failures = [];
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) return route.abort();
      if (url.pathname.startsWith('/api/')) {
        await new Promise(resolve => setTimeout(resolve, 120));
        return route.fulfill(fixture(url.pathname));
      }
      return route.continue();
    });
    await context.addInitScript(({ details, cpuDetails }) => {
      window.__perf = { lcp: 0, lcpElement: null, cls: 0, longTasks: [], interactions: [], contentReady: {}, ...(cpuDetails ? { longTaskEntries: [] } : {}) };
      for (const [type, callback] of [
        ['largest-contentful-paint', entry => { window.__perf.lcp = entry.startTime; window.__perf.lcpElement = { tag: entry.element?.tagName, id: entry.element?.id, size: entry.size, url: entry.url, renderTime: entry.renderTime, loadTime: entry.loadTime }; }],
        ['layout-shift', entry => { if (!entry.hadRecentInput) window.__perf.cls += entry.value; }],
        ['longtask', entry => { window.__perf.longTasks.push(entry.duration); if (cpuDetails) window.__perf.longTaskEntries.push({ startTime: entry.startTime, duration: entry.duration }); }],
        ['event', entry => { if (entry.interactionId) window.__perf.interactions.push(entry.duration); }],
      ]) new PerformanceObserver(list => list.getEntries().forEach(callback)).observe({ type, buffered: true, durationThreshold: 16 });
      new MutationObserver(() => {
        const content = document.querySelector('#main-content main');
        if (content?.textContent?.includes('Synthetic performance')) window.__perf.contentReady[location.pathname] = performance.now();
      }).observe(document, { childList: true, subtree: true });
      if (details) document.addEventListener('keydown', event => {
        if (event.key === 'Enter') window.__navInputAt = performance.now();
      }, { capture: true });
    }, { details: navigationDetails, cpuDetails: traceAll });
    const page = await context.newPage();
    page.on('request', request => { if (request.url().includes('/api/')) requests.push(new URL(request.url()).pathname + new URL(request.url()).search); });
    page.on('requestfailed', request => { if (request.url().startsWith(origin + '/api/')) failures.push({ path: new URL(request.url()).pathname, error: request.failure()?.errorText }); });
    page.on('pageerror', error => errors.push(error.message));
    const cdp = await context.newCDPSession(page);
    await cdp.send('Network.enable');
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    return { context, page, cdp, requests, errors, failures };
  }
  // Browser cold contexts with identical simulated mobile network/CPU and API delay.
  for (let sample = 0; sample < (soak || navigationOnly ? 0 : 5); sample++) {
    const lab = await setup();
    const traced = traceAll || (trace && sample === 0);
    const profiled = traceAll || sample === 0;
    const suffix = traceAll ? `cold-${sample + 1}` : '';
    if (traced) await lab.cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,blink.user_timing', transferMode: 'ReturnAsStream' });
    if (profiled) { await lab.cdp.send('Profiler.enable'); await lab.cdp.send('Profiler.start'); }
    await lab.page.goto(origin, { waitUntil: 'domcontentloaded' });
    await lab.page.locator('#home h1').waitFor({ state: 'visible' });
    await lab.page.waitForTimeout(3500);
    const metrics = await lab.page.evaluate(() => ({ ...window.__perf, navigationTiming: performance.getEntriesByType('navigation')[0]?.toJSON(), resources: performance.getEntriesByType('resource').map(entry => ({ path: new URL(entry.name).pathname, type: entry.initiatorType, bytes: entry.encodedBodySize, startTime: entry.startTime, responseStart: entry.responseStart, ms: entry.duration })), scripts: performance.getEntriesByType('resource').filter(entry => entry.initiatorType === 'script').map(entry => ({ path: new URL(entry.name).pathname, bytes: entry.encodedBodySize, ms: entry.duration })) }));
    if (traced) await finishTrace(lab.cdp, suffix ? `${suffix}-timeline` : 'timeline');
    if (profiled) {
      const { profile } = await lab.cdp.send('Profiler.stop');
      writeFileSync(path.join(output, `${label}-${suffix ? suffix + '-' : ''}cpu-profile.json`), JSON.stringify(profile));
      const counts = new Map();
      for (const node of profile.nodes) {
        const name = node.callFrame.functionName || '(anonymous)';
        counts.set(name, (counts.get(name) || 0) + (node.hitCount || 0));
      }
      metrics.cpuSelfSamples = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 20);
    }
    assert.deepEqual(lab.errors, []);
    cold.push({ ...metrics, requests: lab.requests });
    process.stderr.write(`Cold sample ${sample + 1}/5 complete\n`);
    await lab.context.close();
  }
  if (coldOnly) {
    const report = { label, measuredAt: new Date().toISOString(), diagnostics: { trace, traceAll, coldOnly },
      bundle: { entry: totals(entry), total: totals(allJs), chunks: allJs.length, entryFiles: entry },
      cold: { lcpMs: summary(cold.map(item => item.lcp)), cls: summary(cold.map(item => item.cls)), longTaskMs: summary(cold.map(item => item.longTasks.reduce((a, b) => a + b, 0))), samples: cold } };
    writeFileSync(path.join(output, label + '-cold.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ label, cold: { lcpMs: report.cold.lcpMs, longTaskMs: report.cold.longTaskMs } }));
  } else {
  const lab = await setup();
  // Desktop links let native pointer/keyboard events exercise prefetch and navigation.
  await lab.page.setViewportSize({ width: 1280, height: 900 });
  await lab.page.goto(origin);
  const detailedNavigation = [];
  const navigate = async (href, expected) => {
    if (!await lab.page.locator(`a[href="${href}"]`).filter({ visible: true }).count()) {
      await lab.page.getByRole('button', { name: /about/i }).first().hover();
    }
    const link = lab.page.locator(`a[href="${href}"]`).filter({ visible: true }).first();
    await link.focus();
    await lab.page.waitForTimeout(300); // Same user intent dwell in both revisions.
    await lab.page.evaluate(details => { window.__navStart = performance.now(); if (details) window.__navInputAt = 0; }, navigationDetails);
    await link.press('Enter');
    await lab.page.getByText(expected, { exact: false }).first().waitFor({ state: 'visible' });
    const measured = await lab.page.evaluate(details => {
      const ready = window.__perf.contentReady[location.pathname];
      const ms = ready - window.__navStart;
      if (!details) return { ms };
      const request = performance.getEntriesByType('resource').filter(entry => new URL(entry.name).pathname.startsWith('/api/about/')).at(-1);
      return { ms, detail: { path: location.pathname, automationToInputMs: window.__navInputAt - window.__navStart,
        inputToReadyMs: ready - window.__navInputAt, inputToRequestMs: request?.startTime - window.__navInputAt,
        requestDurationMs: request?.duration, responseToReadyMs: ready - request?.responseEnd } };
    }, navigationDetails);
    if (measured.detail) detailedNavigation.push(measured.detail);
    return measured.ms;
  };
  const firstNavigationMs = await navigate('/about/profile', 'Synthetic performance profile');
  await navigate('/about/history', 'Synthetic performance history');
  // Warm both routes and JIT before measuring retained heap growth.
  for (let cycle = 0; cycle < 5; cycle++) {
    await navigate('/about/profile', 'Synthetic performance profile');
    await navigate('/about/history', 'Synthetic performance history');
  }
  const nav = [], heap = [], dom = [], gcSamples = [];
  const allocationEvents = [];
  if (allocationProfile) await lab.cdp.send('HeapProfiler.startSampling', { samplingInterval: 16384 });
  if (allocationTimeline) {
    lab.cdp.on('HeapProfiler.heapStatsUpdate', event => allocationEvents.push({ type: 'stats', ...event }));
    lab.cdp.on('HeapProfiler.lastSeenObjectId', event => allocationEvents.push({ type: 'lastSeen', ...event }));
    await lab.cdp.send('HeapProfiler.startTrackingHeapObjects', { trackAllocations: true });
  }
  async function memory(cycle = 0) {
    await lab.page.mouse.move(1279, 899); // Close the same navigation dropdown at every checkpoint.
    await lab.page.waitForTimeout(450); // Let route exit and entrance animations settle.
    if (cleanInstrumentation) await lab.page.evaluate(() => { window.__perf.longTasks.length = 0; window.__perf.interactions.length = 0; performance.clearResourceTimings(); });
    await lab.cdp.send('HeapProfiler.collectGarbage');
    heap.push((await lab.cdp.send('Runtime.getHeapUsage')).usedSize);
    dom.push(await lab.cdp.send('Memory.getDOMCounters'));
    if (gcProbes) {
      const samples = [heap.at(-1)];
      for (let probe = 0; probe < 2; probe++) {
        await lab.cdp.send('HeapProfiler.collectGarbage');
        samples.push((await lab.cdp.send('Runtime.getHeapUsage')).usedSize);
      }
      gcSamples.push({ cycle, heapBytes: samples });
    }
    process.stderr.write(`Memory checkpoint at cycle ${cycle}/${cycles}: ${heap.at(-1)} bytes\n`);
    if (snapshots && [0, cycles].includes(cycle)) await snapshot(lab, `heap-${cycle}`);
  }
  await memory();
  for (let cycle = 0; cycle < cycles; cycle++) {
    nav.push(await navigate('/about/profile', 'Synthetic performance profile'));
    nav.push(await navigate('/about/history', 'Synthetic performance history'));
    if ((cycle + 1) % checkpointEvery === 0) await memory(cycle + 1);
  }
  process.stderr.write('Navigation and memory samples complete\n');
  if (allocationProfile) {
    const { profile } = await lab.cdp.send('HeapProfiler.stopSampling');
    writeFileSync(path.join(output, label + '-allocations.json'), JSON.stringify(profile));
  }
  if (allocationTimeline) {
    await lab.cdp.send('HeapProfiler.stopTrackingHeapObjects', { reportProgress: false });
    writeFileSync(path.join(output, label + '-allocation-timeline.json'), JSON.stringify(allocationEvents));
  }
  assert.deepEqual(lab.errors, []);
  const interaction = await lab.page.evaluate(() => window.__perf.interactions);
  // Explicit stale request diagnostic: leave while content fetch is still pending.
  await lab.page.route('**/api/about/profile', async route => { await new Promise(resolve => setTimeout(resolve, 1000)); await route.fulfill(fixture('/api/about/profile')); });
  await lab.page.getByRole('button', { name: /about/i }).first().hover();
  await lab.page.locator('a[href="/about/profile"]').filter({ visible: true }).first().click();
  await lab.page.waitForTimeout(200);
  await lab.page.locator('a[href="/about/history"]').filter({ visible: true }).first().click();
  await lab.page.waitForTimeout(1200);
  const report = {
    label, measuredAt: new Date().toISOString(),
    diagnostics: { trace, traceAll, snapshots, cleanInstrumentation, navigationOnly, navigationDetails, allocationProfile, allocationTimeline, gcProbes },
    environment: { node: process.version, browser: browserVersion, cpuSlowdown: 4, downloadMbps: 1.6, latencyMs: 150, apiFixtureDelayMs: 120, viewport: '390x844; navigation 1280x900', compression: 'gzip HTML/JS/CSS/SVG', cache: 'fresh contexts; Playwright routing disables HTTP cache; imported JS modules warm during navigation' },
    limitations: 'Controlled local lab. External fonts/images/video blocked in both revisions. API fixture data empty except profile/history. LCP and interaction duration are lab diagnostics, not field Web Vitals or hosted latency certification. Heap is forced-GC JavaScript heap, not total browser/video/GPU memory. CLS reported as full-session sum of shifts without recent input.',
    bundle: { entry: totals(entry), total: totals(allJs), chunks: allJs.length, entryFiles: entry },
    cold: { lcpMs: summary(cold.map(item => item.lcp)), cls: summary(cold.map(item => item.cls)), longTaskMs: summary(cold.map(item => item.longTasks.reduce((a, b) => a + b, 0))), samples: cold },
    navigation: { firstNavigationMs, warmMs: summary(nav), samplesMs: nav, interactionDurationMs: interaction.length ? summary(interaction) : null, apiRequests: lab.requests.length },
    ...(navigationDetails ? { detailedNavigation: { warmInputToReadyMs: summary(detailedNavigation.slice(12).map(item => item.inputToReadyMs)), samples: detailedNavigation } } : {}),
    memory: { warmupCycles: 5, checkpointsCycles: Array.from({ length: cycles / checkpointEvery + 1 }, (_, n) => n * checkpointEvery), heapBytes: heap, growthBytes: heap.at(-1) - heap[0], dom, ...(gcProbes ? { gcProbes: gcSamples } : {}) },
    staleRequests: lab.failures,
  };
  writeFileSync(path.join(output, label + '-frontend.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ label, bundle: report.bundle, cold: { lcpMs: report.cold.lcpMs, cls: report.cold.cls, longTaskMs: report.cold.longTaskMs }, navigation: report.navigation, memory: report.memory, staleRequests: report.staleRequests }, null, 2));
  await lab.context.close();
  }
} finally {
  await browser?.close();
  server.closeAllConnections();
  await new Promise(resolve => server.close(resolve));
}
