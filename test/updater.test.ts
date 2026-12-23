import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { isNewer, Updater } from '../src/server/updater.ts';

function setup(latest: string, version = '1.9.0') {
  const dir = mkdtempSync(join(tmpdir(), 'party-updater-'));
  const requestFile = join(dir, 'request');
  const statusFile = join(dir, 'status.json');
  const fetcher = (async () => Response.json({ tag_name: latest })) as typeof fetch;
  const create = () => new Updater({ version, requestFile, statusFile, fetcher, onChange() {} });
  const report = (state: string, target = latest.slice(1), at = new Date()) =>
    writeFileSync(statusFile, JSON.stringify({ state, version: target, message: '', at: at.toISOString() }));
  return { create, requestFile, report };
}

test('versions compare by number, not by text', () => {
  assert.ok(isNewer('1.10.0', '1.9.0'));
  assert.ok(!isNewer('1.9.0', '1.9.0'));
  assert.ok(!isNewer('1.9.9', '2.0.0'));
});

test('an update goes from available to working to failed, and can be retried', async () => {
  const { create, requestFile, report } = setup('v1.10.0');
  const updater = create();
  assert.equal(updater.view(), undefined);
  await updater.check();
  assert.deepEqual(updater.view(), { state: 'available', version: '1.10.0' });

  updater.start();
  assert.ok(existsSync(requestFile));
  assert.deepEqual(updater.view(), { state: 'working', version: '1.10.0', step: 'starting' });
  report('downloading');
  assert.equal(updater.view()?.step, 'downloading');
  report('failed');
  assert.equal(updater.view()?.state, 'failed');
  updater.start();
  assert.equal(updater.view()?.state, 'working');
});

test('nothing is offered when up to date, or in a development copy', async () => {
  for (const version of ['1.10.0', 'dev']) {
    const updater = setup('v1.10.0', version).create();
    await updater.check();
    updater.start();
    assert.equal(updater.view(), undefined);
  }
});

test('the restarted server explains a rollback, and ignores an update that stalled', async () => {
  const { create, report } = setup('v1.10.0');
  report('failed');
  const updater = create();
  await updater.check();
  assert.equal(updater.view()?.state, 'failed');
  report('installing', '1.10.0', new Date(Date.now() - 3_600_000));
  assert.equal(updater.view()?.state, 'available');
});
