// Offline snapshot dominators and allocation diagnostics; never connects to an API.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
const [evidence, label, dist] = process.argv.slice(2);
const lastCycleIndex = process.argv.indexOf('--last-cycle');
const lastCycle = lastCycleIndex < 0 ? 100 : Number(process.argv[lastCycleIndex + 1]);
assert.ok(Number.isInteger(lastCycle) && lastCycle > 0);
if (!evidence || !label) throw new Error('Usage: analyze-heap-retention.mjs evidence label [dist]');
const read = name => JSON.parse(fs.readFileSync(path.join(evidence, name), 'utf8'));
const sourceMaps = new Map();
function allocationSource(frame) {
  if (!dist || !frame.url?.startsWith('http')) return null;
  const file = path.join(dist, new URL(frame.url).pathname + '.map');
  if (!fs.existsSync(file) || frame.lineNumber < 0 || frame.columnNumber < 0) return null;
  if (!sourceMaps.has(file)) sourceMaps.set(file, new TraceMap(JSON.parse(fs.readFileSync(file, 'utf8'))));
  return originalPositionFor(sourceMaps.get(file), { line: frame.lineNumber + 1, column: frame.columnNumber });
}

function dominators(outgoing, incoming) {
  const count = outgoing.length, seen = new Uint8Array(count), post = [];
  const stack = [0], cursor = new Uint32Array(count);
  seen[0] = 1;
  while (stack.length) {
    const node = stack.at(-1);
    if (cursor[node] < outgoing[node].length) {
      const child = outgoing[node][cursor[node]++];
      if (!seen[child]) { seen[child] = 1; stack.push(child); }
    } else { post.push(stack.pop()); }
  }
  const order = post.reverse(), rank = new Int32Array(count).fill(-1), parent = new Int32Array(count).fill(-1);
  order.forEach((node, index) => { rank[node] = index; });
  parent[0] = 0;
  const intersect = (a, b) => {
    while (a !== b) {
      while (rank[a] > rank[b]) a = parent[a];
      while (rank[b] > rank[a]) b = parent[b];
    }
    return a;
  };
  let changed = true, iterations = 0;
  while (changed) {
    changed = false; iterations++;
    for (const node of order.slice(1)) {
      let next = -1;
      for (const predecessor of incoming[node]) if (parent[predecessor] !== -1) next = next === -1 ? predecessor : intersect(next, predecessor);
      if (parent[node] !== next) { parent[node] = next; changed = true; }
    }
    if (iterations > count) throw new Error('Dominator convergence failed');
  }
  return { parent, order, iterations };
}
// Diamond with a cycle: shared nodes belong to the common dominator.
assert.deepEqual([...dominators([[1, 2], [3], [3], [1, 4], []], [[], [0, 3], [0], [1, 2], [3]]).parent], [0, 0, 0, 0, 3]);

function analyze(snapshot) {
  const meta = snapshot.snapshot.meta, fields = meta.node_fields, stride = fields.length;
  const field = name => fields.indexOf(name), types = meta.node_types[0];
  const edgeFields = meta.edge_fields, edgeStride = edgeFields.length, edgeTypes = meta.edge_types[0];
  const count = snapshot.nodes.length / stride;
  const outgoing = Array.from({ length: count }, () => []), incoming = Array.from({ length: count }, () => []);
  const nodes = [], groups = new Map();
  let edge = 0;
  const stateProperties = new Map();
  for (let i = 0; i < count; i++) {
    const base = i * stride, type = types[snapshot.nodes[base + field('type')]], name = snapshot.strings[snapshot.nodes[base + field('name')]];
    const node = { index: i, id: snapshot.nodes[base + field('id')], type, name,
      shallowBytes: snapshot.nodes[base + field('self_size')], detachedness: field('detachedness') < 0 ? null : snapshot.nodes[base + field('detachedness')] };
    nodes.push(node);
    const key = type + ': ' + name, group = groups.get(key) || { type, name, count: 0, shallowBytes: 0 };
    group.count++; group.shallowBytes += node.shallowBytes; groups.set(key, group);
    for (let n = 0; n < snapshot.nodes[base + field('edge_count')]; n++, edge++) {
      const edgeBase = edge * edgeStride, edgeType = edgeTypes[snapshot.edges[edgeBase + edgeFields.indexOf('type')]];
      if (edgeType === 'property') {
        const name = snapshot.strings[snapshot.edges[edgeBase + edgeFields.indexOf('name_or_index')]];
        if (['pending', 'lastRenderedState', 'dispatch', 'action', 'hasEagerState', 'eagerState', 'next'].includes(name)) {
          if (!stateProperties.has(i)) stateProperties.set(i, new Map());
          stateProperties.get(i).set(name, snapshot.edges[edgeBase + edgeFields.indexOf('to_node')] / stride);
        }
      }
      if (edgeType === 'weak' || edgeType === 'shortcut') continue;
      const target = snapshot.edges[edgeBase + edgeFields.indexOf('to_node')] / stride;
      outgoing[i].push(target); incoming[target].push(i);
    }
  }
  const { parent, order, iterations } = dominators(outgoing, incoming);
  const retained = Float64Array.from(nodes, node => node.shallowBytes);
  for (let i = order.length - 1; i > 0; i--) retained[parent[order[i]]] += retained[order[i]];
  const describe = i => ({ id: nodes[i].id, type: nodes[i].type, name: nodes[i].name.slice(0, 180), shallowBytes: nodes[i].shallowBytes, modelRetainedBytes: retained[i] });
  const chain = i => {
    const result = [], visited = new Set();
    while (!visited.has(i) && i >= 0) { visited.add(i); result.push(describe(i)); if (i === 0) break; i = parent[i]; }
    return result.reverse();
  };
  const stateQueues = [...stateProperties].filter(([, props]) => props.has('pending') && props.has('lastRenderedState') && props.has('dispatch')).map(([index, props]) => {
    let next = props.get('pending'); const visited = new Set(); let pendingShallowBytes = 0, eagerFalseRecords = 0;
    while (next !== undefined && nodes[next].name !== 'null' && !visited.has(next)) {
      visited.add(next); pendingShallowBytes += nodes[next].shallowBytes;
      const update = stateProperties.get(next);
      if (nodes[update?.get('action')]?.name === 'false' && nodes[update?.get('eagerState')]?.name === 'false' && nodes[update?.get('hasEagerState')]?.name === 'true') eagerFalseRecords++;
      next = update?.get('next');
    }
    return { queueId: nodes[index].id, state: nodes[props.get('lastRenderedState')].name.slice(0, 100), pendingRecords: visited.size,
      pendingShallowBytes, eagerFalseRecords, dispatcher: nodes[props.get('dispatch')].name };
  });
  return { nodes, groups, retained, describe, chain, parent, iterations, stateQueues, reachable: order.length,
    shallowBytes: nodes.reduce((sum, node) => sum + node.shallowBytes, 0), modelRootRetainedBytes: retained[0] };
}
const before = analyze(read(label + '-heap-0.heapsnapshot'));
const after = analyze(read(label + '-heap-' + lastCycle + '.heapsnapshot'));
const beforeById = new Map(before.nodes.map(node => [node.id, node]));
const net = [...new Set([...before.groups.keys(), ...after.groups.keys()])].map(key => {
  const a = before.groups.get(key), b = after.groups.get(key);
  return { type: (b || a).type, name: (b || a).name.slice(0, 180), beforeCount: a?.count || 0, afterCount: b?.count || 0,
    countDelta: (b?.count || 0) - (a?.count || 0), shallowByteDelta: (b?.shallowBytes || 0) - (a?.shallowBytes || 0) };
});
const detached = state => state.nodes.filter(node => node.detachedness === 2 && node.type === 'native');
const newDetached = detached(after).filter(node => !beforeById.has(node.id));
const output = { label,
  graphModel: 'Snapshot dominators excluding weak and shortcut edges. Internal/hidden conditional ephemeron edges are treated as strong; this is a graph model, not full V8 GC or a browser-memory measurement. Retained subtrees overlap; do not sum ranked rows.',
  before: { nodes: before.nodes.length, reachable: before.reachable, shallowBytes: before.shallowBytes, modelRootRetainedBytes: before.modelRootRetainedBytes, detachedNativeNodes: detached(before).length },
  after: { nodes: after.nodes.length, reachable: after.reachable, shallowBytes: after.shallowBytes, modelRootRetainedBytes: after.modelRootRetainedBytes, detachedNativeNodes: detached(after).length },
  netGroups: net.sort((a, b) => b.shallowByteDelta - a.shallowByteDelta).slice(0, 25),
  stateQueues: { before: before.stateQueues, after: after.stateQueues, note: 'React-shaped state queues by snapshot properties; circular pending update count and shallow bytes, not total retained heap. Root paths are needed to attribute a queue to application code.' },
  lifecycle: net.filter(group => ['object', 'native'].includes(group.type) && /^(AbortController|AbortSignal|IntersectionObserver|ResizeObserver|MutationObserver|EventListener|Timeout|DOMTimer|Timer|blink::RegisteredEventListener)$/.test(group.name)),
  newDetached: newDetached.slice(0, 12).map(node => ({ ...after.describe(node.index), dominatorChain: after.chain(node.index) })),
  largestNewRetainers: after.nodes.filter(node => !beforeById.has(node.id) && after.parent[node.index] >= 0 && ['object', 'array', 'closure', 'native'].includes(node.type))
    .sort((a, b) => after.retained[b.index] - after.retained[a.index]).slice(0, 15).map(node => ({ ...after.describe(node.index), dominatorChain: after.chain(node.index) })),
};
const allocationFile = path.join(evidence, label + '-allocations.json');
if (fs.existsSync(allocationFile)) {
  const profile = JSON.parse(fs.readFileSync(allocationFile, 'utf8')), allocations = [];
  function visit(node, stack = []) {
    const frame = node.callFrame, next = [...stack, { functionName: frame.functionName, url: frame.url, line: frame.lineNumber + 1, column: frame.columnNumber, original: allocationSource(frame) }];
    if (node.selfSize) allocations.push({ sampledLiveBytes: node.selfSize, stack: next });
    for (const child of node.children || []) visit(child, next);
  }
  visit(profile.head);
  output.allocations = { samplingIntervalBytes: 16384, scope: 'Sampled allocations still live at stopSampling; statistical estimates, not exact retained sizes or allocation totals.',
    sampledLiveBytes: allocations.reduce((sum, node) => sum + node.sampledLiveBytes, 0), largest: allocations.sort((a, b) => b.sampledLiveBytes - a.sampledLiveBytes).slice(0, 15) };
}
const timelineFile = path.join(evidence, label + '-allocation-timeline.json');
if (fs.existsSync(timelineFile)) {
  const events = JSON.parse(fs.readFileSync(timelineFile, 'utf8')), buckets = new Map(), checkpoints = [];
  for (const event of events) {
    if (event.type === 'stats') for (let i = 0; i < event.statsUpdate.length; i += 3) buckets.set(event.statsUpdate[i], { objects: event.statsUpdate[i + 1], bytes: event.statsUpdate[i + 2] });
    if (event.type === 'lastSeen') checkpoints.push({ timestamp: event.timestamp, lastSeenObjectId: event.lastSeenObjectId,
      trackedLiveObjects: [...buckets.values()].reduce((sum, bucket) => sum + bucket.objects, 0), trackedLiveBytes: [...buckets.values()].reduce((sum, bucket) => sum + bucket.bytes, 0) });
  }
  output.allocationTimeline = { scope: 'Latest live count/size per allocation bucket, not cumulative allocated bytes. Tracking changes runtime/heap conditions; diagnostic only.', events: events.length, checkpoints };
}
fs.writeFileSync(path.join(evidence, label + '-retention.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ label, before: output.before, after: output.after, lifecycle: output.lifecycle, newDetachedNodes: newDetached.length, allocationSamples: output.allocations?.sampledLiveBytes }));
