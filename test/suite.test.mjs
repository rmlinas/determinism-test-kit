import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { RepeatRunError, repeatSuite } from '../src/index.mjs';

function stableCase(id, value) {
  return {
    id,
    keys: ['value'],
    runs: 3,
    makeRun: () => {
      let count = 0;
      return () => {
        count += 1;
        return { value: `${value}:${count}` };
      };
    },
  };
}

describe('repeatSuite', () => {
  it('returns stable, unstable, and stable scenarios in the original order', async () => {
    let unstableFactoryCalls = 0;
    const results = await repeatSuite([
      stableCase('alpha', 'one'),
      {
        id: 'beta',
        keys: ['value'],
        runs: 5,
        makeRun: () => {
          unstableFactoryCalls += 1;
          const current = unstableFactoryCalls;
          return () => ({ value: current === 3 ? 'changed' : 'same' });
        },
      },
      stableCase('gamma', 'three'),
    ]);

    assert.deepEqual(
      results.map((entry) => entry.id),
      ['alpha', 'beta', 'gamma'],
    );
    assert.equal(results[0].report.stable, true);
    assert.equal(results[1].report.stable, false);
    assert.equal(results[1].report.firstMismatch, 3);
    assert.equal(results[1].report.completed, 3);
    assert.deepEqual(results[1].report.changedKeys, ['value']);
    assert.equal(results[2].report.stable, true);
    assert.equal(unstableFactoryCalls, 3);
  });

  it('does not share factory state across cases', async () => {
    const observed = [];

    await repeatSuite([
      {
        id: 'left',
        keys: ['count'],
        runs: 2,
        makeRun: () => {
          let count = 0;
          return () => {
            count += 1;
            observed.push(['left', count]);
            return { count };
          };
        },
      },
      {
        id: 'right',
        keys: ['count'],
        runs: 2,
        makeRun: () => {
          let count = 0;
          return () => {
            count += 1;
            observed.push(['right', count]);
            return { count };
          };
        },
      },
    ]);

    assert.deepEqual(observed, [
      ['left', 1],
      ['left', 1],
      ['right', 1],
      ['right', 1],
    ]);
  });

  it('rejects an empty case list and duplicate ids before running', async () => {
    let factoryCalls = 0;
    const makeRun = () => {
      factoryCalls += 1;
      return () => ({ value: 1 });
    };

    await assert.rejects(() => repeatSuite([]), /non-empty list/);
    await assert.rejects(
      () =>
        repeatSuite([
          { id: 'same', keys: ['value'], runs: 2, makeRun },
          { id: 'same', keys: ['value'], runs: 2, makeRun },
        ]),
      /duplicate suite case id: same/,
    );
    assert.equal(factoryCalls, 0);
  });

  it('names the scenario and trial when an internal run fails', async () => {
    let factoryCalls = 0;
    await assert.rejects(
      () =>
        repeatSuite([
          stableCase('ok', 'ready'),
          {
            id: 'broken',
            keys: ['value'],
            runs: 3,
            makeRun: () => {
              factoryCalls += 1;
              const trial = factoryCalls;
              return () => {
                if (trial === 2) {
                  throw new Error('fixture failed');
                }
                return { value: 1 };
              };
            },
          },
        ]),
      (error) => {
        assert.equal(error instanceof RepeatRunError, true);
        assert.equal(error.id, 'broken');
        assert.equal(error.trial, 2);
        assert.match(error.message, /broken/);
        assert.match(error.message, /trial 2/);
        return true;
      },
    );
  });
});
