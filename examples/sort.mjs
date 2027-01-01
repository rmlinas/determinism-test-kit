// Local example for determinism-test-kit. From an installed package, import
// { repeat, select, RepeatRunError } from 'determinism-test-kit'.
// select is also available from 'determinism-test-kit/select'.
import { repeat } from '../src/index.mjs';

const WORDS = ['cherry', 'apple', 'banana'];

function sortWords() {
  return [...WORDS].sort((left, right) => left.localeCompare(right)).join(',');
}

const stable = await repeat({
  keys: ['joined'],
  runs: 3,
  makeRun: () => () => ({
    joined: sortWords(),
    generatedAt: new Date().toISOString(),
  }),
});

let trial = 0;
const unstable = await repeat({
  keys: ['joined'],
  runs: 3,
  makeRun: () => {
    trial += 1;
    const current = trial;
    return () => {
      const joined = sortWords();
      return {
        // The third result is deliberately altered so the example can show a mismatch.
        joined: current === 3 ? `${joined}!` : joined,
        generatedAt: new Date().toISOString(),
      };
    };
  },
});

console.log('stable sort', JSON.stringify(stable));
console.log('altered third result', JSON.stringify(unstable));

if (!stable.stable || unstable.stable || unstable.firstMismatch !== 3) {
  throw new Error('example did not observe the expected stable and unstable outcomes');
}
