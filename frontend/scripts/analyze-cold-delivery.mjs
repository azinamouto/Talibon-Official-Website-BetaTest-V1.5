// Offline LCP/delivery breakdown, including real-asset failures and coverage.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
const [evidence, label] = process.argv.slice(2);
const report = JSON.parse(fs.readFileSync(path.join(evidence, label + '-cold.json'), 'utf8'));
const summarize = values => {
  const s = values.filter(Number.isFinite).sort((a, b) => a - b);
  return s.length ? { n: s.length, p50: s[Math.ceil(s.length * .5) - 1], p95: s[Math.ceil(s.length * .95) - 1], min: s[0], max: s.at(-1) } : { n: 0 };
};
const samples = report.cold.samples.map(sample => {
  const ttfbMs = sample.navigationTiming.responseStart - sample.navigationTiming.startTime;
  const resource = sample.resources.find(r => r.url === sample.lcpElement?.url);
  const textLcp = sample.lcp > 0 && !sample.lcpElement?.url;
  const resourceStart = resource ? Math.max(ttfbMs, resource.startTime) : null;
  const parts = textLcp ? { ttfbMs, resourceLoadDelayMs: 0, resourceLoadDurationMs: 0, renderDelayMs: sample.lcp - ttfbMs }
    : resource ? { ttfbMs, resourceLoadDelayMs: resourceStart - ttfbMs, resourceLoadDurationMs: resource.responseEnd - resourceStart, renderDelayMs: sample.lcp - resource.responseEnd } : null;
  if (parts) assert.ok(Math.abs(Object.values(parts).reduce((a, b) => a + b, 0) - sample.lcp) < .1);
  const assets = (sample.network || []).filter(r => new URL(r.url).hostname !== '127.0.0.1');
  const entry = sample.resources.find(r => r.type === 'script' && /\/assets\/index-/.test(r.path));
  const delivery = sample.network || [];
  const fontStylesheet = delivery.find(r => r.url.includes('fonts.googleapis.com/css2') || new URL(r.url).pathname.endsWith('/fonts/google-fonts.css'));
  const portrait = delivery.find(r => r.url.includes('Carlos_P_Garcia_photo.jpg') || new URL(r.url).pathname.endsWith('/images/carlos-p-garcia.webp'));
  const describeResource = r => r ? { url: r.url, status: r.status, complete: Boolean(r.complete), error: r.error,
    transferBytes: r.transferBytes ?? r.encodedBytes, durationMs: r.endTimestamp ? (r.endTimestamp - r.timestamp) * 1000 : null,
    dnsMs: r.timing?.dnsEnd >= 0 && r.timing?.dnsStart >= 0 ? r.timing.dnsEnd - r.timing.dnsStart : null,
    timing: r.timing } : null;
  return {
    lcpMs: sample.lcp, lcpElement: sample.lcpElement, parts,
    entry: entry ? { durationMs: entry.ms, responseEndMs: entry.responseEnd, entryEndToLcpMs: sample.lcp - entry.responseEnd } : null,
    assetState: sample.assetState,
    fontStylesheet: describeResource(fontStylesheet), portrait: describeResource(portrait),
    blockedAssets: sample.blockedAssets ?? null,
    assets: assets.map(r => ({ url: r.url, type: r.type, status: r.status, error: r.error, complete: Boolean(r.complete), transferBytes: r.transferBytes ?? r.encodedBytes,
      durationMs: r.endTimestamp ? (r.endTimestamp - r.timestamp) * 1000 : null, timing: r.timing })),
    assetCoverage: { requested: assets.length, completed: assets.filter(r => r.complete && r.status >= 200 && r.status < 400).length,
      failures: assets.filter(r => r.error || r.status >= 400).length, pending: assets.filter(r => !r.complete && !r.error).length },
  };
});
const result = { label, conditions: report.environment, diagnostics: report.diagnostics,
  lcpMs: report.cold.lcpMs, lcpFailures: report.cold.lcpFailures,
  subparts: Object.fromEntries(['ttfbMs', 'resourceLoadDelayMs', 'resourceLoadDurationMs', 'renderDelayMs'].map(key => [key, summarize(samples.map(s => s.parts?.[key]))])),
  entryDurationMs: summarize(samples.map(s => s.entry?.durationMs)), entryEndToLcpMs: summarize(samples.map(s => s.entry?.entryEndToLcpMs)), samples,
  fontStylesheetDurationMs: summarize(samples.map(s => s.fontStylesheet?.durationMs)),
  portraitDurationMs: summarize(samples.map(s => s.portrait?.durationMs)),
  portraitTransferBytes: summarize(samples.map(s => s.portrait?.transferBytes)),
  limitations: 'Local emulated server/CPU/network, fixture APIs and finite observation window. Text LCP has zero resource subparts; render delay includes critical JS/CSS/font dependencies, scheduling and rendering. Entry-end-to-LCP is not pure rendering time. Marginal subpart quantiles must not be summed. External CDP timing includes connection/network; cross-origin Resource Timing may omit protected fields. Incomplete/failed assets prevent complete real-delivery qualification; no hosted or field INP claim.' };
fs.writeFileSync(path.join(evidence, label + '-delivery.json'), JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({ lcpMs: result.lcpMs, subparts: result.subparts, assetCoverage: samples.map(s => s.assetCoverage) }));
