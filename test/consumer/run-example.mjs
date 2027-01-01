import { repeatSuite } from 'determinism-test-kit';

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
    }),
  },
]);

if (
  results[0]?.report.stable !== true ||
  results[1]?.report.firstMismatch !== 3 ||
  results[2]?.report.stable !== true
) {
  throw new Error('installed suite example did not observe the expected outcomes');
}

console.log(JSON.stringify(results));
