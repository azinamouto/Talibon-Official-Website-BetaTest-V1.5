// Offline correlation of navigation phases, event tails and React commit probes.
import fs from 'node:fs';
import path from 'node:path';
import { TraceMap, originalPositionFor } from '@jridgewell/trace-mapping';
const [evidence, label, dist] = process.argv.slice(2);
const report = JSON.parse(fs.readFileSync(path.join(evidence, label + '-frontend.json'), 'utf8'));
const maps = new Map();
const original = frame => {
  if (!frame.url?.startsWith('http')) return null;
  const file = path.join(dist, new URL(frame.url).pathname + '.map');
  if (!fs.existsSync(file)) return null;
  if (!maps.has(file)) maps.set(file, new TraceMap(JSON.parse(fs.readFileSync(file, 'utf8'))));
  return originalPositionFor(maps.get(file), { line: frame.lineNumber + 1, column: frame.columnNumber });
};
const scriptOriginal = script => {
  if (!script.sourceURL?.startsWith('http') || script.sourceCharPosition < 0) return null;
  const file = path.join(dist, new URL(script.sourceURL).pathname);
  if (!fs.existsSync(file)) return null;
  const prefix = fs.readFileSync(file, 'utf8').slice(0, script.sourceCharPosition), lines = prefix.split('\n');
  return original({ url: script.sourceURL, lineNumber: lines.length - 1, columnNumber: lines.at(-1).length });
};
const summary = values => {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  if (!sorted.length) return { n: 0 };
  return { n: sorted.length, p50: sorted[Math.ceil(sorted.length * .5) - 1], p95: sorted[Math.ceil(sorted.length * .95) - 1], min: sorted[0], max: sorted.at(-1) };
};
const observations = report.navigationObservations || [], warm = observations.slice(12);
const phaseRows = warm.map(row => ({ path: row.path, legacyMs: row.legacyReady - row.dispatchAt,
  inputToFirstDomMs: row.firstReady ? row.firstReady - row.inputAt : null,
  automationToInputMs: row.inputAt - row.dispatchAt,
  readinessOverwriteMs: row.firstReady ? row.legacyReady - row.firstReady : null,
  mutationCount: row.mutations.length, firstFrameMs: row.firstFrame ? row.firstFrame - row.inputAt : null }));
const events = report.probes?.eventEntries || [];
const requestRows = (report.detailedNavigation?.samples || []).slice(12);
const currentRequests = requestRows.filter(row => row.inputToRequestMs >= 0 && row.inputToRequestMs <= row.inputToReadyMs && row.responseToReadyMs >= 0);
const warmStart = warm[0]?.dispatchAt ?? Infinity;
const eventRows = events.map(event => ({ ...event, warm: event.startTime >= warmStart,
  inputDelayMs: event.processingStart - event.startTime,
  processingMs: event.processingEnd - event.processingStart,
  approximatePresentationMs: Math.max(0, event.duration - event.processingEnd + event.startTime),
  navigation: observations.find(row => event.startTime >= row.dispatchAt && event.startTime <= row.sampledAt)?.path ?? null }));
const commits = report.probes?.reactCommits || [];
const interactions = new Map();
for (const event of eventRows) {
  const previous = interactions.get(event.interactionId);
  if (!previous || event.duration > previous.duration) interactions.set(event.interactionId, event);
}
const scopedProfiles = report.probes?.reactProfiles || [];
const frames = report.probes?.animationFrames || [];
const describeFrame = frame => ({ ...frame, scripts: frame.scripts.map(script => ({ ...script, original: scriptOriginal(script) })) });
const componentGroups = new Map();
for (const commit of commits) for (const component of commit.components) {
  if (!componentGroups.has(component.name)) componentGroups.set(component.name, []);
  componentGroups.get(component.name).push(component.actualDuration);
}
const profileFile = path.join(evidence, label + '-navigation-cpu-profile.json');
const componentSources = new Map();
if (fs.existsSync(profileFile)) for (const node of JSON.parse(fs.readFileSync(profileFile, 'utf8')).nodes) {
  const source = original(node.callFrame);
  if (source?.source?.includes('/src/')) componentSources.set(node.callFrame.functionName, source);
}
const output = { label, diagnostics: report.diagnostics, warmSamples: warm.length,
  phases: Object.fromEntries(['legacyMs', 'inputToFirstDomMs', 'automationToInputMs', 'readinessOverwriteMs', 'firstFrameMs'].map(key => [key, summary(phaseRows.map(row => row[key]).filter(value => value !== null))])),
  readinessOverwrites: phaseRows.filter(row => row.readinessOverwriteMs > 1).length,
  requestPhases: { currentSamples: currentRequests.length, missingOrStaleSamples: requestRows.length - currentRequests.length,
    ...Object.fromEntries(['inputToRequestMs', 'requestDurationMs', 'responseToReadyMs'].map(key => [key, summary(currentRequests.map(row => row[key]))])) },
  phaseRows,
  events: { all: summary(events.map(event => event.duration)), warm: summary(eventRows.filter(event => event.warm).map(event => event.duration)),
    warmKeyboard: summary(eventRows.filter(event => event.warm && event.name === 'keydown').map(event => event.duration)),
    longest: eventRows.sort((a, b) => b.duration - a.duration).slice(0, 20) },
  animationFrames: [...frames].sort((a, b) => b.blockingDuration - a.blockingDuration).slice(0, 15).map(describeFrame),
  warmAnimationFrames: frames.filter(frame => frame.startTime >= warmStart).sort((a, b) => b.blockingDuration - a.blockingDuration).slice(0, 15).map(describeFrame),
  warmEventPhases: Object.fromEntries(['inputDelayMs', 'processingMs', 'approximatePresentationMs'].map(key => [key, summary(eventRows.filter(event => event.warm).map(event => event[key]))])),
  warmKeyboardEventPhases: Object.fromEntries(['inputDelayMs', 'processingMs', 'approximatePresentationMs'].map(key => [key, summary(eventRows.filter(event => event.warm && event.name === 'keydown').map(event => event[key]))])),
  slowestNavigations: warm.map((row, i) => ({ path: row.path, inputToFirstDomMs: row.firstReady - row.inputAt,
    request: currentRequests.includes(requestRows[i]) ? requestRows[i] : null,
    events: eventRows.filter(event => event.warm && event.startTime >= row.dispatchAt && event.startTime <= row.sampledAt),
    overlappingFrames: frames.filter(frame => frame.startTime < row.firstReady && frame.startTime + frame.duration > row.inputAt).map(describeFrame),
    note: 'Frame overlap is temporal correlation, not proof that all frame work delayed this navigation.' }))
    .sort((a, b) => b.inputToFirstDomMs - a.inputToFirstDomMs).slice(0, 10),
  uniqueInteractions: { all: summary([...interactions.values()].map(event => event.duration)), warm: summary([...interactions.values()].filter(event => event.warm).map(event => event.duration)) },
  react: { commits: commits.length, duration: summary(commits.map(commit => commit.actualDuration)),
    scopes: Object.fromEntries([...new Set(scopedProfiles.map(profile => profile.id))].map(id => {
      const rows = scopedProfiles.filter(profile => profile.id === id && profile.commitTime >= warmStart);
      return [id, { actualDurationMs: summary(rows.map(row => row.actualDuration)), phases: Object.fromEntries(['mount', 'update', 'nested-update'].map(phase => [phase, rows.filter(row => row.phase === phase).length])) }];
    })),
    components: [...componentGroups].map(([name, durations]) => ({ name, original: componentSources.get(name), ...summary(durations), inclusiveTotalMs: durations.reduce((a, b) => a + b, 0) })).sort((a, b) => b.inclusiveTotalMs - a.inclusiveTotalMs).slice(0, 20),
    largestCommits: [...commits].sort((a, b) => (b.actualDuration || 0) - (a.actualDuration || 0)).slice(0, 10) },
  note: 'Navigation readiness is first expected DOM text, not finished paint/animation. Legacy readiness may be overwritten by later mutations. Event duration is quantized and presentation is approximate; not field INP. React scopes use actual Profiler callbacks in a diagnostic build. Raw fiber duration fields can retain prior values across bailouts and are not render counts. Inclusive durations overlap; do not add totals or compare profiling-build scores to production.' };
fs.writeFileSync(path.join(evidence, label + '-navigation-probes.json'), JSON.stringify(output, null, 2) + '\n');
console.log(JSON.stringify({ phases: output.phases, readinessOverwrites: output.readinessOverwrites, events: output.events, react: { commits: output.react.commits, duration: output.react.duration, scopes: output.react.scopes } }));
