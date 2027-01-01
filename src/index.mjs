import { assertKeys, scalarsEqual, select } from './select.mjs';

export { select } from './select.mjs';

const MIN_RUNS = 2;
const MAX_RUNS = 1000;

/**
 * Error thrown when a trial cannot produce a comparable result.
 * The original failure is attached as `cause`. Field values are omitted.
 */
export class RepeatRunError extends Error {
  /**
   * @param {number} trial
   * @param {unknown} [cause]
   * @param {string} [id]
   */
  constructor(trial, cause, id) {
    super(
      id === undefined
        ? `repeat trial ${trial} failed`
        : `repeat scenario ${id} trial ${trial} failed`,
      { cause },
    );
    this.name = 'RepeatRunError';
    this.trial = trial;
    if (id !== undefined) {
      this.id = id;
    }
  }
}

/**
 * @param {unknown} runs
 * @returns {number}
 */
function assertRuns(runs) {
  if (!Number.isInteger(runs) || runs < MIN_RUNS || runs > MAX_RUNS) {
    throw new RangeError(`runs must be an integer from ${MIN_RUNS} to ${MAX_RUNS} inclusive`);
  }
  return runs;
}

/**
 * @param {Record<string, string | number | boolean | null>} baseline
 * @param {Record<string, string | number | boolean | null>} current
 * @param {string[]} keys
 * @returns {string[]}
 */
function diffKeys(baseline, current, keys) {
  const changed = [];
  for (const key of keys) {
    if (!scalarsEqual(baseline[key], current[key])) {
      changed.push(key);
    }
  }
  return changed;
}

/**
 * Run a factory-created function several times and compare selected fields.
 *
 * Each trial calls `makeRun()` again, then awaits the returned function.
 * Trials run sequentially. Comparison is against the first selected result.
 *
 * @param {{
 *   makeRun: () => unknown,
 *   keys: unknown,
 *   runs?: unknown,
 * }} options
 * @returns {Promise<{
 *   stable: boolean,
 *   completed: number,
 *   firstMismatch: number | null,
 *   changedKeys: string[],
 * }>}
 */
export async function repeat(options) {
  if (options === null || typeof options !== 'object' || Array.isArray(options)) {
    throw new TypeError('repeat requires an options object');
  }

  const { makeRun, keys, runs = 10 } = options;
  const runCount = assertRuns(runs);
  const selectedKeys = assertKeys(keys);

  if (typeof makeRun !== 'function') {
    throw new TypeError('makeRun must be a function');
  }

  /** @type {Record<string, string | number | boolean | null> | null} */
  let baseline = null;

  for (let trial = 1; trial <= runCount; trial += 1) {
    /** @type {Record<string, string | number | boolean | null>} */
    let selected;
    try {
      const run = await makeRun();
      if (typeof run !== 'function') {
        throw new TypeError('makeRun must return a function');
      }
      const result = await run();
      selected = select(result, selectedKeys);
    } catch (cause) {
      throw new RepeatRunError(trial, cause);
    }

    if (baseline === null) {
      baseline = selected;
      continue;
    }

    const changedKeys = diffKeys(baseline, selected, selectedKeys);
    if (changedKeys.length > 0) {
      return {
        stable: false,
        completed: trial,
        firstMismatch: trial,
        changedKeys,
      };
    }
  }

  return {
    stable: true,
    completed: runCount,
    firstMismatch: null,
    changedKeys: [],
  };
}

export { repeatSuite } from './suite.mjs';
