# TalGov R2.1 pass 4 — evidence-driven profiling

Recommendation: **NEEDS FURTHER WORK** for performance/release qualification. The scoped queue and asset changes are candidates for code review; local results do not establish release readiness. Starting SHA: `60656ee0444da5b413434a9fa9019eefb8c9f7ba`. Branch: `perf/talgov-r21-20261123`. Final SHA is the commit containing this report, supplied in the handoff.

## Retained changes and evidence

`BaseLayout` previously dispatched `setNavigationOpen(false)` on every pathname change, even when already closed. The surrounding UI provider does not render for ordinary route changes, so React's eager-bailout queue retained these records. The font/portrait-only snapshot has **51 → 1,051 pending updates after 500 cycles**, exactly 1,000 additional records / **40,000 shallow bytes**. Each has `action:false`, `hasEagerState:true`, `eagerState:false`. Its root path reaches a live Navbar closure, bound state dispatcher, state queue and circular `pending/next` records. This is app-triggered linear retention until the provider next renders, distinct from JIT/cache growth. `object-retainer-paths.json` preserves the property/root evidence.

The fix tracks the last handled pathname and closes the menu only when open. Route changes still close it; reopening, unrelated notifications and query-only changes preserve it. Final snapshots and tests below qualify this separately from the historical asset-only build. No provider setter rewrite or data cache was added.

The existing Google Fonts response is served as a local stylesheet, removing a blocking stylesheet-origin DNS/TLS dependency. Its complete 101 font-face declarations preserve Inter, Montserrat, Outfit, Plus Jakarta Sans and JetBrains Mono, requested weights, Unicode subsets, `font-display: swap` and the same 24 HTTPS WOFF2 URLs. Font binaries still use `fonts.gstatic.com`; its existing preconnect remains. No preload, additional prefetch, dependency or data cache was added. The CSS response is pinned; future font updates require reviewing a refreshed complete response.

A hero-font preload was considered but not added: in four of the first five final contexts, observed text LCP precedes completion of the Outfit request. Earlier font delivery might improve final typography, but these measurements do not establish it as the next LCP fix. The retained change removes the measured stylesheet blocker without adding speculative requests.

The same public-domain Carlos P. Garcia header portrait now uses a local 256×362 WebP: 1,148,906 → 16,448 body bytes, **98.57% smaller**. The crop, display dimensions and alternative text are preserved, with intrinsic dimensions and asynchronous decoding. A comparison at three times display size was inspected. Provenance and exact hashes are recorded alongside both assets and in the measurements.

In an image-only cold outlier, LCP was 19,496 ms: document response 176.4 ms, entry JavaScript response-end 1,658.7 ms, font stylesheet response-end 12,354.5 ms. CDP recorded 11,198.6 ms stylesheet DNS time. The blocking stylesheet precedes the module script. This justified changing delivery, rather than assuming that all delay was JavaScript execution. The outlier is preserved, not removed from its original trial.

React memoization was reverted. Diagnostic Profiler callbacks reduced Navbar warm update p95 28.4 → 17.3 ms and inclusive App p95 58.9 → 44.0 ms, but production benefits did not repeat. The rejected combined trial's 200-sample input-to-content p95 improved 373.5 → 359.2 ms; its reverse 40-sample confirmation regressed 274.1 → 324.1 ms (+18.2%). Its all-event maximum also rose 128 → 224 ms. Those results belong to the rejected build, not the final source. No memoization or speculative lifecycle cleanup remains; the queue fix follows an attributed retaining path.

## Conditions and comparisons

Node 22.16.0, Edge 158.0.4370.33; Vite production manifest/source maps, same installed dependencies. Timing runs use 4× CPU slowdown, 150 ms configured latency, throughput 209,715.2 bytes/s (the original 1.6×1024²/8 setting, approximately 1.68 decimal Mbps), gzip local HTML/JS/CSS/SVG and 120 ms API fixtures. Cold viewport 390×844, DPR 1; warm viewport 1280×900. Fresh contexts and routing disable HTTP caching; warm imported modules remain loaded. No owned heavy builds, tests or downloads ran concurrently with benchmarks. Uncontrolled workstation activity, thermal effects and external-origin variability remain limitations.

Final cold comparisons use two opposite-order pairs, five fresh contexts per version per pair, and a 20-second observation after navigation commit, without CPU sampling. Existing public fonts, images and video hosts are allowed, including NCDA. Foreign APIs remain prohibited and the map iframe is blocked. Asset errors/pending media are retained. Warm comparisons use two opposite-order pairs of 40 samples, five warmups, the same routes and 300 ms intent dwell excluded from timing; external assets are blocked in these warm runs. These are complementary diagnostics, not complete hosted qualification.

Quantiles use nearest rank. Five-context cold p95 is the maximum, not a reliable field tail. Do not pool unlike instrumentation, pacing or asset rules. Primary navigation starts before automation dispatch; input-to-first-content removes automation delay and ends at DOM text readiness, before completion of painting or animation. Event durations are quantized observations at a ≥16 ms threshold, not field INP.

Current queue+font+portrait real-asset cold results, milliseconds (p50 / p95):

| Metric | Pair 1 baseline → current | Pair 2 current-first baseline → current |
| --- | ---: | ---: |
| LCP | 5432 / 5892 → 3392 / 4004 | 5224 / 5960 → 3484 / 4064 |
| Accumulated cold long tasks | 1125 / 1382 → 1270 / 1770 | 1132 / 1431 → 1143 / 1290 |

LCP p50 improves 37.6% / 33.3%, and p95 32.0% / 31.8%. Ranges: baseline 5360–5892 / 5204–5960 ms; current 3336–4004 / 3444–4064 ms. LCP ≤2.5 seconds remains unmet. Cold long-task p50 increases 12.9% / 1.0%; p95 **regresses 28.1%** in pair 1 and improves 9.9% in pair 2. The candidate's long-task median shifts 10.0% and p95 27.1% across equivalent blocks. No CPU improvement or regression-free cold-tail claim is supported. Delivery benefits repeat, while the first CPU tail remains a recorded limitation rather than being erased by the reverse block.

The unchanged baseline's cold LCP median is 45.2% / 52.6% below the preceding historical blocks below. This period shift cannot be attributed to candidate code. Workstation/origin/cache variability prevents precise field-tail or release claims even with two opposite-order pairs.

Current queue+font+portrait warm navigation with foreign assets blocked, milliseconds (p50 / p95):

| Metric | Pair 1 baseline → current | Pair 2 current-first baseline → current |
| --- | ---: | ---: |
| Dispatch-to-content | 204.9 / 232.8 → 213.2 / 261.0 | 212.6 / 238.6 → 202.6 / 237.0 |
| Input-to-content | 186.9 / 208.8 → 190.0 / 234.3 | 191.6 / 214.1 → 187.1 / 218.9 |
| All observed events | 16 / 56 → 16 / 48 | 16 / 40 → 16 / 72 |
| Dispatch maximum | 237.6 → 284.0 | 247.9 → 274.3 |
| Event maximum | 56 → 48 | 40 → 72 |

Dispatch p95 regresses **12.1% / 28.2 ms** in pair 1 and improves only 0.7% in pair 2. Input p95 regresses 12.2% / 25.5 ms and 2.2% / 4.8 ms. Medians move in opposite directions and both dispatch maxima increase. Event tails also move in opposite directions. No uniform warm or interaction benefit is claimed. Both final fixture runs have dispatch p95 below 300 ms, as do their unchanged baselines; this does not certify representative mobile/hosted navigation. Each run preserves 59 API reads and the abandoned profile request's abort. No new request cache/freshness change explains the timing.

Complementary real-asset warm navigation, milliseconds (p50 / p95):

| Metric | Pair 1 baseline → current | Pair 2 current-first baseline → current |
| --- | ---: | ---: |
| Dispatch-to-content | 429.0 / 724.2 → 411.6 / 706.5 | 423.6 / 562.6 → 418.9 / 673.8 |
| Input-to-content | 365.6 / 631.1 → 358.8 / 658.7 | 368.0 / 492.9 → 368.5 / 568.6 |
| Observed events | 24 / 64 → 24 / 48 | 24 / 48 → 24 / 88 |
| Dispatch maximum | 874.0 → 893.3 | 595.7 → 894.5 |
| Event maximum | 192 → 104 | 184 → 176 |

These two opposite-order desktop pairs allow real public assets under the same CPU/network/route/fixture rules. After five warmups, currently requested fonts settle via `document.fonts.ready`, without requesting extra faces. Both builds have 101 faces, no requested-font errors, and 12/11 loaded faces respectively; unused faces remain unloaded. Image failures and pending/canceled media remain recorded. This is complementary evidence, not physical-mobile or hosted qualification, and is not pooled with blocked-asset timing.

Dispatch medians decrease 4.1% / 1.1%, but p95 improves 2.4% in pair 1 and **regresses 19.8% / 111.2 ms** in pair 2. Input p95 regresses 4.4% / 27.6 ms and 15.4% / 75.7 ms. Both dispatch maxima increase; event p95 moves in opposite directions. There is no broad warm/interaction benefit, and representative warm p95 ≤300 ms is not established. The unchanged baseline's p95 shifts 22.3% between these equivalent blocks. Workstation-period differences also prevent attributing the larger real-versus-blocked timing gap solely to fonts/images. Each run still has 59 API reads and preserves stale-request abort. Matched diagnostic traces below investigate work classes rather than erasing these production tails.

Historical font/portrait-only trials remain in the measurements, without relabeling them as current source. Their cold LCP p50/p95 was 9916/10316 → 7304/8772 ms and 11016/12344 → 7448/8872 ms. Warm dispatch p95 was 526.7 → 490.7 and 500.7 → 492.3 ms, with opposite-direction median changes and mixed event tails. Earlier unchanged-baseline image-only warm p95 was 402.4/426.3 ms, versus the current period's 232.8/238.6 ms. These temporal shifts cannot be attributed to candidate code or pooled into a release score. Complete historical samples and the rejected memoization trial remain recorded.

## CPU, layout and scheduling findings

Trace analysis now selects the measured renderer using its navigation mark/module evaluation. A trace can include an original blank-tab renderer; selecting the first metadata record incorrectly omitted application layout. Corrected analysis is retained with renderer identity. Source-map matching is checked separately.

The baseline first-navigation trace records a 112 ms keydown, 95.1 ms processing. Source-mapped sampled work includes React Router `handleLoaders`, `getDataStrategyMatchLazyPromises`, `startNavigation`, `navigate`, `createClientSideRequest`, `getMatchesToLoad`, and native `fetch`; clipped FunctionCall work is 87.3 ms. No Layout/UpdateLayoutTree occurs inside that input-processing window. It is synchronous routing/request setup, not measured hydration or a forced-layout explanation for the keydown. The app uses `createRoot`.

Across the two initial routes, the baseline trace subsequently records 304.7 ms inclusive Layout (largest 176.5), 255.5 ms style recalculation (largest 52.6), and 147.1 ms Paint. In the earlier 200-warm-navigation baseline trace, largest Layout is 14.4 ms while largest UpdateLayoutTree is 163.3 ms. Warm long-animation-frame scripts map to React Scheduler `performWorkUntilDeadline` and Motion's frame batcher; sampled frames also identify React rendering/commit work. Their recorded forced-style/layout duration is zero in the inspected warm frames. Native rendering still misses frame budgets; removing an unproven DOM read would not explain those costs.

The new rejected-build 224 ms observation is the first keydown/click interaction to `/about/profile`, before warmup: keydown processing 191.9 ms, input delay 9.6 ms and approximate presentation 22.5 ms. Warm tracing starts later, so the exact 224 ms event has no matching CPU sample window. Later first-navigation traces identify the work class, not that historical event's exact stack. The pass 3 historical 224 ms event likewise cannot be identified retroactively.

Profiler scope durations overlap and must not be summed. Raw Fiber `actualDuration` can retain values after a bailout, so raw Fiber rows are not render counts. Actual scoped callbacks record 91 Navbar/App updates and 80 ContentPage callbacks in both diagnostic versions. No deployed profiling build is used for final timing claims.

Matched real-asset cold diagnostic trace, inclusive ms (not production timing):

| Phase | Baseline | Current |
| --- | --- | --- |
| Layout | {"name":"Layout","count":29,"inclusiveMs":1610.166,"largestMs":462.054} | {"name":"Layout","count":24,"inclusiveMs":1687.606,"largestMs":511.089} |
| UpdateLayoutTree | {"name":"UpdateLayoutTree","count":889,"inclusiveMs":933.385,"largestMs":81.146} | {"name":"UpdateLayoutTree","count":951,"inclusiveMs":1099.224,"largestMs":106.289} |
| Paint | {"name":"Paint","count":137,"inclusiveMs":107.787,"largestMs":9.575} | {"name":"Paint","count":119,"inclusiveMs":102.042,"largestMs":12.859} |
| v8.evaluateModule | {"name":"v8.evaluateModule","count":1,"inclusiveMs":188.03,"largestMs":188.03} | {"name":"v8.evaluateModule","count":1,"inclusiveMs":226.553,"largestMs":226.553} |

Matched real-asset warm trace work within input-to-first-content windows (p50 / p95 ms):

| Phase | Baseline | Current |
| --- | --- | --- |
| Layout | 1.0 / 1.9 | 0.8 / 3.1 |
| UpdateLayoutTree | 0.2 / 0.8 | 0.2 / 0.4 |
| FunctionCall | 47.2 / 71.2 | 38.5 / 56.1 |

Source-mapped dominant sampled cold frames: baseline: {"samples":77,"sampledSelfMs":125.99299999999994,"functionName":"","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-CJ5wTUgY.js","lineNumber":0,"columnNumber":0,"original":{"source":null,"line":null,"column":null,"name":null}}; {"samples":27,"sampledSelfMs":43.854,"functionName":"od","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-CJ5wTUgY.js","lineNumber":48,"columnNumber":47959,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":4333,"column":9,"name":"renderWithHooks"}}; {"samples":11,"sampledSelfMs":17.237,"functionName":"sw","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-CJ5wTUgY.js","lineNumber":48,"columnNumber":85548,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":7955,"column":9,"name":"completeWork"}}; {"samples":10,"sampledSelfMs":16.901,"functionName":"Sa","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-CJ5wTUgY.js","lineNumber":48,"columnNumber":5394,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":950,"column":9,"name":"setValueForAttribute"}}; {"samples":10,"sampledSelfMs":15.229000000000001,"functionName":"ja","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-CJ5wTUgY.js","lineNumber":48,"columnNumber":5678,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":970,"column":9,"name":"setValueForKnownAttribute"}}

after: {"samples":84,"sampledSelfMs":136.56,"functionName":"","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-BzfLR3q9.js","lineNumber":0,"columnNumber":0,"original":{"source":null,"line":null,"column":null,"name":null}}; {"samples":33,"sampledSelfMs":54.307,"functionName":"od","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-BzfLR3q9.js","lineNumber":48,"columnNumber":47959,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":4333,"column":9,"name":"renderWithHooks"}}; {"samples":18,"sampledSelfMs":29.54,"functionName":"Sa","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-BzfLR3q9.js","lineNumber":48,"columnNumber":5394,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":950,"column":9,"name":"setValueForAttribute"}}; {"samples":12,"sampledSelfMs":20.434,"functionName":"sw","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-BzfLR3q9.js","lineNumber":48,"columnNumber":85548,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":7955,"column":9,"name":"completeWork"}}; {"samples":12,"sampledSelfMs":20.119,"functionName":"ja","scriptId":"5","url":"http://127.0.0.1:5198/assets/index-BzfLR3q9.js","lineNumber":48,"columnNumber":5678,"original":{"source":"../../node_modules/react-dom/cjs/react-dom-client.production.js","line":970,"column":9,"name":"setValueForKnownAttribute"}}. Traces identify work classes; inclusive categories overlap and must not be summed. Sampling changes costs and cannot erase untraced p95 regressions or establish their exact historical stacks.

| LCP subpart / critical-path diagnostic, ms | Baseline p50 / p95 | Current p50 / p95 |
| --- | --- | --- |
| ttfbMs | 159.7 / 168.9 | 158.4 / 166.3 |
| resourceLoadDelayMs | 0.0 / 0.0 | 0.0 / 0.0 |
| resourceLoadDurationMs | 0.0 / 0.0 | 0.0 / 0.0 |
| renderDelayMs | 5273.4 / 5723.1 | 3235.6 / 3837.7 |
| Entry loading | 1272.8 / 1283.3 | 1276.5 / 1304.5 |
| Entry end → LCP | 3902.3 / 4390.7 | 1863.8 / 2420.2 |
| Font CSS delivery | 2663.8 / 2713.6 | 204.4 / 214.9 |
| Portrait delivery | 14577.4 / 14695.9 | 298.3 / 312.5 |

H1 text LCP has no image-resource URL: its standard resource subparts are zero; render delay includes JS/CSS/font dependencies, scheduling and rendering. Marginal percentiles must not be added. TTFB is local emulated-server latency. Real-asset errors and pending/canceled video prevent complete delivery qualification; no hosted or field-INP conclusion is claimed.

Current production JavaScript bundles, raw / gzip / Brotli bytes:

| Metric | Starting SHA | Queue+font+portrait |
| --- | ---: | ---: |
| Eager entry | 610606 / 189399 / 161338 | 610687 / 189445 / 161257 |
| All JS chunks | 1403376 / 436498 / 370347 | 1403457 / 436523 / 370078 |
| Chunk count | 53 | 53 |

Entry raw/gzip increase 81/46 bytes; total gzip increases 25 bytes, while Brotli decreases slightly. There is no material JS-payload reduction. The static font stylesheet is 38,798 raw / 1,432 gzip / 1,073 Brotli bytes, preserving the complete upstream faces. Portrait savings are measured asset-body bytes, distinct from JS. Final cold CLS is 0.010085 in both versions/pairs; no field CLS certification is claimed.

## Memory retention

Minimal memory measurements use a separate Edge profile and raw CDP: no Network/Debugger, Playwright selectors, observers, allocation tracking, snapshots or per-navigation CDP evaluation. After 25 warmups, the same profile/history Link sequence runs 1,000 cycles in 100-cycle batches, with 450 ms settled waits and three forced GCs per checkpoint. CPU remains 4×, with no network emulation and foreign assets DNS-blocked. History/resource buffers stay at native defaults. This pacing differs from the timing benchmark.

Current memory qualification uses two opposite-order pairs of fresh profiles. Both revisions use the same out-of-page durable receipts and 300-second transport watchdog, with each route's 30-second deadline unchanged. Endpoint snapshots remain separate 500-cycle diagnostics; checkpoint quantiles summarize time-ordered observations rather than independent endpoint repetitions.

Reverse-order completed memory retry (candidate then baseline), bytes:

| Metric | Baseline | Current |
| --- | --- | --- |
| Start → end | 4439684 → 5433224 | 4448152 → 5192120 |
| Growth | 993540 | 743968 |
| Checkpoint p50 / p95 | 5406608 / 5533868 | 5160980 / 5192120 |
| Last 500-cycle growth | -100644 | 31140 |

The original reverse attempt failed before its first100-cycle checkpoint with CDP socket closed and an8,396-byte initial GC spread. Its partial data is excluded. The completed retry adds only out-of-page stderr/close/exit diagnostics and a failure-only localhost browser probe; launch flags, client helper, pacing and GC remain unchanged. Positive late growth still prevents a flat-plateau or zero-growth claim.

First current forced-GC pair (baseline then candidate), bytes:

| Metric | Baseline | Queue+font+portrait |
| --- | ---: | ---: |
| Start → end, 1000 cycles | 4456240 → 5346216 | 4446508 → 5190556 |
| Growth | 889976 | 744048 |
| Checkpoint heap p50 / p95 | 5307356 / 5422624 | 5160976 / 5190556 |
| Last 500-cycle net change | +67596 | +29580 |
| DOM nodes, checkpoint range | 375–375 | 368–368 |
| Listeners, checkpoint range | 187–187 | 187–187 |
| Maximum within-checkpoint GC spread | 0 | 0 |

Endpoint heap is 155,660 bytes lower (−2.9%), and growth 145,928 bytes lower (−16.4%). Both curves still have positive late growth; a flat plateau and zero-memory-growth target are not proved. The seven-node difference is not claimed as an application memory benefit. The three GC readings agree throughout, so repeated-GC variability does not erase the positive late growth. Timing/elapsed batch differences and native/JIT caches prevent attributing the whole endpoint difference to the fixed queue.

Historical minimally instrumented baseline and font/portrait-only trials follow; none is relabeled as the final queue source.

The baseline 0→1000 curve is 4,450,640 → 5,276,384 bytes (+825,744). It peaks at 5,320,416 at cycle 300 and falls to 5,205,288 at 500, then adds 71,096 bytes over the final 500 cycles. DOM nodes remain 375, listeners 187, history 50, resource timing buffer 250 and settled animations zero. The three GC readings agree at every checkpoint. GC variability alone does not erase growth; a flat plateau is not proved.

The first final-candidate attempt stopped after cycle 700 with `CDP socket closed`, and produced no complete report. Its logged heap went 4,437,852 → 5,226,596 bytes; this partial result is not substituted for a completed 1,000-cycle comparison. The original harness did not record browser exit or durable checkpoints, so the transport failure's cause is unresolved. A fresh retry adds out-of-page checkpoint/failure receipts and increases only the long batch's Runtime.evaluate transport watchdog from 120 to 300 seconds; the client helper, 30-second per-route deadline, sequence, batch size, settling and GC rules are unchanged. Successful baseline batches are unaffected by this watchdog distinction.

Historical font/portrait-only minimal forced-GC memory comparison, bytes; these are not final queue-source measurements:

| Metric | Baseline | Final retry |
| --- | ---: | ---: |
| Start → end, 1000 cycles | 4450640 → 5276384 | 4461360 → 5431056 |
| Growth | 825744 | 969696 |
| Checkpoint heap p50 / p95 | 5227008 / 5320416 | 5400740 / 5538272 |
| Peak | 5320416 at 300 | 5538272 at 500 |
| Last 500-cycle net change | +71096 | −107216 |
| DOM nodes, checkpoint range | 375–375 | 368–368 |
| Listeners, checkpoint range | 187–187 | 187–187 |
| Maximum within-checkpoint GC spread | 0 | 492 |

The final endpoint is 154,672 bytes larger (+2.9%) and growth is 143,952 bytes larger (+17.4%). Those are recorded regressions against the primary baseline, not a measured memory improvement. The final curve falls after its peak, but cycles 600→1000 still add 71,400 bytes. Neither version proves a flat plateau. The checkpoint percentiles summarize 11 time-ordered observations, not independent endpoint repetitions. One candidate checkpoint releases 492 bytes on its second GC; second/third probes agree everywhere. That variability does not explain the remaining growth.

The failed attempt and fresh retry have different curves despite the same production code. A fresh baseline snapshot diagnostic also reaches 5,532,956 bytes at cycle 500, close to the retry's 5,538,272 at 500. Snapshots alter instrumentation and must not replace the primary comparison or erase its larger final endpoint. Stable per-run DOM/listener counts and bounded history/resource entries argue against accumulation in those categories, but do not prove the app leak-free. The seven-node count difference between revisions is not treated as an application memory benefit.

Snapshot verification of the redundant closed-menu queue, 25 warmups then 500 cycles:

| Build | Pending records at 0 → 500 | Shallow pending bytes at 0 → 500 |
| --- | ---: | ---: |
| Starting SHA | 51 → 1051 | 2040 → 42040 |
| Font/portrait only | 51 → 1051 | 2040 → 42040 |
| Current queue+assets | 0 → 0 | 0 → 0 |

The attributed queue growth is removed. Current snapshots have zero detached native nodes at both endpoints, with constant observer/controller/native-listener counts. Their code groups still grow: InstructionStream +540,480 shallow bytes and TrustedByteArray +154,536; native ScriptTimingInfo/PerformanceScriptTiming each add 299 instances. These browser code/timing categories and the dominant matched-style cache are distinct from the app-triggered state queue. They do not justify speculative component cleanup or a leak-free claim. Snapshot instrumentation and periods differ from minimal heap runs; do not treat graph-model shallow bytes as total retained-JS-heap improvements.

Snapshot dominators exclude weak/shortcut edges and model internal conditional edges as strong, rather than reproducing full V8 GC semantics. Ranked retained subtrees overlap and must not be summed. The exact pending-record/property/root-path evidence is preserved separately from these model estimates.

Forced-GC heap is JavaScript heap only. Native font/image/video/GPU memory, authenticated CMS routes and longer real-device sessions remain unqualified. No listener, timer, subscription, observer or response-cache cleanup was added without an attributed retaining path. The app-owned navigation update queue was proven and fixed; remaining total growth is assessed separately below.

## Verification, reproduction and boundaries

Passed 11 focused production browser cases (10 initially, plus the corrected mobile-selector rerun) and two navigation lifecycle React tests. The new tests initially used an unsupported selector option and expected HistoryView to render ProfileView's article; both test-only issues were corrected without changing application code. Type/lint (tsc --noEmit), production manifest/source-map build, and nine script syntax checks passed. Existing large-entry/mixed GovernmentServicesView-import warnings remain. Integrity verification passed: 90 embedded records, 342 evidence hashes, and all 125 built application sources per revision; quantiles, growth, bundles, assets, ancestry and protected paths matched. Hosted/backend publish/MFA/private-download/audit-write suites were not rerun.

No backend, CMS publishing, authentication, RBAC, MFA, private-media access, audit-write, migration, recovery, environment, Vercel or hosted configuration code changed. No shared/public authenticated-response cache was introduced. Existing commits and other worktrees were preserved. No push, merge, hosted database action or deployment occurred. Full backend/hosted MFA, private-download, CMS-publish and audit-write integration gates are not represented as rerun.

Reproduce using immutable builds from the starting SHA and final source with identical dependencies and `vite build --manifest --sourcemap`. Final timing flags:

    node frontend/scripts/benchmark-performance.mjs baseline BASELINE_DIST --cold-only --live-assets --natural-cold --cold-wait-ms 20000 --no-cpu-profile --output EVIDENCE_PAIR
    node frontend/scripts/benchmark-performance.mjs after FINAL_DIST --cold-only --live-assets --natural-cold --cold-wait-ms 20000 --no-cpu-profile --output EVIDENCE_PAIR
    node frontend/scripts/benchmark-performance.mjs LABEL DIST --navigation-only --navigation-details --navigation-probe --output EVIDENCE_PAIR
    node frontend/scripts/profile-memory.mjs LABEL DIST --cycles 1000 --batch 100 --output MEMORY_EVIDENCE

Repeat the pair in reverse order. Cold diagnostic traces add `--cold-contexts 1 --trace --navigation-probe` and omit `--no-cpu-profile`; first-navigation traces use `--navigation-only --navigation-details --navigation-probe --first-navigation-trace --navigation-cycles 0`. Analyze using `analyze-performance.mjs` with the matching build and `--navigation` or `--first-navigation`, `analyze-navigation-probes.mjs`, and `analyze-cold-delivery.mjs`. Snapshot diagnostics add `--heap-snapshots --cycles 500`; retention analysis uses `--last-cycle 500`.

Complete samples, conditions, build identities, rejected trials and raw evidence hashes are in [performance-20261124-pass4/measurements.json](performance-20261124-pass4/measurements.json). Large raw traces/snapshots remain local and ignored under `docs/r2/evidence/performance-20261124-pass4/`; reviewers need those files to independently rerun trace/retainer analysis. Embedded records retain the reported samples. `verify-performance-pass4.mjs` recomputes quantiles, growth, bundle sizes, source-map/source equality, asset integrity, branch ancestry and protected-path boundaries.

Next: review the scoped queue/delivery fixes, then qualify hosted asset/API delivery, representative CMS content and actual mobile devices; investigate remaining native style/React scheduling and unresolved late heap growth. Warm-navigation tails, field INP and total media memory need broader evidence. Existing provider/audit/staging blockers remain outside this pass. Any merge/release action requires explicit approval. Rollback is the inverse of this commit, with no database/environment steps.
