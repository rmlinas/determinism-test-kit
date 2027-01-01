# determinism-test-kit

A small Node.js library that repeats asynchronous functions in fresh trials and compares selected result fields. It can also run several named scenarios in sequence.

Each trial asks a factory for a new run function, then calls that function. The library records whether the selected fields stayed the same. It reports the first mismatch without including field values.

**A finite number of trials does not prove determinism.** Matching results only show that the observed trials agreed on the selected fields. A later run, a different input, or an unselected field can still differ. `runs` is capped at 1000, so a passing report is evidence about that finite sample only.

Requires Node.js 22 or newer. The package is ESM and ships TypeScript declarations.

The package exports the main module and a `./select` submodule:

```js
import { repeat, repeatSuite, select, RepeatRunError } from 'determinism-test-kit';
import { select as selectFields } from 'determinism-test-kit/select';
```

`repeat` and `RepeatRunError` are available from the main module only.

## Screenshot

![Determinism Test Kit output comparing a stable sort and a changed result](docs/screenshots/determinism-test-kit.png)

Captured from the included example.

## Install

```sh
npm install determinism-test-kit
```

## API

### `select(result, keys)`

Copy a non-empty unique list of own top-level JSON scalar fields from `result`.

- `keys` must be a non-empty array of unique non-empty strings.
- Each key must be an own property of `result`.
- Each selected value must be a JSON scalar: a finite number, a string, a boolean, or `null`.
- Arrays, objects, `NaN`, `Infinity`, and missing keys are rejected.
- Field order does not matter. Comparison uses both value and type, so `1` and `"1"` are different.

`select` can be imported from `determinism-test-kit` or `determinism-test-kit/select`.

### `repeat({ makeRun, keys, runs = 10 })`

Run sequential trials and compare selected fields with the first trial.

1. Validate `runs` and `keys` before calling `makeRun`.
2. Call `makeRun()` to obtain a fresh function.
3. Await that function and select `keys` from its result.
4. Repeat until the trial count is reached or a selected field changes.

`runs` must be an integer from 2 to 1000 inclusive. Values such as `0`, `1`, a fraction, or `1001` are rejected before the factory runs.

The returned report is:

```ts
{
  stable: boolean;
  completed: number;
  firstMismatch: number | null;
  changedKeys: string[];
}
```

Trials are numbered from 1. A successful comparison returns `firstMismatch: null` and `changedKeys: []`. On the first difference, `repeat` stops and sets `completed` and `firstMismatch` to that trial number. `changedKeys` lists the selected keys that differed. The report does not contain field values.

If a trial throws, `makeRun` does not return a function, or `select` rejects the result, `repeat` rejects the promise with a `RepeatRunError`. That error carries the trial number in `trial` and the original failure in `cause`.

### `repeatSuite(cases)`

Run several named `repeat` scenarios sequentially.

Each case needs a unique non-empty `id` plus the `repeat` option fields `makeRun`, `keys`, and optional `runs`. The list must be non-empty. Duplicate ids are rejected before any factory runs. Invalid `runs` or `keys` on any case are also rejected before execution starts.

`repeatSuite` returns `[{ id, report }, ...]` in the original case order. A mismatch stops only that scenario; later scenarios still run. If a trial fails internally, the thrown `RepeatRunError` includes both the scenario `id` and the `trial` number.

## Example

```js
import { repeat } from 'determinism-test-kit';

const words = ['cherry', 'apple', 'banana'];

const report = await repeat({
  keys: ['joined'],
  runs: 3,
  makeRun: () => () => ({
    joined: [...words].sort((a, b) => a.localeCompare(b)).join(','),
    generatedAt: new Date().toISOString(),
  }),
});
```

`generatedAt` is ignored because it is not in `keys`. See `examples/sort.mjs` for a stable sort and a third result that is deliberately altered. See `examples/suite.mjs` for three named scenarios, including one that changes on the third trial without using random numbers.

## Type checks

This package checks its own declarations with:

```sh
npm run typecheck
```

That script runs `tsc -p tsconfig.json`. After installing the packed library in a separate TypeScript project, check consumer declarations with:

```sh
npx tsc --strict --noEmit --module nodenext --moduleResolution nodenext --target es2022 --moduleDetection force consumer.ts
```

## Limits

This library compares selected scalars from a finite set of in-process trials. It does not inspect unselected fields, concurrency, clocks, or external services. Passing these checks is evidence about those trials only. Increasing `runs` still cannot turn a finite sample into a proof that every future run will match.

## License

MIT. See [LICENSE](LICENSE).
