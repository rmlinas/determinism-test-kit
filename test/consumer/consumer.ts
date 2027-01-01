import {
  RepeatRunError,
  repeat,
  repeatSuite,
  select,
  type RepeatReport,
  type RepeatSuiteResult,
} from 'determinism-test-kit';
import { select as selectFromSubmodule } from 'determinism-test-kit/select';

const selected = select({ joined: 'apple,banana,cherry', extra: 1 }, ['joined']);
const selectedAgain = selectFromSubmodule({ joined: selected.joined }, ['joined']);

const reportPromise: Promise<RepeatReport> = repeat({
  keys: ['joined'],
  runs: 2,
  makeRun: () => () => ({ joined: selectedAgain.joined }),
});

const suitePromise: Promise<RepeatSuiteResult[]> = repeatSuite([
  {
    id: 'stable-joined',
    keys: ['joined'],
    runs: 2,
    makeRun: () => () => ({ joined: selected.joined }),
  },
]);

const error = new RepeatRunError(1);

void reportPromise;
void suitePromise;
void error.trial;
