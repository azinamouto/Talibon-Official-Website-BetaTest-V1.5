# TalGov R2.1 performance pass 3 — CPU and memory

Branch: perf/talgov-r21-20261123. Starting SHA: 854aa06afa3004f5530f826bc8272c304db4c6c3. Final SHA: commit containing this report, supplied in the handoff. Previous commits and other worktrees are preserved.

This increment avoids unused Motion layout projection for ordinary transitions while preserving animation props, timing, final styles, navigation and public content. The two lazy legislative collections retain full Motion for their existing layout animations. No dependency, backend, database, migration, environment, staging-recovery, hosted configuration or deployment changes were made. No merge or push occurred.

## CPU evidence and implementation

The historical 15.4% long-task p95 increase was a five-context maximum driven by the traced first load. Its largest layout was 2268.9 ms inside a 2637.6 ms animation-frame callback; the source-mapped dominant sampled frame was Motion create-projection-node.mjs:262 reading window.innerWidth. That DOM read forces synchronous native layout; its sampled attribution is not pure JavaScript arithmetic time. The trace also included 1089.9 ms module evaluation and React render/commit work.

All five new starting-version traces identified the same viewport-read hotspot. The exact historical difference did not reproduce in the new workstation period: the unchanged starting version is faster. We therefore do not attribute that percentage solely to the previous changes or compare old-period figures directly with this increment.

The implementation uses synchronous LazyMotion domAnimation and m components for 20 built ordinary-transition consumers. Ordinances/resolutions keep full Motion because their bare layout props need projection. Unbuilt legacy import edits were dropped. No animation removal, homepage lazy loading, new prefetch, data cache or speculative memoization was added.

The primary starting trace has a 1315.2 ms forced layout inside Motion’s 1682.2 ms animation-frame batch. The viewport-read hotspot disappears from final sampled rankings. The final first trace still has 2752.3 ms inclusive layout (largest 933.1 ms), 659.3 ms style updates, 49.4 ms paint, 590.8 ms module evaluation and a 1130.7 ms largest function callback. Remaining React frames include renderWithHooks, completeWork and attribute initialization. Totals overlap and cannot be added as critical-path stages. The app uses createRoot: this is client render/commit work, not measured hydration.

## Equivalent local measurements

Node 22.16.0, Edge 158.0.4370.33, Vite production manifest/source maps, local gzip, 4× CPU slowdown, configured 1.6 Mbps/150 ms network and 120 ms API fixtures. Five fresh 390×844 contexts; 200 profile/history navigations at 1280×900; five warmup cycles; 100 memory cycles with 450 ms settled waits and forced GC. The same 300 ms focus dwell is excluded. Routing disables HTTP caching; imported modules remain warm. External fonts/images/video/iframe remain blocked. No heavy builds/tests ran concurrently with benchmarks.

Primary pair (milliseconds unless stated)

| Metric | Before | After |
| --- | ---: | ---: |
| LCP p50 / p95 | 6868.0 / 6972.0 | 5328.0 / 6372.0 |
| Cold accumulated long-task p50 / p95 | 4700.0 / 5485.0 | 2302.0 / 2681.0 |
| Warm navigation p50 / p95 | 334.5 / 465.4 | 262.0 / 404.5 |
| Warm maximum | 1739.1 | 541.1 |
| Cold CLS max | 0 | 0 |
| Observed event duration p95 / max | 40 / 128 | 32 / 224 |

LCP p50 changed -22.4%; long-task p95 -51.1%; warm navigation p50 -21.7%. Warm timing ends at content-ready DOM observation, not completion of painting/entrance animation. Event durations are not field INP.

Short reverse-order interaction confirmation (40 warm navigations each)

| Metric | Before | After |
| --- | ---: | ---: |
| Warm navigation p50 / p95, ms | 212.2 / 233.8 | 215.3 / 248.0 |
| Observed event duration p95 / max, ms | 80 / 80 | 48 / 48 |

The primary event maximum increases 128 → 224 ms despite lower p95. It is an observed tail regression, not field INP; the short repeat is a separate smaller run and cannot erase that result or certify the ≤200 ms field target.

Full reverse-order navigation confirmation (200 warm samples / 100 cycles each)

| Metric | Before | After |
| --- | ---: | ---: |
| Warm navigation p50 / p95, ms | 215.3 / 267.3 | 217.0 / 261.7 |
| Observed event duration p95 / max, ms | 24 / 64 | 40 / 88 |
| Forced-GC start → end, bytes | 5572472 → 6331900 | 5535368 → 6283252 |
| Heap growth, bytes | 759428 | 747884 |

The short warm p95 regresses 14.2 ms (6.1%). In the full repeat, p50 increases 1.7 ms (0.8%) and p95 decreases 5.6 ms (2.1%): effectively near-neutral, rather than repeating the primary 21.7% median gain. Event p95/max in this full block rise 24/64 → 40/88 ms. Those tails remain within 88 ms, but do not cancel the primary 224 ms observation. The change is retained for repeatedly measured cold CPU/LCP gains; broad warm-navigation or regression-free interaction claims are unsupported.

Separate five-context cold checks: LCP p50/p95; CPU p50/p95, ms

| Metric | Before | After |
| --- | ---: | ---: |
| All five traced/profiled | 5508.0 / 6752.0; 4074.0 / 4285.0 | 4516.0 / 5432.0; 1659.0 / 1849.0 |
| Reverse order: final then starting | 4612.0 / 5988.0; 3057.0 / 4606.0 | 4008.0 / 5376.0; 1611.0 / 1871.0 |

Compare within each instrumentation/order block. Five samples do not establish a stable field p95 or confidence interval.

## Why LCP remains high

Final primary LCP is hero H1 text with empty resource URL and loadTime 0. The existing external font stylesheet uses display=swap but is blocked in this lab. Hosted font, image and video costs remain unknown.

Text critical-path diagnostic p50 / p95, ms

| Metric | Before | After |
| --- | ---: | ---: |
| Document TTFB | 173.8 / 184.5 | 164.3 / 190.2 |
| Entry resource duration | 1302.3 / 1306.9 | 1279.8 / 1323.2 |
| Entry response-end → LCP | 5217.1 / 5367.8 | 3772.8 / 4774.2 |

The final row includes execution, scheduling and rendering, not pure layout delay. TTFB is local emulated latency, not hosted backend latency. Large eager JS, React construction and native style/layout remain measured costs. Homepage API reads start after substantial client work; no evidence justified combining differently filtered feeds.

Built JS: raw / gzip / Brotli bytes

| Metric | Before | After |
| --- | ---: | ---: |
| Eager entry | 610160 / 189668 / 161247 | 610606 / 189399 / 161338 |
| All chunks | 1402929 / 436661 / 370068 | 1403376 / 436498 / 370347 |
| Chunk count | 53 | 53 |

Entry gzip changes by -269 bytes and total gzip by -163 bytes; raw/Brotli are slightly larger. No material payload-reduction claim is supported. Full layout features remain available for the two collections. Primary API requests: 219 → 219. Abandoned profile reads still record net::ERR_ABORTED.

## Retention and allocation

Primary forced-GC JS heap, 100 cycles

| Metric | Before | After |
| --- | ---: | ---: |
| Start → end, bytes | 5552996 → 6291588 | 5539084 → 6281800 |
| Growth, bytes | 738592 | 742716 |
| Checkpoint used-heap p50 / p95, bytes | 6027512.0 / 6291588.0 | 6038332.0 / 6281800.0 |
| DOM nodes, checkpoint range | 404–404 | 404–404 |
| CDP JS listeners, range | 211–211 | 210–210 |

Heap percentiles summarize the 11 time-ordered GC checkpoints, not independent endpoint repetitions or exact dominator retained sizes. Ending heap changes by -9788 bytes; growth changes by 4124 bytes. No meaningful memory reduction or zero-growth claim is supported.

Snapshot dominators exclude weak/shortcut edges and treat conditional internal ephemeron edges as strong. This graph model includes native snapshot nodes, unlike Runtime JS heap usage; ranked retained subtrees overlap and must not be summed. Both primary versions retain 11 detached native nodes at both endpoints. Newly observed dropdown nodes are dominated by inspector InjectedScript handles; their IDs change rather than accumulating. Controllers, observers and native listeners remain constant.

Final net instruction-stream shallow growth is 444800 bytes; compiled metadata grows 134224 bytes. Eight hundred inspector network-resource records add 236800 native shallow bytes. Other leading dominators reach browser matched-style caches and performance entries. These distinguish tooling/JIT/browser caches from an accumulating DOM/listener leak, but do not prove every byte of growth is legitimate or that the app is leak-free. No active public response cache was added; the unused API cache was left untouched.

Allocation diagnostics retain the same routes/throttling while clearing benchmark buffers/resource timings and enabling 16 KiB live-allocation sampling, allocation timelines and three GC probes per checkpoint. Tracking changes heap/runtime conditions; their timings cannot replace primary navigation results.

Allocation diagnostic

| Metric | Before | After |
| --- | ---: | ---: |
| First GC probe start → end, bytes | 5625228 → 6410376 | 5589832 → 6309964 |
| First-probe growth, bytes | 785148 | 720132 |
| Third GC probe start → end, bytes | 5576136 → 6361548 | 5540744 → 6309964 |
| Within-checkpoint GC range p50 / p95, bytes | 0.0 / 49296.0 | 0.0 / 51456.0 |
| Sampled live-allocation estimate, bytes | 230212 | 182056 |

The second GC sometimes releases roughly 49–51 KiB that the first probe still counts; second and third readings agree at every checkpoint. Growth remains after the third probes, so GC timing alone does not remove it. Clearing instrumentation buffers also does not flatten the diagnostic curve.

Live allocation buckets show object counts decreasing by 1071 before and 1194 after, while tracked bytes increase 531340 / 527324 bytes. These bucket measurements include tracking effects and are not interchangeable with Runtime heap or snapshot dominators.

Source-mapped surviving samples include React Router handleLoaders/getMatchesToLoad, React render/effect/context work, Motion animation/presence state, BaseLayout.tsx:18 navigation-menu state updates and Playwright selector/text/element-state helpers. The candidate also samples the benchmark PerformanceObserver. Each sample estimates one or two approximately 16 KiB buckets; it does not identify an accumulating leak by itself. Leading new diagnostic dominators include compiled-script external source strings and browser matched-style caches. Observer/controller/native-listener and detached-native counts stay constant. No new lifecycle cleanup is justified by these paths.

Full sampled stacks, live allocation buckets, GC probes and dominator chains are tracked. Sampling can miss small leaks; positive curves remain, and no minimally instrumented long-run plateau or total-browser-memory qualification is claimed.

## Verification, reproduction and readiness

Passed 63 React tests across 13 focused files, 17 Node tests, final type/lint and production build. Browser coverage combines 29 passing original cases and two passing legislative reruns. Initially those new tests focused a closed About dropdown; their setup was corrected without an application change. Keyboard search/exit, animation completion under both motion preferences, public retry/abort, legislative filtering/layout, responsive slideshow and staff guards passed. Scroll CLS: 0.005728 at 390px and 0.007199 at 1280px. Existing large-entry and mixed GovernmentServicesView-import build warnings remain.

Integrity checks recompute quantiles/entry graphs/bundle totals, match 21 changed source files and all 125 built application sources per revision to build maps, and verify 74 raw artifact hashes. Baseline maps match Git at the starting SHA; candidate maps match current source, normalizing CRLF/LF and the leading UTF-8 BOM that the bundler strips. The first expanded check flagged that BOM representation; it passed after normalization without an application change. Full samples, conditions and hashes are in [performance-20261124-pass3/measurements.json](performance-20261124-pass3/measurements.json). Raw evidence stays local/ignored under docs/r2/evidence/performance-20261124-pass3/.

Build each revision with identical dependencies and vite build --manifest --sourcemap. The immutable baseline is frontend/node_modules/.cache/performance-20261124-pass3-baseline/dist, built from the starting SHA. Run benchmarks separately from builds/tests:

    node frontend/scripts/benchmark-performance.mjs baseline frontend/node_modules/.cache/performance-20261124-pass3-baseline/dist --trace --long --heap-snapshots --output docs/r2/evidence/performance-20261124-pass3/paired
    node frontend/scripts/benchmark-performance.mjs after frontend/dist --trace --long --heap-snapshots --output docs/r2/evidence/performance-20261124-pass3/paired

Cold checks add --cold-only --trace-all; reverse checks use --cold-only --trace. Allocation checks use --navigation-only --long --heap-snapshots --allocation-profile --allocation-timeline --clean-instrumentation --gc-probes. Offline analysis uses analyze-performance.mjs evidence label dist and analyze-heap-retention.mjs evidence label dist; pass the matching immutable/current build for allocation source maps.

The interaction confirmation runs --navigation-only without --long, candidate then baseline, in interaction-repeat/: the same routes/throttling/assets, 40 warm samples and 20 memory cycles. Do not substitute its timings for the primary 200-sample/100-cycle pair.

The full reverse navigation confirmation uses --navigation-only --long --heap-snapshots in navigation-confirmation/, candidate then baseline: identical 200 warm navigations, 100 memory cycles, fixture and settled-GC rules, with cold contexts omitted.

Retain this increment for code review: cold CPU/LCP gains repeat with trace attribution. The primary warm pair improves, but the full reverse navigation pair is near-neutral and the short pair has a tail regression; no uniform warm benefit or regression-free interaction claim is made. No functional regression was retained. Merge should follow review and explicit approval; hosted release qualification is not established. Primary LCP ≤2.5 s, warm p95 ≤300 ms and zero heap growth remain unmet. Field INP/external delivery are unmeasured; existing provider/audit/staging blockers are unresolved.

Next: profile remaining eager React/native layout, establish a minimally instrumented heap plateau and measure realistic data, assets and real mobile devices. No backend/MFA/private-download/audit-write integration suite is represented as rerun. Rollback is the inverse of this commit; no database/environment steps apply.
