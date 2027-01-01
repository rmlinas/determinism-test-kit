// Local example for determinism-test-kit. From an installed package, import
// { repeatSuite } from 'determinism-test-kit'.
import { repeatSuite } from '../src/index.mjs';

const WORDS = ['cherry', 'apple', 'banana'];

function sortWords() {
  return [...WORDS].sort((left, right) => left.localeCompare(right)).join(',');
}

let alteredTrial = 0;

const results = await repeatSuite([
  {
    id: 'stable-sort',
    keys: ['joined'],
    runs: 3,
    makeRun: () => () => ({
      joined: sortWords(),
      generatedAt: new Date().toISOString(),
    }),
  },
  {
    id: 'third-result-differs',
    keys: ['joined'],
    runs: 3,
    makeRun: () => {
      alteredTrial += 1;
      const current = alteredTrial;
      return () => ({
        // No random values: the third trial is altered on purpose.
        joined: current === 3 ? `${sortWords()}!` : sortWords(),
        generatedAt: new Date().toISOString(),
      });
    },
  },
  {
    id: 'stable-again',
    keys: ['joined'],
    runs: 3,
    makeRun: () => () => ({
      joined: sortWords(),
      generatedAt: new Date().toISOString(),
    }),
  },
]);

console.log(JSON.stringify(results, null, 2));

if (
  results.length !== 3 ||
  results[0].id !== 'stable-sort' ||
  results[1].id !== 'third-result-differs' ||
  results[2].id !== 'stable-again' ||
  results[0].report.stable !== true ||
  results[1].report.stable !== false ||
  results[1].report.firstMismatch !== 3 ||
  results[2].report.stable !== true
) {
  throw new Error('suite example did not observe the expected stable and unstable outcomes');
}
