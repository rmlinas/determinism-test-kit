import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { repeat } from '../src/index.mjs';

describe('repeat', () => {
  it('calls makeRun anew so three isolated counters all return 1', async () => {
    const observed = [];
    let factoryCalls = 0;

    const report = await repeat({
      keys: ['value'],
      runs: 3,
      makeRun: () => {
        factoryCalls += 1;
        let count = 0;
        return () => {
          count += 1;
          observed.push(count);
          return { value: count };
        };
      },
    });

    assert.equal(factoryCalls, 3);
    assert.deepEqual(observed, [1, 1, 1]);
    assert.equal(report.stable, true);
    assert.equal(report.completed, 3);
    assert.equal(report.firstMismatch, null);
    assert.deepEqual(report.changedKeys, []);
  });

  it('detects changed own __proto__ scalar values', async () => {
    let count = 0;
    const report = await repeat({
      keys: ['__proto__'],
      runs: 2,
      makeRun: () => () => ({ ['__proto__']: ++count }),
    });
    assert.deepEqual(report, {
      stable: false, completed: 2, firstMismatch: 2, changedKeys: ['__proto__'],
    });
  });

  it('uses 10 runs by default', async () => {
    let factoryCalls = 0;
    const report = await repeat({
      keys: ['value'],
      makeRun: () => {
        factoryCalls += 1;
        return () => ({ value: 1 });
      },
    });

    assert.equal(factoryCalls, 10);
    assert.equal(report.completed, 10);
    assert.equal(report.stable, true);
  });

  it('runs sequentially', async () => {
    const order = [];
    let active = 0;

    await repeat({
      keys: ['value'],
      runs: 3,
      makeRun: () => async () => {
        active += 1;
        assert.equal(active, 1);
        order.push('start');
        await Promise.resolve();
        order.push('end');
        active -= 1;
        return { value: 1 };
      },
    });

    assert.deepEqual(order, ['start', 'end', 'start', 'end', 'start', 'end']);
  });

  for (const runs of [0, 1, 2.5, 1001]) {
    it(`rejects runs=${runs} before calling the factory`, async () => {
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
    });
  }

  it('accepts the inclusive bounds 2 and 1000', async () => {
    const low = await repeat({
      keys: ['value'],
      runs: 2,
      makeRun: () => () => ({ value: 1 }),
    });
    const high = await repeat({
      keys: ['value'],
      runs: 1000,
      makeRun: () => () => ({ value: 1 }),
    });

    assert.equal(low.completed, 2);
    assert.equal(high.completed, 1000);
  });
});
