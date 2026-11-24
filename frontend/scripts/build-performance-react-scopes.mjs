// Diagnostic-only profiling build. Run from frontend; never deploy this output.
import { build } from 'vite';
import path from 'node:path';
import assert from 'node:assert/strict';
const outDir = process.argv[2];
assert.ok(outDir?.startsWith('node_modules/.cache/performance-'));
const scopes = new Map([
  ['Navbar.tsx', ['Navbar', 'export default function Navbar()', 'function Navbar()']],
  ['ContentPage.tsx', ['ContentPage', 'export default ContentPage;', '']],
  ['App.tsx', ['App', 'export default function App()', 'function App()']],
]);
await build({
  build: { outDir, manifest: true, sourcemap: true },
  resolve: { alias: [{ find: /^react-dom\/client$/, replacement: path.resolve('node_modules/react-dom/profiling.js') }] },
  plugins: [{ name: 'diagnostic-profiler-scopes', enforce: 'pre', transform(code, id) {
    const scope = scopes.get(path.basename(id));
    if (!scope || !id.includes('/src/')) return;
    const [name, search, replace] = scope;
    assert.ok(code.includes(search), 'Profiler scope source changed: ' + name);
    return `import {Profiler as DiagnosticProfiler} from 'react';\n` + code.replace(search, replace) + `
function recordDiagnosticRender(id, phase, actualDuration, baseDuration, startTime, commitTime) {
  const records = window.__perf?.reactProfiles;
  if (records && records.length < 1000) records.push({id,phase,actualDuration,baseDuration,startTime,commitTime});
}
export default function Diagnostic${name}(props) {
  return <DiagnosticProfiler id="${name}" onRender={recordDiagnosticRender}><${name} {...props}/></DiagnosticProfiler>;
}`;
  } }],
});
