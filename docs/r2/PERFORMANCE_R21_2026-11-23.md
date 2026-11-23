# TalGov R2.1 local performance optimization

Continuation: [24 November profiling, improvements and remaining limits](PERFORMANCE_R21_2026-11-24.md). The measurements below remain the original 23 November evidence.

Branch: `perf/talgov-r21-20261123`. Base: `d0242ffffa7449821537bd2b6f7c93c938b8eef8` (`origin/main`). Implementation commit: **`e03c77199d494aeb764cdbca5cf2b99263d85a21`**. Worktree: `C:/Users/admin/Documents/TalGov-R21-Performance-20261123`. The documentation commit follows this implementation commit; the final branch SHA is supplied in the handoff and can be read with `git rev-parse HEAD`.

The work reduces avoidable layout, clock rendering, abandoned fetches, speculative network work, and public-list database exchanges. It preserves React/TypeScript/NestJS, public publication contracts, staff MFA/RBAC, auditing, and private-media controls. No dependency, migration, environment-file, deployment-setting, hosted-database, infrastructure, merge, or push changes were made. The original dirty checkout and ongoing staging remediation were left untouched.

## Changes and evidence

- CPU profiling traced a major synchronous layout stall to `OfficeSlideshow` reading `clientWidth` in its mount layout effect. CSS already supplies the card geometry. The slideshow now tracks only viewport breakpoints; responsive geometry, keyboard access, autoplay, dragging, and reduced motion passed browser checks.
- Removing that read alone moved the layout stall to another viewport read and left LCP essentially unchanged (7668 → 7660 ms). Offscreen homepage sections now use browser `content-visibility: auto`, retaining public content in the DOM and remembered intrinsic sizes. Hero and the next section remain immediately rendered. Printing renders all sections. Full-page scrolling and hash navigation were checked at 390 and 1280 pixels.
- Navbar clock updates now render only the clock text; hidden tabs and viewports below 1600 pixels stop its timer. Ten measured ticks caused 140 repeated navigation-link renders before and zero after. Weather's minute-only text now updates at minute boundaries without rerendering the entire widget.
- Existing secondary routes retain lazy loading. Published collections and search now load on demand. Public link focus/mouse intent can prefetch at most four allowlisted route modules; search has one separate intent import. Data-saving/2G connections skip speculative imports. Staff, maps, charts, external links, and query URLs are excluded. Public API data is fetched on navigation; no new response cache was added.
- Search loading/failure dialogs retain keyboard dismissal, focus containment/restoration, and scroll locking. Search's pending focus timer is cleaned up. `ContentPage` reuses the existing abortable request hook and forwards signals through API adapters. Leaving a delayed content request now produces an observed `net::ERR_ABORTED`, with stale-response protection verified.
- The existing 2000×1330 heritage JPEG has a quality-85 WebP alternative: 318360 → 181658 bytes (42.9% smaller), with the source retained. The generated image was visually inspected. Decoded image memory is not claimed to decrease.
- `PublicContentService.list` combines the exact count and bounded page into one query with a count subquery and `LEFT JOIN LATERAL`, followed by the existing bounded attachment query. An explicit outer ordering preserves the API's ordering guarantee. Business queries for a nonempty page decrease from three to two. Exact baseline parity covers first page, slug filtering, empty results, and out-of-range totals. Publication/security views remain unchanged.

## Measurement conditions

Frontend: production Vite output served locally with gzip; Node 22.16.0 and Edge 158.0.4370.33; 4× CPU slowdown; 1.6 Mbps asset download and 150 ms network latency; local API fixtures delayed 120 ms. Five fresh mobile browser contexts at 390×844 measured cold loads; 40 warm navigations used 1280×900. Identical 300 ms focus dwell precedes both revisions' navigation samples. HTTP caching is disabled by Playwright routing, while imported modules remain warm. External fonts, images, and hero video are blocked in both revisions. These are lab diagnostics with sparse synthetic API data, not field Web Vitals or hosted latency certification.

Memory: JavaScript heap after forced GC, five warmup cycles, identical route pairs and settled-animation checkpoints. Twenty-cycle and separate 100-cycle runs are retained. This excludes native browser, GPU, decoded video/image, and server memory. Instrumentation and browser history are included; positive heap growth cannot be described as leak-free.

Backend: identity-verified disposable PostgreSQL 18.6, 5000 synthetic news rows (4000 published), 100 media rows, runtime pool maximum two. The exact Git-baseline service is compiled in memory and measured in the same process/pool/fixture as the new service. Forty samples per version alternate order; HTTP batches use concurrency four and warm both versions' HTTP/guard/client connections before sampling. Real authorization/rate-limit paths are exercised; session verification is injected locally. Better Auth, private object delivery, audit writes, hosted topology, and serverless cold starts are outside this benchmark.

## Final results

| Frontend lab metric | Before | After |
| --- | ---: | ---: |
| Mobile LCP median / p95, 5 cold contexts | 7668 / 8668 ms | 6460 / 7484 ms |
| Accumulated long-task duration median per cold load | 5475 ms | 3630 ms |
| Cold-load CLS, all 5 contexts | 0 | 0 |
| Warm navigation median / p95, 40 samples | 349.2 / 402.7 ms | 338.7 / 382.0 ms |
| First profile navigation, single diagnostic sample | 1661.7 ms | 1372.2 ms |
| Observed interaction duration p95 / maximum, short run | 104 / 624 ms | 120 / 472 ms |
| Warm navigation median / p95, separate 200-sample soak | 500.3 / 614.8 ms | 433.0 / 562.3 ms |
| Observed interaction duration p95 / maximum, soak | 72 / 872 ms | 72 / 144 ms |

Median cold LCP decreased 15.8% and accumulated long-task time 33.7% in these samples. Warm-navigation results vary between the short run and later soak; compare within each run configuration, not across their different workstation periods. The short interaction p95 increased by one 16 ms reporting step, while the soak p95 stayed equal. Neither event-duration summary certifies field INP. Cold samples use the screen-equivalent build preceding the print-selector correction; bundle and soak figures below use the final build. Full-page scrolling on the final build recorded CLS **0.006606 at 390px** and **0.007199 at 1280px**.

| JavaScript payload | Before raw / gzip / Brotli bytes | Final raw / gzip / Brotli bytes |
| --- | ---: | ---: |
| Eager entry graph | 614623 / 190081 / 161816 | 608887 / 188708 / 160804 |
| All built JS chunks | 1394093 / 430382 / 364795 | 1398985 / 433711 / 367704 |
| JS chunk count | 49 | 53 |

Entry gzip decreases **0.72%**. Total gzip increases **0.77%** due to extra chunks/shared-import overhead; this tradeoff keeps search/collection code off the homepage. No claim is made for a reduction in total built JavaScript. Homepage API reads remain five distinct reads in both revisions; route prefetch does not add API reads. Ten clock ticks' jsdom React Profiler duration was 272.67 → 5.85 ms; this is an instrumentation diagnostic, not browser latency.

| Forced-GC JavaScript heap | Before | After |
| --- | ---: | ---: |
| 20-cycle start → end | 5482728 → 5884788 bytes | 5412076 → 5831368 bytes |
| 20-cycle growth | +402060 bytes | +419292 bytes |
| 100-cycle start → end | 5566408 → 6195764 bytes | 5394572 → 6184768 bytes |
| 100-cycle growth | +629356 bytes | +790196 bytes |
| DOM nodes, every checkpoint | 403 | 403 |
| Listener counts, 100-cycle checkpoints | 209–232 | 211 |

The 100-cycle final heaps differ by only 10996 bytes. Growth is larger after because the starting heap is lower; **no meaningful memory reduction or zero-growth claim is supported**. A retention investigation remains necessary. Constant DOM counts and bounded listener observations do not rule out JavaScript retention. Both heap curves are retained in the measurements file.

| Final paired backend measurement | Baseline service | New service |
| --- | ---: | ---: |
| Service median / p95, 40 samples | 67.5748 / 78.6423 ms | 67.0520 / 76.4855 ms |
| Warm news HTTP median / p95, concurrency 4 | 136.4726 / 187.0870 ms | 119.1715 / 180.2431 ms |
| Nonempty list business queries | 3 | 2 |
| Serialized DB-row result bytes/request | 37495 | 37959 |

Warm HTTP median decreased **12.68%** and p95 **3.66%**; service median is essentially flat. Serialized DB-row results are **1.24% larger** because the count travels alongside page rows; these are not PostgreSQL wire-byte measurements. Exact response parity was asserted. In the final single plan probe, the rejected window query took **120.182 ms / 877 temporary written blocks**, versus **60.507 ms / zero temporary blocks** for the ordered lateral query. These plan probes explain the rejected approach, not a production latency guarantee.

Selected raw samples, environments, source hashes, bundle bytes, heap checkpoints, clock measurements, parity checks, and query-plan summaries are tracked in [performance-20261123/measurements.json](performance-20261123/measurements.json).

## Rejected experiments and corrected checks

- Lazy-loading the homepage worsened median mobile lab LCP from 7668 to 8540 ms; reverted.
- A window-count query buffered full content bodies and spilled 877 temporary blocks; reverted. The lateral approach avoids that spill while keeping empty-page totals.
- An intermediate browser run passed 29 cases but failed two new print assertions because the print selector had lower specificity than the containment selector. The selector was corrected; the final affected suite also checks deep links and records scrolling CLS.
- A local database benchmark timed out and was excluded. Earlier HTTP comparisons also included first-client/guard startup in the first baseline batch; the final benchmark warms both versions and does not use those comparisons as the final latency evidence.
- Added HTTP warmup initially exceeded the unchanged shared GET rate limit during the extra CMS diagnostic. The final run retains 40 paired news samples per version and bounds the unrelated CMS diagnostic to 24 samples, staying within the real throttle budget.

## Validation and reproduction

| Check | Result |
| --- | --- |
| Backend build/type check/lint | Passed |
| Full backend tests after query ordering correction | 4 Jest + 284 Node passed; zero skips/TODOs |
| Frontend type check and production build | Passed; existing large-chunk and mixed static/dynamic import warnings remain |
| Frontend Node suite | 17 passed |
| Full frontend React suite | 169 passed across 25 files |
| Slideshow, geometry, staff guards, route-loading/search browser run | 29 passed; two new print assertions failed and were corrected |
| Final affected browser suite | 5 passed, including corrected print assertions, scrolling, search focus, and deep links |
| Disposable direct-publication integration | 40 passed |
| Disposable content integration | 11 passed |
| Final paired database benchmark/parity assertions | Passed, including response parity and real guards |
| Diff whitespace | Passed |

All commands below are local. Run benchmarks separately from builds/tests. Existing migration files are read unchanged only into the identity-verified disposable test database.

```powershell
npm --prefix backend test
npm --prefix backend run lint
npm --prefix frontend run lint
npm --prefix frontend test
npm --prefix frontend run test:react
# From frontend:
node node_modules/vite/bin/vite.js build --manifest
node node_modules/@playwright/test/cli.js test --config playwright.optimization.config.ts
node node_modules/@playwright/test/cli.js test --config playwright.optimization.config.ts optimization.spec.ts
# From the worktree root:
powershell -NoProfile -ExecutionPolicy Bypass -File backend/test/run-staging-database-tests.ps1 -TestFile direct-publication.integration.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File backend/test/run-staging-database-tests.ps1 -TestFile content-database.integration.cjs
powershell -NoProfile -ExecutionPolicy Bypass -File backend/test/run-staging-database-tests.ps1 -TestFile performance-database.cjs -PerformanceLabel after
node frontend/scripts/benchmark-performance.mjs baseline frontend/node_modules/.cache/performance-baseline/dist
node frontend/scripts/benchmark-performance.mjs after
node frontend/scripts/benchmark-performance.mjs baseline-repeat frontend/node_modules/.cache/performance-baseline/dist --soak
node frontend/scripts/benchmark-performance.mjs after-repeat frontend/dist --soak
node backend/scripts/optimize-public-assets.cjs
git diff --check
```

The baseline production build is an immutable local copy under `frontend/node_modules/.cache/performance-baseline/dist`, built from the base SHA. To reproduce elsewhere, build that SHA in a separate checkout with the same dependencies and `vite build --manifest`, then pass its output path to the benchmark. New output and CPU profiles go under the existing ignored `docs/r2/evidence/performance-20261123/` directory. Selected results are tracked alongside this report so the commit does not depend on ignored raw evidence.

## Targets and remaining work

LCP ≤2.5 s and warm navigation ≤300 ms are not achieved in the recorded throttled lab. Interaction-duration samples are not a field INP measurement. CLS passed locally, including scrolling; external production assets and actual mobile devices still need measurement. No claim is made for zero heap growth, smaller total browser memory, production API latency, or serverless cold-start improvement.

Remaining measured costs include the large eager homepage/shared JavaScript, initial layout/paint work, exact publication-count joins and top-N sorting, and retained heap growth during repeated navigation. Existing connection reuse and security-sensitive no-store responses were retained. No shared authenticated cache or unmeasured index/migration was introduced. External font/video costs, hosted connection topology, production load, security/provider qualification, and release-wide vulnerability audits remain unverified in this task.

Rollback is the inverse of the task commits; there are no schema or environment rollback steps. The next action is review of this isolated branch and representative production/mobile measurements. Merge and deployment require explicit user approval.
