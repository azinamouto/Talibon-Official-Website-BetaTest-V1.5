# TalGov R2.1 performance continuation — 24 November 2026

Continuation: [Pass 3 CPU traces, allocation tracking and remaining limits](PERFORMANCE_R21_PASS3_2026-11-24.md). The figures below remain the previous increment's evidence.

Branch: `perf/talgov-r21-20261123`. Starting SHA: `d87352fb2b8cfe61852f2733e7bc4f84227c4cb4`. This preserves the earlier implementation `e03c77199d494aeb764cdbca5cf2b99263d85a21` and documentation commit. The ending SHA is the commit containing this report, supplied in the final handoff and by `git rev-parse HEAD`. Worktree: `C:/Users/admin/Documents/TalGov-R21-Performance-20261123`.

Implemented earlier API initiation for the two measured public text routes, immediate hero text, one reusable barangay collator, fewer initial resource renders, and cancellation of queued scroll frames. The [23 November report](PERFORMANCE_R21_2026-11-23.md) remains historical evidence. Final figures below use a **fresh baseline/final pair** after rejecting intermediate experiments, rather than comparing across the earlier workstation period.

No backend, Neon/database/migration, hosted infrastructure, environment, dependency manifest or deployment settings changed. No merge, push or deployment occurred; other worktrees were left untouched. Authentication, RBAC, media handling, CMS publication, audit logging and private-storage controls retain their existing contracts.

## Evidence and implemented changes

The initial audit at the starting SHA identified heading text as LCP. Document response start/end was 197.7/229.2 ms; entry JS transfer took 1331.5 ms (188743 gzip bytes), CSS 575.7 ms (35037 gzip bytes), and module evaluation 806.25 ms. Layout took 4084.85 ms, style updates 1356.93 ms and paint 89.44 ms. The largest layout event was 1789.00 ms. These are inclusive trace durations that overlap, not additive critical-path stages. Local fixture API reads began around 7.8 seconds, after substantial client work. They do not measure hosted server latency.

CPU source maps identified Motion's projection-root viewport read (1305 self samples) and repeated English collation (120 samples). The hero's text panel began at opacity zero behind an 800 ms reveal. External fonts, images, video and iframe requests were blocked, so their production delivery costs remain unknown. The two news reads have different category filters and were not combined.

Warm phase diagnostics separated automation dispatch, keydown-to-request, request wait and response-to-DOM time. With the original passive request path, the starting version's median keydown-to-request was 187.7 ms, request duration 137.9 ms and response-to-ready 96.7 ms. A Motion experiment had 216.2/138.5/102.8 ms for those stages. These phase medians are not additive quantiles. This motivated starting the measured public reads before destination page construction.

- **Public profile/history loaders:** the existing React Router data-router mechanism starts a fresh API read on navigation, using its cancellation signal. `ContentPage` accepts the resolved resource and disables its redundant component request. Errors retain the existing retry UI through router revalidation. Initial deep links retain the public shell and an accessible loading status. Pending navigation has a screen-reader announcement while the current page stays visible. Other routes keep their existing fetch lifecycle. No data prefetch, response cache, shared authenticated cache or API change was introduced.
- **Critical hero text:** render the text panel as a normal `div` on its first paint. Its entrance reveal was removed; final geometry, typography, links and video/audio controls remain unchanged. Other Motion imports and animation behavior were restored after the experiment was rejected.
- **Barangay sorting:** reuse one English `Intl.Collator`, preserving the existing English alphabetical ordering.
- **Resource renders:** avoid committing an identical initial loading object. The scoped reproduction now records two initial renders instead of three, with one request and a fresh retry.
- **Scroll cleanup:** cancel the pending animation frame on cleanup. With frames suspended, 100 unmounts left 100 callbacks before and zero after. This proven defect is separate from the profile/history soak, where Navbar remains mounted.

Existing route splitting, bounded intent prefetch, direct public publishing, print behavior and offscreen content visibility remain intact. Homepage lazy loading was already measured as a regression in the previous increment and was not reintroduced. No unmeasured font/image or database-index experiment was kept.

## Final reproducible local measurements

Vite production builds with `--manifest --sourcemap`, identical installed dependencies, Node 22.16.0 and Edge 158.0.4370.33. Local gzip server; 4× CPU slowdown, 1.6 Mbps download, 150 ms network latency and 120 ms API fixtures. Five fresh 390×844 contexts measure cold loads; the first records a CPU profile/timeline. Warm navigation uses 1280×900, five warmup cycles, 200 profile/history navigations and 100 memory cycles. The same 300 ms focus dwell precedes navigation and is excluded from timing. Settled-animation memory checkpoints wait 450 ms and force GC. HTTP caching is disabled by routing; imported modules remain warm. No heavy build/test ran concurrently with the paired benchmarks.

This is a sparse-data local laboratory with blocked external assets, not hosted or field qualification. Five-context nearest-rank p95 is the maximum. Warm timings end when synthetic content reaches the DOM and the locator sees it, not after all painting/animations. Event durations are **not field INP**. Heap excludes total browser/native/GPU/decoded-media memory and includes history, JIT and instrumentation. Instrumentation clearing was not used.

| Local metric | Starting version | Final version |
| --- | ---: | ---: |
| Mobile LCP p50 / p95 | 9392.0 / 10708.0 ms | 7260.0 / 9812.0 ms |
| Accumulated long-task duration p50 / p95 | 5875.0 / 6258.0 ms | 5791.0 / 7220.0 ms |
| Cold CLS maximum | 0 | 0 |
| Warm navigation p50 / p95, 200 samples | 478.8 / 588.5 ms | 333.7 / 450.4 ms |
| Warm navigation maximum | 701.6 ms | 662.5 ms |
| First profile navigation, one diagnostic sample | 2219.7 ms | 2153.7 ms |
| Observed event-duration p95 / maximum | 80 / 216 ms | 32 / 184 ms |

Relative p50 change: LCP **-22.7%**, warm navigation **-30.3%**. No first-navigation or event-duration result certifies a field percentile or INP target.

Accumulated long-task p50 is nearly flat, while p95 increases 15.4% in this small cold sample. The first traced load also has more module/layout time than the final baseline trace. No overall CPU reduction or regression-free claim is supported. The measured LCP/navigation gains are retained; cold CPU tail behavior remains an unresolved limitation requiring a controlled repeat before release qualification.

The final first trace has 4739.4 ms inclusive layout, 1292.9 ms style updates, 113.0 ms paint and 1089.9 ms module evaluation. The largest layout remains 2268.9 ms. Final baseline phase values and CPU frames are retained alongside the initial audit in the measurements file; attribution is to the combined change, not a claimed percentage per edit.

| Built JS | Before raw / gzip / Brotli bytes | After raw / gzip / Brotli bytes |
| --- | ---: | ---: |
| Eager entry graph | 608930 / 188743 / 160895 | 610160 / 189668 / 161247 |
| All chunks | 1401699 / 435751 / 369688 | 1402929 / 436661 / 370068 |
| Chunk count | 53 | 53 |

Entry gzip change is 925 bytes (0.5%); total gzip change is 910 bytes (0.2%). The route-loader bytes are a runtime trade-off; no broad bundle-reduction claim is made. Warm scenario API counts are 219 before and 219 after. Focus prefetch still makes no data read; browser checks confirm one navigation read and fresh retries. The abandoned profile read records `net::ERR_ABORTED`.

| Forced-GC JavaScript heap, 100 cycles | Before | After |
| --- | ---: | ---: |
| Start → end | 5394916 → 6176124 bytes | 5545100 → 6245560 bytes |
| Growth | +781208 bytes | +700460 bytes |
| DOM nodes at every checkpoint | 403 | 404 |
| CDP listener count range | 211–211 | 211–211 |

Complete curves are tracked. The always-mounted screen-reader status adds one DOM element; checkpoint counts are compared for growth within each version. Differences include JIT/instrumentation variation and do not establish a meaningful total-memory reduction or zero growth.

The ending heap changes by 69436 bytes and growth by -80748 bytes. The higher starting heap makes the lower growth unsuitable as a claim that memory usage decreased.

## Retention and rejected experiments

Endpoint snapshots compare persistent node IDs, shallow groups and shortest strong root paths. The initial audit included net JIT instruction-stream growth of 479232 bytes, compiled metadata 136828 bytes and 800 DevTools network-resource records / 236800 native shallow bytes. Root paths reach `InspectorNetworkAgent`, Playwright `UtilityScript`, compiled functions and the current live route DOM. These are **not dominator retained sizes** and cannot be summed into an explanation of net JS heap growth. The initial controller, observer and listener counts were constant; final lifecycle counts and paths are recorded too. A dominator/minimally instrumented investigation remains necessary. The queued-frame cleanup fix does not explain the main soak by itself.

- Lightweight Motion without removing the hero reveal had LCP p50/p95 9604/11100 ms against 10244/10520 ms in the initial audit: cold p95 regressed.
- Motion plus immediate hero text had LCP 6188/7084 ms and warm 439/576 ms in a long run, but a short repeat had warm 291.1/375.9 → 469.9/558.5 ms. Detailed runs also disagreed. The mixed Motion change was **reverted**, and its apparent navigation gain is not a final improvement claim.
- Generic layout-effect request initiation had keydown-to-ready p50/p95 413.9/621.5 ms versus 430.0/550.4 ms in the diagnostic baseline. Tail latency did not improve consistently, so it was **reverted**. An extra initial render caught by the regression was corrected during that experiment; only the original passive hook and its duplicate-state bailout remain.
- Initial cleanup reproduction intentionally failed two tests (100 frames, three renders), with three existing cases passing. The intermediate layout-effect run had 25 passing / one failing test. Historical samples/failures remain recorded.

## Validation and reproduction

| Check | Final result |
| --- | --- |
| Focused React tests | 10 files / 51 tests passed |
| Focused browser tests | 24 final root/public/auth checks passed; earlier 29-case loader run also passed, including slideshow |
| Frontend Node tests | 17 passed, no failures/skips/TODOs |
| Frontend type/lint | `tsc --noEmit` passed |
| Final production build | Passed; existing large-chunk and mixed GovernmentServicesView import warnings remain |
| Paired benchmark/runtime-error assertions | Passed |
| Final artifact integrity | 35 raw artifact hashes matched; quantiles/bundle totals recomputed; six changed source files matched final build source maps |
| Script syntax and diff whitespace | Passed before commit |

An earlier browser invocation's PowerShell wrapper returned 1 for a pre-existing color warning although Playwright reported 27 passed; an explicit-exit rerun passed three cases. The later 29-case loader and final 24-case invocations return zero. Scroll CLS was 0.006294 at 390px and 0.007433 at 1280px. These are local fixtures, not verification of hosted identity, audit writes, private downloads or live publication. Full application/backend/provider suites were not represented as rerun.

From `frontend`, build each revision with the same flags in its own checkout:

```powershell
node node_modules/vite/bin/vite.js build --manifest --sourcemap
node node_modules/vitest/vitest.mjs run test/react/performance-lifecycle.test.tsx test/react/navigation-clock-performance.test.tsx test/react/route-prefetch.test.ts test/react/our-story.test.tsx test/react/transparency.test.tsx test/react/barangay-profiles.test.tsx test/react/homepage-sections.test.tsx test/react/news-section.test.tsx test/react/maps.test.tsx test/react/municipal-public.test.tsx
node node_modules/@playwright/test/cli.js test --config playwright.optimization.config.ts foundation.spec.ts route-performance.spec.ts optimization.spec.ts office-slideshow.spec.ts
node node_modules/@playwright/test/cli.js test --config playwright.optimization.config.ts foundation.spec.ts route-performance.spec.ts optimization.spec.ts
exit $LASTEXITCODE # Use in a standalone PowerShell invocation that redirects stderr.
```

From the worktree root, run benchmarks sequentially:

```powershell
node frontend/scripts/benchmark-performance.mjs baseline frontend/node_modules/.cache/performance-20261124-baseline/dist --trace --long --heap-snapshots --output docs/r2/evidence/performance-20261124
node frontend/scripts/benchmark-performance.mjs after frontend/dist --trace --long --heap-snapshots --output docs/r2/evidence/performance-20261124
node frontend/scripts/analyze-performance.mjs docs/r2/evidence/performance-20261124 baseline frontend/node_modules/.cache/performance-20261124-baseline/dist
node frontend/scripts/analyze-performance.mjs docs/r2/evidence/performance-20261124 after frontend/dist
npm --prefix frontend run lint
npm --prefix frontend test
git diff --check
```

The baseline output is immutable, built from the starting SHA. Do not rebuild that path from modified source. Diagnostics add `--navigation-only --navigation-details` for 40 warm samples/20 cycles with keydown/resource phase timing; those runs are separate from the five-cold/200-navigation pair. Raw evidence/logs remain local and ignored under `docs/r2/evidence/performance-20261124/` and `docs-perf-20261124-*.log`. Selected samples, conditions, rejected experiments, retention analysis and hashes are tracked in [performance-20261124/measurements.json](performance-20261124/measurements.json).

## Readiness and next action

This is a local code-review increment, **not hosted release qualification**. LCP ≤2.5 s is not achieved; warm navigation ≤300 ms at p95 is not achieved. Field INP is unmeasured. CLS passes locally. Target flags reflect this lab only; external delivery, real devices, realistic publication data, hosted API latency, total browser memory and serverless cold starts remain unmeasured. Positive heap growth remains a blocker to a leak-free claim. Existing provider/audit and staging-remediation blockers were not changed or resolved by this task.

Review this isolated branch and measure representative hosted/mobile traffic before release decisions. Continue profiling the remaining shared-JS/layout cost and application dominators, while preserving fresh public publication and private security controls. Rollback is the inverse of this increment's commit; there are no migration/environment steps. Merge and deployment require explicit approval.
