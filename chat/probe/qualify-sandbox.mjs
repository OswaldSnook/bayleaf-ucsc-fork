// Operator-only qualification. Active mode pauses and wakes the synthetic fixture.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

export async function qualifySandboxHTTP(target = 'https://probe.bayleaf.dev', password, wake = false) {
  password ??= JSON.parse(await readFile(new URL('worker.secrets.json', import.meta.url), 'utf8')).PROBE_PASSWORD;
  assert.ok(password);
  const path = wake ? '/api/sandbox/wake' : '/api/sandbox';
  const layer = wake ? 'sandbox_wake' : 'sandbox';
  for (const method of ['GET', 'HEAD']) {
    const denied = await fetch(`${target}${path}`, { method, redirect: 'manual', signal: AbortSignal.timeout(10000) });
    assert.equal(denied.status, 401);
    assert.equal(denied.headers.get('server-timing'), null);
    await denied.body?.cancel();
    const start = performance.now();
    const response = await fetch(`${target}${path}`, {
      method, redirect: 'manual', signal: AbortSignal.timeout(wake ? 60000 : 35000),
      headers: { Authorization: `Basic ${btoa(`probe:${password}`)}` },
    });
    const result = response.headers.get('x-bayleaf-probe-result');
    const cleanup = response.headers.get('x-bayleaf-probe-cleanup');
    console.log(JSON.stringify({ layer, method, status: response.status, result, cleanup,
      elapsed_ms: Math.round(performance.now() - start), timing: response.headers.get('server-timing') }));
    assert.equal(response.status, 200);
    assert.equal(result, 'ok');
    assert.equal(response.headers.get('x-bayleaf-probe-metrics-version'), '2');
    assert.equal(response.headers.get('cache-control'), 'no-store');
    if (wake) {
      assert.equal(cleanup, 'confirmed');
      for (const phase of ['standby', 'wake', 'return_to_standby']) {
        assert.match(response.headers.get('server-timing'), new RegExp(`\\bp_${phase};dur=`));
      }
    }
    if (method === 'HEAD') assert.equal(await response.text(), '');
    else {
      const body = await response.json();
      assert.equal(body.layer, layer); assert.equal(body.version, 2); assert.equal(body.result, 'ok');
      assert.equal(Object.hasOwn(body, 'id'), false); assert.equal(Object.hasOwn(body, 'state'), false);
      assert.ok(Math.abs(body.metrics.total - body.metrics.accounted - body.metrics.unaccounted) < 0.1);
    }
  }
}
