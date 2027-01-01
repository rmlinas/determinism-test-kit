import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RepeatRunError, repeat, repeatSuite } from '../src/index.mjs';
import { select } from '../src/select.mjs';

describe('boundary cases', () => {
  it('accepts suite runs at the inclusive bounds 2 and 1000', async () => {
    const results = await repeatSuite([
      {
        id: 'low',
        keys: ['value'],
        runs: 2,
        makeRun: () => () => ({ value: 1 }),
      },
      {
        id: 'high',
        keys: ['value'],
        runs: 1000,
        makeRun: () => () => ({ value: 1 }),
      },
    ]);

    assert.equal(results[0].report.completed, 2);
    assert.equal(results[1].report.completed, 1000);
  });

  for (const runs of [0, 1001]) {
    it(`rejects suite runs=${runs} before any factory starts`, async () => {
      let factoryCalls = 0;

      await assert.rejects(
        () =>
          repeatSuite([
            {
              id: 'ready',
              keys: ['value'],
              runs: 2,
              makeRun: () => {
                factoryCalls += 1;
                return () => ({ value: 1 });
              },
            },
            {
              id: 'bad-runs',
              keys: ['value'],
              runs,
              makeRun: () => {
                factoryCalls += 1;
                return () => ({ value: 1 });
              },
            },
          ]),
        /runs must be an integer/,
      );

      assert.equal(factoryCalls, 0);
    });
  }

  it('rejects a single repeat with runs 0 or 1001 before the factory starts', async () => {
    for (const runs of [0, 1001]) {
      let factoryCalls = 0;
      await assert.rejects(
        () =>
          repeat({
            keys: ['value'],
            runs,
            makeRun: () => {
              factoryCalls += 1;
              return () => ({ value: 1 });
            },
          }),
        /runs must be an integer/,
      );
      assert.equal(factoryCalls, 0);
    }
  });

  it('wraps an async factory failure with the trial number', async () => {
    await assert.rejects(
      () =>
        repeat({
          keys: ['value'],
          runs: 3,
          makeRun: async () => {
            throw new Error('async factory failed');
          },
        }),
      (error) => {
        assert.equal(error instanceof RepeatRunError, true);
        assert.equal(error.trial, 1);
        assert.equal(error.cause instanceof Error, true);
        assert.equal(error.cause.message, 'async factory failed');
        return true;
      },
    );
  });

  it('rejects a missing selected field without exposing other values', async () => {
    await assert.rejects(
      () =>
        repeat({
          keys: ['count'],
          runs: 2,
          makeRun: () => () => ({ title: 'notes' }),
        }),
      (error) => {
        assert.equal(error instanceof RepeatRunError, true);
        assert.equal(error.trial, 1);
        assert.match(String(error.cause), /missing key: count/);
        assert.equal(JSON.stringify(error).includes('notes'), false);
        return true;
      },
    );
  });

  it('rejects a null result', async () => {
    assert.throws(() => select(null, ['value']), /non-array object/);

    await assert.rejects(
      () =>
        repeat({
          keys: ['value'],
          runs: 2,
          makeRun: () => () => null,
        }),
      (error) => {
        assert.equal(error instanceof RepeatRunError, true);
        assert.equal(error.trial, 1);
        return true;
      },
    );
  });

  it('stays stable when only an ignored time field changes', async () => {
    let stamp = 0;
    const report = await repeat({
      keys: ['label'],
      runs: 3,
      makeRun: () => () => {
        stamp += 1;
        return { label: 'ready', observedAt: `tick-${stamp}` };
      },
    });

    assert.equal(report.stable, true);
    assert.deepEqual(report.changedKeys, []);
    assert.equal(JSON.stringify(report).includes('tick-'), false);
  });

  it('does not return compared field values in the report', async () => {
    const report = await repeat({
      keys: ['token'],
      runs: 2,
      makeRun: () => () => ({ token: 'compared-secret-token' }),
    });

    const encoded = JSON.stringify(report);
    assert.equal(encoded.includes('compared-secret-token'), false);
    assert.deepEqual(Object.keys(report).sort(), [
      'changedKeys',
      'completed',
      'firstMismatch',
      'stable',
    ]);
  });

  it('stops only the mismatching scenario and continues the suite', async () => {
    let laterFactoryCalls = 0;
    const results = await repeatSuite([
      {
        id: 'first-stable',
        keys: ['value'],
        runs: 3,
        makeRun: () => () => ({ value: 'ok' }),
      },
      {
        id: 'second-changes',
        keys: ['value'],
        runs: 4,
        makeRun: () => {
          laterFactoryCalls += 1;
          const current = laterFactoryCalls;
          return () => ({ value: current === 3 ? 'changed' : 'ok' });
        },
      },
      {
        id: 'third-stable',
        keys: ['value'],
        runs: 3,
        makeRun: () => () => ({ value: 'ok' }),
      },
    ]);

    assert.equal(results[1].report.firstMismatch, 3);
    assert.equal(results[1].report.completed, 3);
    assert.equal(laterFactoryCalls, 3);
    assert.equal(results[2].report.stable, true);
    assert.equal(results[2].id, 'third-stable');
  });
});
