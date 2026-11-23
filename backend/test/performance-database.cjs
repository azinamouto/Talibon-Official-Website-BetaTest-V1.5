// Measurements only on the identity-verified disposable cluster created by the existing harness.
require('reflect-metadata');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { performance } = require('node:perf_hooks');
const { randomUUID, createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { Module: NodeModule } = require('node:module');
const ts = require('typescript');
const { Pool } = require('pg');
const { fixtureConfig, verifyFixture } = require('./local-staging-fixture.cjs');
const { migrations } = require('../scripts/staging/runner.cjs');
const { PostgresDatabase, connectionConfig, runtimeConnectionConfig } = require('../dist/database/postgres');
const { PublicContentService } = require('../dist/database/public-content.service');
const { MediaService } = require('../dist/api/media/media.service');
const { MediaRepository } = require('../dist/database/media.repository');
const { NestFactory } = require('@nestjs/core');
const { configureApp } = require('../dist/configure-app');
const runtime = require('../dist/authentication/runtime');
const { RateLimiterGuard } = require('../dist/security/rate-limiter.guard');
const { Reflector, APP_GUARD } = require('@nestjs/core');
const percentile = (samples, p) => [...samples].sort((a, b) => a - b)[Math.ceil(samples.length * p) - 1];
const summarize = samples => ({ samples: samples.length, p50Ms: percentile(samples, .5), p95Ms: percentile(samples, .95), minMs: Math.min(...samples), maxMs: Math.max(...samples) });
const baselineSha = 'd0242ffffa7449821537bd2b6f7c93c938b8eef8';
function baselineService() {
  // Compile the exact local Git baseline in memory. Shared DB/guards/driver and
  // alternating samples isolate the list change from workstation load drift.
  const source = spawnSync('git', ['show', baselineSha + ':backend/src/database/public-content.service.ts'], { cwd: path.resolve(__dirname, '../..'), encoding: 'utf8', windowsHide: true });
  assert.equal(source.status, 0);
  const compiled = ts.transpileModule(source.stdout, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true, emitDecoratorMetadata: true } }).outputText;
  const filename = path.resolve(__dirname, '../dist/database/performance-baseline.cjs');
  const loaded = new NodeModule(filename, module);
  loaded.filename = filename;
  loaded.paths = module.paths;
  loaded._compile(compiled, filename);
  return new loaded.exports.PublicContentService();
}

test('measure local public API, restricted queries and CMS reads without hosted resources', async () => {
  const label = process.env.TALGOV_PERF_LABEL || 'baseline';
  assert.match(label, /^(baseline|after)$/);
  const fixture = fixtureConfig(process.env.R2_STAGING_TEST_FIXTURE);
  const owner = new Pool(connectionConfig(fixture.url.toString(), true));
  let db, app;
  try {
    await verifyFixture(owner, fixture); // Must precede every local schema/data write.
    await owner.query('ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC');
    for (const migration of migrations()) await owner.query(migration.sql);
    // Reproduce the current R2.1 schema only in the verified disposable cluster.
    // These existing migrations are read unchanged, never edited or sent to Neon.
    for (const name of ['003_municipal_content_foundation.sql', '004_direct_staff_publication.sql']) {
      await owner.query(fs.readFileSync(path.join(__dirname, '../database/migrations', name), 'utf8'));
    }
    await owner.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
    await owner.query('CREATE ROLE perf_runtime LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS; GRANT talgov_runtime TO perf_runtime');
    const source = randomUUID(), category = randomUUID(), subject = randomUUID(), session = randomUUID();
    await owner.query("INSERT INTO app.content_sources(id,reference,owner,sha256,approved,reviewed_at) VALUES($1,'Synthetic performance fixture','Local benchmark only',$2,true,now())",
      [source, createHash('sha256').update('synthetic-performance-fixture').digest('hex')]);
    await owner.query(`INSERT INTO app.public_content(kind,legacy_id,slug,title,body,source_id,publication,published_at)
      SELECT 'news','synthetic-'||n,'synthetic-'||n,'Synthetic benchmark article '||n,
        jsonb_build_object('category','ARTICLE','summary','Synthetic benchmark summary','content',repeat('Synthetic text. ',100)),
        $1,CASE WHEN n%5=0 THEN 'draft' ELSE 'published' END,
        CASE WHEN n%5=0 THEN NULL ELSE now()-n*interval '1 minute' END FROM generate_series(1,5000) n`, [source]);
    await owner.query('ANALYZE app.public_content; ANALYZE app.content_sources');
    await owner.query('INSERT INTO r2_auth_user(id,name,email,"emailVerified","twoFactorEnabled","createdAt","updatedAt") VALUES($1,$2,$3,true,true,now(),now())',
      [subject, 'Synthetic benchmark editor', subject + '@example.invalid']);
    await owner.query('INSERT INTO r2_auth_session(id,"userId",token,"expiresAt","createdAt","updatedAt") VALUES($1,$2,$3,now()+interval \'1 hour\',now(),now())', [session, subject, randomUUID()]);
    await owner.query('INSERT INTO app.staff_session_assurance(session_id) VALUES($1)', [session]);
    const { rows: [account] } = await owner.query("INSERT INTO app.staff_accounts(provider,subject,role,active) VALUES('better-auth',$1,'editor',true) RETURNING id", [subject]);
    const actor = { ...account, subject, sessionId: session, role: 'editor', provider: 'better-auth', sessionVerified: true, assurance: 'mfa' };
    await owner.query("INSERT INTO app.media_categories(id,kind,slug,title,approved) VALUES($1,'photo','synthetic','Synthetic benchmark category',true)", [category]);
    await owner.query(`INSERT INTO app.media_assets(kind,category_id,source_id,title,description,alt_text,object_key,mime,bytes,sha256,created_by,updated_by,processing)
      SELECT 'photo',$1,$2,'Synthetic benchmark media '||n,'Synthetic description','Synthetic image',
        'synthetic-performance/'||n,'image/png',100,$3,$4,$4,'ready' FROM generate_series(1,100) n`, [category, source, 'a'.repeat(64), actor.id]);
    const runtimeUrl = new URL(fixture.url); runtimeUrl.username = 'perf_runtime';
    db = new PostgresDatabase(runtimeConnectionConfig(runtimeUrl.toString(), true));
    const queries = [];
    const measured = { close: async () => {}, transaction: (work, readOnly) => db.transaction(tx => work({ query: async (sql, values) => {
      const started = performance.now();
      const rows = await tx.query(sql, values);
      queries.push({ durationMs: performance.now() - started, resultBytes: Buffer.byteLength(JSON.stringify(rows)), operation: sql.trim().split(/\s+/)[0] });
      return rows;
    } }), readOnly) };
    const publicContent = new PublicContentService(); publicContent.configure(measured);
    const baseline = baselineService(); baseline.configure(measured);
    const serviceSamples = [];
    for (let n = 0; n < 5; n++) await publicContent.list('news', 1, 20);
    queries.length = 0;
    for (let n = 0; n < 40; n++) {
      const started = performance.now(); const result = await publicContent.list('news', 1, 20);
      assert.equal(result.data.length, 20); assert.equal(result.pagination.total, 4000);
      serviceSamples.push(performance.now() - started);
    }
    const serviceQueryCount = queries.length;
    const queryResultBytes = queries.reduce((sum, item) => sum + item.resultBytes, 0) / 40;
    const queryLatency = summarize(queries.map(item => item.durationMs));
    const paired = { baseline: [], after: [] };
    for (let n = 0; n < 5; n++) await baseline.list('news', 1, 20);
    for (let n = 0; n < 40; n++) {
      for (const version of n % 2 ? ['after', 'baseline'] : ['baseline', 'after']) {
        const started = performance.now();
        const result = await (version === 'baseline' ? baseline : publicContent).list('news', 1, 20);
        assert.equal(result.pagination.total, 4000);
        paired[version].push(performance.now() - started);
      }
    }
    const firstPage = await publicContent.list('news', 1, 20);
    assert.deepEqual(firstPage, await baseline.list('news', 1, 20));
    const lastPage = await publicContent.list('news', 200, 20);
    const beyond = await publicContent.list('news', 201, 20);
    assert.equal(lastPage.data.length, 20);
    assert.equal(beyond.data.length, 0);
    assert.equal(beyond.pagination.total, 4000);
    assert.equal(beyond.pagination.totalPages, 200);
    const empty = await publicContent.list('news', 1, 20, { slug: 'no-such-synthetic-slug' });
    assert.deepEqual(empty, { data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
    const selected = await publicContent.list('news', 1, 20, { slug: firstPage.data[0].slug });
    assert.equal(selected.pagination.total, 1);
    assert.equal(selected.data[0].id, firstPage.data[0].id);
    assert.equal(Object.hasOwn(selected.data[0], 'pagination_total'), false);
    assert.deepEqual(selected, await baseline.list('news', 1, 20, { slug: firstPage.data[0].slug }));
    assert.deepEqual(beyond, await baseline.list('news', 201, 20));
    assert.deepEqual(empty, await baseline.list('news', 1, 20, { slug: 'no-such-synthetic-slug' }));
    const limiter = new RateLimiterGuard(new Reflector());
    limiter.configure({ transaction: (...args) => db.transaction(...args), close: async () => {} });
    // The production global guard is registered under APP_GUARD, not its class.
    // Use a local module with the real guard and its disposable DB dependency.
    const { Module } = require('@nestjs/common');
    const { StaffGuard } = require('../dist/authentication/staff.guard');
    const { NewsContentController } = require('../dist/api/content/news.controller');
    const { MediaController } = require('../dist/api/media/media.controller');
    const { ContentService } = require('../dist/api/content/content.service');
    const { CacheControlMiddleware } = require('../dist/security/cache-control.middleware');
    const { AllExceptionsFilter } = require('../dist/security/all-exceptions.filter');
    const mediaService = new MediaService();
    mediaService.configure(new MediaRepository(db), { verifyPrivate: async () => {}, read: async () => { throw new Error('Object delivery is outside this benchmark'); } });
    class PerformanceModule { configure(consumer) { consumer.apply(CacheControlMiddleware).forRoutes('*'); } }
    Module({ controllers: [NewsContentController, MediaController], providers: [
      { provide: PublicContentService, useValue: publicContent },
      { provide: ContentService, useValue: new ContentService(publicContent) },
      { provide: MediaService, useValue: mediaService },
      { provide: APP_GUARD, useValue: limiter }, { provide: APP_GUARD, useClass: StaffGuard },
      { provide: require('@nestjs/core').APP_FILTER, useClass: AllExceptionsFilter },
    ] })(PerformanceModule);
    runtime.staffAuthentication = () => ({ verify: async headers => headers.get('cookie') === 'synthetic=editor' ? actor : null, handle: (_req, _res, next) => next() });
    app = await NestFactory.create(PerformanceModule, { logger: false, bodyParser: false });
    configureApp(app); await app.listen(0, '127.0.0.1');
    const origin = await app.getUrl();
    const httpResults = [];
    const currentList = publicContent.list.bind(publicContent);
    const pairedHttp = { baseline: [], after: [] };
    // Warm HTTP routing, the fetch client's keep-alive connections, and the real
    // global guards before sampling either version; first-use costs otherwise
    // land entirely in the first baseline batch and distort its tail latency.
    for (const version of ['baseline', 'after']) {
      publicContent.list = version === 'baseline' ? baseline.list.bind(baseline) : currentList;
      await Promise.all(Array.from({ length: 4 }, async () => {
        const response = await fetch(origin + '/api/news?limit=20');
        assert.equal(response.status, 200);
        assert.equal((await response.json()).data.length, 20);
      }));
    }
    for (let round = 0; round < 10; round++) {
      for (const version of round % 2 ? ['after', 'baseline'] : ['baseline', 'after']) {
        publicContent.list = version === 'baseline' ? baseline.list.bind(baseline) : currentList;
        await Promise.all(Array.from({ length: 4 }, async () => {
          const started = performance.now();
          const response = await fetch(origin + '/api/news?limit=20');
          const body = await response.json();
          assert.equal(response.status, 200);
          assert.equal(body.data.length, 20);
          assert.equal(body.pagination.total, 4000);
          pairedHttp[version].push(performance.now() - started);
        }));
      }
    }
    publicContent.list = currentList;
    // Public and staff GETs share the real IP/category throttle. Keep this
    // unchanged CMS diagnostic within the remaining 120-request minute budget.
    for (const [endpoint, cookie] of [['/api/admin/media?page=1', 'synthetic=editor']]) {
      const times = [], sizes = [];
      let next = 0;
      await Promise.all(Array.from({ length: 4 }, async () => {
        while (next++ < 24) {
          const started = performance.now();
          const response = await fetch(origin + endpoint, { headers: cookie ? { cookie } : {} });
          const body = await response.text();
          assert.equal(response.status, 200); assert.ok(JSON.parse(body).data.length > 0);
          times.push(performance.now() - started); sizes.push(Buffer.byteLength(body));
        }
      }));
      httpResults.push({ endpoint, concurrency: 4, ...summarize(times), responseBytes: sizes[0] });
    }
    const plans = [];
    for (const [name, sql] of [
      ['published-news-page', "SELECT * FROM app.published_content WHERE kind=ANY(ARRAY['news','advisories','updates']::text[]) ORDER BY published_at DESC,id LIMIT 20"],
      ['published-news-count', "SELECT count(*) FROM app.published_content WHERE kind=ANY(ARRAY['news','advisories','updates']::text[])"],
      ['rejected-window-count-page', "SELECT *,count(*) OVER()::int AS pagination_total FROM app.published_content WHERE kind=ANY(ARRAY['news','advisories','updates']::text[]) ORDER BY published_at DESC,id LIMIT 20"],
      ['combined-count-page', `SELECT page_rows.*, totals.pagination_total
        FROM (SELECT count(*)::int AS pagination_total FROM app.published_content WHERE kind=ANY(ARRAY['news','advisories','updates']::text[])) totals
        LEFT JOIN LATERAL (SELECT * FROM app.published_content WHERE kind=ANY(ARRAY['news','advisories','updates']::text[]) ORDER BY published_at DESC,id LIMIT 20) page_rows ON true
        ORDER BY page_rows.published_at DESC,page_rows.id`],
      ['staff-media-page', 'SELECT * FROM app.media_assets WHERE deleted_at IS NULL ORDER BY created_at DESC,id LIMIT 51'],
    ]) {
      plans.push({ name, plan: (await owner.query('EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON) ' + sql)).rows[0]['QUERY PLAN'] });
    }
    const report = { label, measuredAt: new Date().toISOString(), scope: 'identity-verified disposable PostgreSQL; unchanged existing R2.1 migrations; synthetic data; no hosted resources. Real rate limiting, staff guard and repository authorization; CMS session verification injected; no Better Auth/mail/storage/audit-write latency claim. Successful GETs do not write production HTTP audits.',
      environment: { node: process.version, postgres: (await owner.query('SHOW server_version')).rows[0].server_version },
      fixture: { newsRows: 5000, publishedNewsRows: 4000, mediaRows: 100, poolMax: 2 },
      publicService: { ...summarize(serviceSamples), businessQueriesPerRequest: serviceQueryCount / 40, queryResultBytesPerRequest: queryResultBytes }, queryLatency, httpResults, plans,
      pairedComparison: { baselineSha, conditions: '40 alternating samples per version; same process, runtime pool, fixture and real guards; news HTTP uses alternating batches at concurrency 4 after warmup batches for both versions', service: { baseline: summarize(paired.baseline), after: summarize(paired.after) }, newsHttp: { baseline: summarize(pairedHttp.baseline), after: summarize(pairedHttp.after) } },
      paginationChecks: { exactTotals: true, empty: true, outOfRange: true, lastPage: true, slugFilter: true, internalCountNotExposed: true } };
    const output = path.resolve(__dirname, '../../docs/r2/evidence/performance-20261123', `${label}-database.json`);
    fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify({ output, publicService: report.publicService, httpResults }));
  } finally { await app?.close(); await db?.close(); await owner.end(); }
});
