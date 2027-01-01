import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { select } from '../src/select.mjs';

describe('select', () => {
  it('ignores field order in the result and in the key list', () => {
    const fromResultOrder = select({ alpha: 1, beta: 'ok', gamma: true }, ['alpha', 'beta', 'gamma']);
    const fromOtherOrder = select({ gamma: true, alpha: 1, beta: 'ok' }, ['gamma', 'alpha', 'beta']);

    assert.equal(fromResultOrder.alpha, fromOtherOrder.alpha);
    assert.equal(fromResultOrder.beta, fromOtherOrder.beta);
    assert.equal(fromResultOrder.gamma, fromOtherOrder.gamma);
    assert.equal(typeof fromResultOrder.alpha, typeof fromOtherOrder.alpha);
  });

  it('treats 1 and "1" as different because comparison uses value and type', () => {
    const numeric = select({ token: 1 }, ['token']);
    const text = select({ token: '1' }, ['token']);

    assert.notEqual(numeric.token, text.token);
    assert.equal(typeof numeric.token, 'number');
    assert.equal(typeof text.token, 'string');
  });

  it('keeps only the requested own scalar fields', () => {
    const selected = select(
      { title: 'notes', count: 2, extra: 'ignored', flag: false, empty: null },
      ['title', 'count', 'flag', 'empty'],
    );

    assert.deepEqual(selected, {
      title: 'notes',
      count: 2,
      flag: false,
      empty: null,
    });
  });

  it('preserves __proto__ as an own scalar without changing the prototype', () => {
    const source = JSON.parse('{"__proto__":null}');
    const snapshot = select(source, ['__proto__']);
    assert.equal(Object.getPrototypeOf(snapshot), Object.prototype);
    assert.equal(Object.hasOwn(snapshot, '__proto__'), true);
    assert.deepEqual(snapshot, source);
  });

  it('rejects a missing key', () => {
    assert.throws(() => select({ title: 'notes' }, ['title', 'count']), /missing key: count/);
  });

  it('rejects NaN', () => {
    assert.throws(() => select({ score: Number.NaN }, ['score']), /JSON scalar/);
  });

  it('rejects an array field', () => {
    assert.throws(() => select({ items: ['a', 'b'] }, ['items']), /JSON scalar/);
  });

  it('rejects an array result', () => {
    assert.throws(() => select(['a', 'b'], ['0']), /non-array object/);
  });

  it('rejects empty keys', () => {
    assert.throws(() => select({ title: 'notes' }, []), /non-empty unique list/);
  });

  it('rejects an empty key name', () => {
    assert.throws(() => select({ '': 'notes', title: 'notes' }, ['']), /non-empty unique list/);
  });

  it('rejects duplicate keys', () => {
    assert.throws(() => select({ title: 'notes' }, ['title', 'title']), /non-empty unique list/);
  });

  it('rejects inherited fields', () => {
    const result = Object.create({ title: 'inherited' });
    result.count = 1;
    assert.throws(() => select(result, ['title']), /missing key: title/);
  });
});
