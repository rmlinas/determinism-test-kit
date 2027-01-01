import {
  RepeatRunError,
  repeat,
  repeatSuite,
  select,
  type RepeatOptions,
  type RepeatReport,
  type RepeatSuiteResult,
  type SelectedFields,
} from 'determinism-test-kit';
import { select as selectFromSubmodule } from 'determinism-test-kit/select';

const selected: SelectedFields = select({ joined: 'apple,banana' }, ['joined']);
const selectedAgain: SelectedFields = selectFromSubmodule({ joined: selected.joined }, ['joined']);

const options: RepeatOptions = {
  keys: ['joined'],
  runs: 2,
  makeRun: () => () => ({ joined: selectedAgain.joined }),
};

const pending: Promise<RepeatReport> = repeat(options);
const suitePending: Promise<RepeatSuiteResult[]> = repeatSuite([
  { id: 'stable-sort', ...options },
]);
const error = new RepeatRunError(1);

void pending;
void suitePending;
void error.trial;
