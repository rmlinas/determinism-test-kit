import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RepeatRunError, repeat } from '../src/index.mjs';

describe('repeat divergence', () => {
  it('succeeds when only an ignored time field changes', async () => {
    let stamp = 0;
    const report = await repeat({
      keys: ['version'],
      runs: 4,
      makeRun: () => () => {
        stamp += 1;
        return { version: '1.0.0', time: `2026-01-0${stamp}T00:00:00Z` };
      },
    });

    assert.deepEqual(report, {
      stable: true,
      completed: 4,
      firstMismatch: null,
      changedKeys: [],
    });
  });

  it('stops at the first difference when the third run changes version', async () => {
    let factoryCalls = 0;
    const report = await repeat({
      keys: ['version'],
      runs: 6,
      makeRun: () => {
        factoryCalls += 1;
        const version = factoryCalls === 3 ? '2.0.0' : '1.0.0';
        return () => ({ version, time: `tick-${factoryCalls}` });
      },
    });

    assert.equal(factoryCalls, 3);
    assert.equal(report.stable, false);
    assert.equal(report.completed, 3);
    assert.equal(report.firstMismatch, 3);
    assert.deepEqual(report.changedKeys, ['version']);
  });

  it('rejects the promise with the trial number when the second trial fails', async () => {
    let factoryCalls = 0;

    await assert.rejects(
      () =>
        repeat({
          keys: ['version'],
          runs: 4,
          makeRun: () => {
            factoryCalls += 1;
            const trial = factoryCalls;
            return () => {
              if (trial === 2) {
                throw new Error('fixture failed');
              }
              return { version: '1.0.0' };
            };
          },
        }),
      (error) => {
        assert.equal(error instanceof RepeatRunError, true);
        assert.equal(error.trial, 2);
        assert.equal(factoryCalls, 2);
        return true;
      },
    );
  });

  it('does not put field values in the report', async () => {
    const report = await repeat({
      keys: ['version', 'label'],
      runs: 3,
      makeRun: () => {
        const version = 'secret-version-value';
        return () => ({ version, label: 'alpha' });
      },
    });

    const encoded = JSON.stringify(report);
    assert.equal(encoded.includes('secret-version-value'), false);
    assert.equal(encoded.includes('alpha'), false);
    assert.deepEqual(Object.keys(report).sort(), ['changedKeys', 'completed', 'firstMismatch', 'stable']);
  });

  it('reports changed keys without values when types differ', async () => {
    let factoryCalls = 0;
    const report = await repeat({
      keys: ['token'],
      runs: 2,
      makeRun: () => {
        factoryCalls += 1;
        const token = factoryCalls === 1 ? 1 : '1';
        return () => ({ token });
      },
    });

    assert.equal(report.stable, false);
    assert.equal(report.firstMismatch, 2);
    assert.deepEqual(report.changedKeys, ['token']);
    assert.equal(JSON.stringify(report).includes('"1"'), false);
  });
});
