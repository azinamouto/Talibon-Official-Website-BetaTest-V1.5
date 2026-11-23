// Offline analysis of local lab evidence. Heap sizes are shallow, not retained sizes.
import fs from 'node:fs';
import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';

const [evidence, label, dist] = process.argv.slice(2);
if (!evidence || !label || !dist) throw new Error('Usage: analyze-performance.mjs evidence label dist');
const read = suffix => JSON.parse(fs.readFileSync(path.join(evidence, `${label}-${suffix}`), 'utf8'));
const maps = new Map();
function source(frame) {
  const file = path.join(dist, new URL(frame.url).pathname + '.map');
  if (!fs.existsSync(file)) return frame;
  if (!maps.has(file)) maps.set(file, new TraceMap(JSON.parse(fs.readFileSync(file, 'utf8'))));
  return { ...frame, original: originalPositionFor(maps.get(file), { line: frame.lineNumber + 1, column: frame.columnNumber }) };
}
const profile = read('cpu-profile.json');
const sampledTime = new Map();
for (let i = 0; i < (profile.samples || []).length; i++) {
  const id = profile.samples[i];
  sampledTime.set(id, (sampledTime.get(id) || 0) + (profile.timeDeltas[i] || 0) / 1000);
}
const cpu = profile.nodes.filter(node => node.callFrame.url.includes('/assets/'))
  .sort((a, b) => (b.hitCount || 0) - (a.hitCount || 0)).slice(0, 20)
  .map(node => ({ samples: node.hitCount, sampledSelfMs: sampledTime.get(node.id) || 0, ...source(node.callFrame) }));
const timeline = read('timeline.json').traceEvents;
const renderer = timeline.find(event => event.name === 'thread_name' && event.args?.name === 'CrRendererMain');
const main = timeline.filter(event => event.ph === 'X' && event.pid === renderer.pid && event.tid === renderer.tid);
const categories = ['Layout', 'UpdateLayoutTree', 'Paint', 'ParseHTML', 'v8.evaluateModule', 'v8.compileModule', 'FunctionCall'];
const phases = categories.map(name => {
  const events = main.filter(event => event.name === name);
  return { name, count: events.length, inclusiveMs: events.reduce((sum, event) => sum + (event.dur || 0), 0) / 1000,
    largestMs: Math.max(0, ...events.map(event => (event.dur || 0) / 1000)) };
});
const longest = main.filter(event => event.dur > 50000).sort((a, b) => b.dur - a.dur).slice(0, 15)
  .map(event => ({ name: event.name, ms: event.dur / 1000, args: event.args }));
const eventSource = event => {
  const data = event.args?.data;
  if (!data?.url?.startsWith('http')) return null;
  return source({ url: data.url, functionName: data.functionName || '', lineNumber: (data.lineNumber || 1) - 1, columnNumber: (data.columnNumber || 1) - 1 });
};
const layoutInitiators = main.filter(event => event.name === 'Layout').sort((a, b) => b.dur - a.dur).slice(0, 10).map(event => ({
  layoutMs: event.dur / 1000,
  dirtyObjects: event.args?.beginData?.dirtyObjects,
  totalObjects: event.args?.beginData?.totalObjects,
  enclosing: main.filter(parent => ['FunctionCall', 'FireAnimationFrame', 'EventDispatch', 'TimerFire'].includes(parent.name)
    && parent.ts <= event.ts && parent.ts + parent.dur >= event.ts + event.dur)
    .sort((a, b) => a.dur - b.dur).slice(0, 4).map(parent => ({ name: parent.name, inclusiveMs: parent.dur / 1000, source: eventSource(parent) })),
}));
const output = { label, cpu, phases, longest, layoutInitiators, note: 'Timeline phase times are inclusive and overlap; do not add them together. Sample-weighted CPU time approximates self time at the profiler sampling interval.' };

const startFile = path.join(evidence, `${label}-heap-0.heapsnapshot`);
const endFile = path.join(evidence, `${label}-heap-100.heapsnapshot`);
if (fs.existsSync(startFile) && fs.existsSync(endFile)) {
  const before = JSON.parse(fs.readFileSync(startFile, 'utf8'));
  const after = JSON.parse(fs.readFileSync(endFile, 'utf8'));
  const fields = after.snapshot.meta.node_fields;
  const stride = fields.length;
  const field = name => fields.indexOf(name);
  const types = after.snapshot.meta.node_types[0];
  function totals(snapshot) {
    const result = new Map();
    for (let i = 0; i < snapshot.nodes.length; i += stride) {
      const type = types[snapshot.nodes[i + field('type')]], name = snapshot.strings[snapshot.nodes[i + field('name')]];
      const key = `${type}: ${name}`, group = result.get(key) || { type, name, count: 0, shallowBytes: 0 };
      group.count++; group.shallowBytes += snapshot.nodes[i + field('self_size')]; result.set(key, group);
    }
    return result;
  }
  const beforeTotals = totals(before), afterTotals = totals(after);
  const net = [...new Set([...beforeTotals.keys(), ...afterTotals.keys()])].map(key => {
    const initial = beforeTotals.get(key), final = afterTotals.get(key);
    return { type: (final || initial).type, name: (final || initial).name, beforeCount: initial?.count || 0, afterCount: final?.count || 0,
      countDelta: (final?.count || 0) - (initial?.count || 0), shallowByteDelta: (final?.shallowBytes || 0) - (initial?.shallowBytes || 0) };
  });
  const ids = new Set();
  for (let i = 0; i < before.nodes.length; i += stride) ids.add(before.nodes[i + field('id')]);
  const groups = new Map(), added = [];
  for (let i = 0; i < after.nodes.length; i += stride) {
    if (ids.has(after.nodes[i + field('id')])) continue;
    const type = types[after.nodes[i + field('type')]], name = after.strings[after.nodes[i + field('name')]];
    const bytes = after.nodes[i + field('self_size')];
    const key = `${type}: ${name}`, group = groups.get(key) || { type, name, count: 0, shallowBytes: 0 };
    group.count++; group.shallowBytes += bytes; groups.set(key, group);
    if (bytes > 1024) added.push({ index: i / stride, type, name, shallowBytes: bytes });
  }
  const edgeFields = after.snapshot.meta.edge_fields, edgeStride = edgeFields.length;
  const edgeType = edgeFields.indexOf('type'), edgeName = edgeFields.indexOf('name_or_index'), edgeTo = edgeFields.indexOf('to_node');
  const edgeTypes = after.snapshot.meta.edge_types[0], count = after.nodes.length / stride;
  const incomingCount = new Uint32Array(count), from = new Uint32Array(after.edges.length / edgeStride);
  let edge = 0;
  for (let node = 0; node < count; node++) {
    for (let n = 0; n < after.nodes[node * stride + field('edge_count')]; n++, edge++) {
      incomingCount[after.edges[edge * edgeStride + edgeTo] / stride]++; from[edge] = node;
    }
  }
  const offsets = new Uint32Array(count + 1);
  for (let node = 0; node < count; node++) offsets[node + 1] = offsets[node] + incomingCount[node];
  const cursor = offsets.slice(), incoming = new Uint32Array(from.length);
  for (let e = 0; e < from.length; e++) incoming[cursor[after.edges[e * edgeStride + edgeTo] / stride]++] = e;
  const describe = node => ({ type: types[after.nodes[node * stride + field('type')]], name: after.strings[after.nodes[node * stride + field('name')]] });
  function retainers(target) {
    const queue = [target], seen = new Map([[target, null]]);
    for (let q = 0; q < queue.length && q < 20000; q++) {
      const node = queue[q];
      if (node === 0) {
        const chain = [];
        let current = 0;
        while (current !== target) { const next = seen.get(current); chain.push({ ...describe(current), edge: next.label }); current = next.child; }
        chain.push(describe(target)); return chain;
      }
      for (let n = offsets[node]; n < offsets[node + 1]; n++) {
        const e = incoming[n], type = edgeTypes[after.edges[e * edgeStride + edgeType]], parent = from[e];
        if (type === 'weak' || seen.has(parent)) continue;
        const rawName = after.edges[e * edgeStride + edgeName];
        seen.set(parent, { child: node, label: type === 'element' || type === 'hidden' ? `${type}:${rawName}` : after.strings[rawName] });
        queue.push(parent);
      }
    }
    return null;
  }
  output.heap = { netGroups: net.sort((a, b) => b.shallowByteDelta - a.shallowByteDelta).slice(0, 30),
    lifecycleObjects: net.filter(group => ['object', 'native'].includes(group.type) && /^(AbortController|AbortSignal|IntersectionObserver|ResizeObserver|EventListener|Timeout|blink::RegisteredEventListener)$/.test(group.name)),
    addedGroups: [...groups.values()].sort((a, b) => b.shallowBytes - a.shallowBytes).slice(0, 30),
    largestAdded: added.sort((a, b) => b.shallowBytes - a.shallowBytes).slice(0, 12).map(node => ({ ...node, retainers: retainers(node.index) })),
    note: 'Added nodes by persistent snapshot ID; shallow bytes and shortest strong root paths, not dominator retained sizes.' };
}
// Source strings can contain entire bundles. Keep diagnostic labels bounded.
const serialized = JSON.stringify(output, (key, value) => key === 'name' && typeof value === 'string' && value.length > 250 ? value.slice(0, 250) + ' [truncated]' : value, 2);
fs.writeFileSync(path.join(evidence, `${label}-analysis.json`), serialized + '\n');
console.log(serialized);
