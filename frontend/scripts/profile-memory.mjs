// Minimal retained-heap lab. Uses a separate Edge profile and raw CDP, not
// Playwright's Network/selector instrumentation. All API responses are fixtures.
import fs from 'node:fs';
import path from 'node:path';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import assert from 'node:assert/strict';
const [label, build] = process.argv.slice(2);
const option = (name, fallback) => { const i = process.argv.indexOf(name); return i < 0 ? fallback : process.argv[i + 1]; };
assert.match(label || '', /^[a-z0-9-]+$/);
const dist = path.resolve(build), output = path.resolve(option('--output', '../docs/r2/evidence/performance-pass4'));
const cycles = Number(option('--cycles', '500')), batchSize = Number(option('--batch', '100'));
const snapshots = process.argv.includes('--heap-snapshots');
assert.ok(Number.isInteger(batchSize) && batchSize > 0 && batchSize <= 100);
assert.ok(Number.isInteger(cycles) && cycles > 0 && cycles <= 2000 && cycles % batchSize === 0);
fs.mkdirSync(output, { recursive: true });
const profile = fs.mkdtempSync(path.resolve('frontend/node_modules/.cache/performance-20261124-pass4-edge-'));
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const apiDelay = 120, responses = new Map();
let apiRequests = 0;
const fixture = url => {
  if (url === '/api/staff/me') return [401, { message: 'Unauthorized' }];
  if (url === '/api/about/profile') return [200, { title: 'Brief Profile', content: 'Synthetic performance profile. Local lab data only.' }];
  if (url === '/api/about/history') return [200, { title: 'Brief History', content: 'Synthetic performance history. Local lab data only.' }];
  if (/^\/api\/(news|services|public-content)/.test(url)) return [200, { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } }];
  if (url === '/api/media') return [200, { data: [], hasMore: false }];
  return [200, []];
};
const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://127.0.0.1').pathname;
  if (pathname.startsWith('/api/')) {
    assert.equal(req.method, 'GET'); apiRequests++;
    const timer = setTimeout(() => { const [status, data] = fixture(pathname); res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }).end(JSON.stringify(data)); }, apiDelay);
    res.on('close', () => clearTimeout(timer)); return;
  }
  const file = path.resolve(dist, '.' + decodeURIComponent(pathname));
  if (!file.startsWith(dist + path.sep) && file !== dist) return res.writeHead(403).end();
  const target = path.extname(file) ? file : path.join(dist, 'index.html');
  try {
    if (!responses.has(target)) responses.set(target, gzipSync(fs.readFileSync(target)));
    const mime = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.svg': 'image/svg+xml' };
    const bytes = responses.get(target);
    res.writeHead(200, { 'Content-Type': mime[path.extname(target)] || 'application/octet-stream', 'Content-Encoding': 'gzip', 'Content-Length': bytes.length }).end(bytes);
  } catch { res.writeHead(404).end(); }
});
const source = `(() => {
  const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
  const wait = async check => { const deadline = performance.now() + 30000; while (!check()) { if (performance.now() > deadline) throw new Error('Route readiness timeout'); await frame(); } };
  const route = async (href, text) => {
    let link = document.querySelector('header a[href="' + href + '"]');
    if (!link) {
      const about = [...document.querySelectorAll('header button')].find(button => /^about$/i.test(button.textContent.trim()));
      if (!about) throw new Error('About button missing'); about.click();
      await wait(() => document.querySelector('header a[href="' + href + '"]'));
      link = document.querySelector('header a[href="' + href + '"]');
    }
    link.click();
    await wait(() => location.pathname === href && document.querySelector('#main-content main')?.textContent.includes(text));
  };
  window.__memoryLab = {
    async batch(count) { await wait(() => document.querySelector('header'));
      for (let i = 0; i < count; i++) { await route('/about/profile', 'Synthetic performance profile'); await route('/about/history', 'Synthetic performance history'); }
      return { cycles: count, path: location.pathname };
    },
    async settle() {
      const about = [...document.querySelectorAll('header button')].find(button => /^about$/i.test(button.textContent.trim()));
      if (document.querySelector('header a[href="/about/profile"]')) about.click();
      await new Promise(resolve => setTimeout(resolve, 450));
    }
  };
})();`;
let child, socket, nextId = 0, sessionId;
const checkpoints = [];
let activeMethod, browserExit, socketClose, socketError, browserStderr, debugPort;
let cleanupStarted = false;
const pending = new Map(), errors = [];
let snapshotChunks;
const send = (method, params = {}, target = sessionId) => new Promise((resolve, reject) => {
  activeMethod = method;
  const id = ++nextId;
  // A 100-cycle batch can exceed two minutes on a loaded/throttled workstation.
  // This changes only the transport watchdog; each route keeps its 30s deadline.
  const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, method === 'Runtime.evaluate' ? 300000 : 120000);
  pending.set(id, { resolve, reject, timer });
  socket.send(JSON.stringify({ id, method, params, ...(target ? { sessionId: target } : {}) }));
});
try {
  await new Promise(resolve => server.listen(5199, '127.0.0.1', resolve));
  browserStderr = fs.openSync(path.join(output, label + '-browser.stderr.log'), 'w');
  child = spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', [
    '--headless=new', '--no-first-run', '--no-default-browser-check', '--disable-background-networking',
    '--remote-debugging-port=0', '--remote-allow-origins=http://localhost', '--user-data-dir=' + profile,
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost', 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', browserStderr] });
  child.once('exit', (code, signal) => {
    browserExit = { code, signal, at: new Date().toISOString(), cleanupStarted };
    fs.writeFileSync(path.join(output, label + '-browser-exit.json'), JSON.stringify(browserExit, null, 2) + '\n');
  });
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let attempt = 0; !fs.existsSync(portFile); attempt++) { if (attempt > 400) throw new Error('Edge debug startup timeout'); await sleep(50); }
  const [port, endpoint] = fs.readFileSync(portFile, 'utf8').trim().split('\n');
  debugPort = port;
  socket = new WebSocket('ws://127.0.0.1:' + port + endpoint);
  await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.id) { const request = pending.get(message.id); if (!request) return; pending.delete(message.id); clearTimeout(request.timer); if (message.error) request.reject(new Error(JSON.stringify(message.error))); else request.resolve(message.result); }
    else if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.exception?.description || message.params.exceptionDetails.text);
    else if (message.method === 'HeapProfiler.addHeapSnapshotChunk' && snapshotChunks) snapshotChunks.push(message.params.chunk);
  });
  socket.addEventListener('error', event => { socketError = { at: new Date().toISOString(), message: event.message ?? null }; });
  socket.addEventListener('close', event => {
    socketClose = { at: new Date().toISOString(), code: event.code, reason: event.reason, wasClean: event.wasClean, cleanupStarted };
    for (const request of pending.values()) { clearTimeout(request.timer); request.reject(new Error('CDP socket closed')); }
    pending.clear();
  });
  const version = await send('Browser.getVersion');
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await send('Page.addScriptToEvaluateOnNewDocument', { source });
  await send('Page.navigate', { url: 'http://127.0.0.1:5199/' });
  await sleep(1000);
  const evaluate = async expression => { const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (result.exceptionDetails) throw new Error(result.exceptionDetails.text); return result.result.value; };
  await evaluate('window.__memoryLab.batch(25)');
  for (let cycle = 0; cycle <= cycles; cycle += batchSize) {
    const batchStartedAt = Date.now();
    if (cycle) await evaluate('window.__memoryLab.batch(' + batchSize + ')');
    await evaluate('window.__memoryLab.settle()');
    const heapBytes = [];
    for (let probe = 0; probe < 3; probe++) { await send('HeapProfiler.collectGarbage'); heapBytes.push((await send('Runtime.getHeapUsage')).usedSize); }
    const browserState = await evaluate('({historyLength: history.length, resources: performance.getEntriesByType("resource").length, animations: document.getAnimations().length})');
    checkpoints.push({ cycle, heapBytes, dom: await send('Memory.getDOMCounters'), apiRequests, browserState,
      measuredAt: new Date().toISOString(), batchAndGcWallMs: Date.now() - batchStartedAt });
    fs.writeFileSync(path.join(output, label + '-checkpoints.partial.json'), JSON.stringify({ label, complete: false, cycles, checkpoints }, null, 2) + '\n');
    process.stderr.write(new Date().toISOString() + ' Minimal heap cycle ' + cycle + '/' + cycles + ': ' + heapBytes.at(-1) + '\n');
    if (snapshots && [0, cycles].includes(cycle)) {
      snapshotChunks = []; await send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
      fs.writeFileSync(path.join(output, label + '-heap-' + cycle + '.heapsnapshot'), snapshotChunks.join('')); snapshotChunks = undefined;
    }
  }
  assert.deepEqual(errors, []);
  const report = { label, measuredAt: new Date().toISOString(), build: dist, browser: version.product, node: process.version,
    conditions: { cycles, batchSize, warmupCycles: 25, cpuSlowdown: 4, apiDelayMs: apiDelay, networkEmulation: false, assets: 'DNS blocked', viewport: '1280x900', settleMs: 450, gcProbes: 3, snapshots,
      instrumentation: 'Raw CDP; Network/Debugger disabled; no Playwright selectors, performance/mutation observers, allocation tracking or per-navigation CDP evaluation. Optional endpoint snapshots are diagnostic only. One reusable in-page batch helper; native resource timing buffer left at browser default.',
      routeSequence: '/about/profile, /about/history via actual React Router Links; programmatic click, no interaction-latency claim',
      transportDiagnostics: 'Out-of-page stderr, WebSocket-close and process-exit receipts. No heartbeat, launch-flag, in-page helper, pacing or GC changes.' },
    checkpoints, growthBytes: checkpoints.at(-1).heapBytes.at(-1) - checkpoints[0].heapBytes.at(-1), errors,
    limitations: 'Forced-GC JavaScript heap, not total browser/native/media memory. Different pacing and network conditions from timing benchmarks. Raw CDP, the helper and native/JIT caches still contribute; does not prove leak-free behavior on every route.' };
  fs.writeFileSync(path.join(output, label + '-memory.json'), JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify({ label, checkpoints, growthBytes: report.growthBytes }));
} catch (error) {
  // Failure-only browser endpoint probe distinguishes a live browser from an
  // unavailable endpoint without resuming or altering the incomplete scenario.
  let endpointProbe = null;
  if (debugPort) endpointProbe = await fetch('http://127.0.0.1:' + debugPort + '/json/version', { signal: AbortSignal.timeout(3000) })
    .then(async response => ({ status: response.status, browser: (await response.json()).Browser }))
    .catch(error => ({ error: error.message }));
  fs.writeFileSync(path.join(output, label + '-failure.json'), JSON.stringify({ label, complete: false, at: new Date().toISOString(),
    error: error.stack, activeMethod, browserExit: browserExit ?? null, childExitCode: child?.exitCode ?? null,
    socketClose: socketClose ?? null, socketError: socketError ?? null, endpointProbe, checkpoints, runtimeErrors: errors }, null, 2) + '\n');
  throw error;
} finally {
  cleanupStarted = true;
  if (socket?.readyState === WebSocket.OPEN) { try { await send('Browser.close', {}, null); } catch {} socket.close(); }
  if (child?.exitCode === null) child.kill();
  if (browserStderr !== undefined) fs.closeSync(browserStderr);
  server.closeAllConnections(); server.close();
}
