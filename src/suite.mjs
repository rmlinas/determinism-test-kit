import { RepeatRunError, repeat } from './index.mjs';
import { assertKeys } from './select.mjs';

const MIN_RUNS = 2;
const MAX_RUNS = 1000;

/**
 * @param {unknown} runs
 */
function assertRuns(runs) {
  if (runs === undefined) {
    return;
  }
  if (!Number.isInteger(runs) || runs < MIN_RUNS || runs > MAX_RUNS) {
    throw new RangeError(`runs must be an integer from ${MIN_RUNS} to ${MAX_RUNS} inclusive`);
  }
}

/**
 * @param {unknown} cases
 * @returns {Array<{
 *   id: string,
 *   makeRun: unknown,
 *   keys: unknown,
 *   runs: unknown,
 * }>}
 */
function assertCases(cases) {
  if (!Array.isArray(cases) || cases.length === 0) {
    throw new TypeError('repeatSuite requires a non-empty list of cases');
  }

  const seen = new Set();
  const normalized = [];

  for (const entry of cases) {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new TypeError('each suite case must be an object with a unique id');
    }

    const { id, makeRun, keys, runs } = entry;
    if (typeof id !== 'string' || id.length === 0) {
      throw new TypeError('each suite case must have a non-empty string id');
    }
    if (seen.has(id)) {
      throw new TypeError(`duplicate suite case id: ${id}`);
    }
    seen.add(id);
    assertRuns(runs);
    assertKeys(keys);
    if (typeof makeRun !== 'function') {
      throw new TypeError('makeRun must be a function');
    }
    normalized.push({ id, makeRun, keys, runs });
  }

  return normalized;
}

/**
 * Run several named repeat scenarios sequentially.
 *
 * Each case uses the existing `repeat` loop. A mismatch stops only that
 * scenario; later cases still run. An internal trial failure includes the
 * scenario id and trial number.
 *
 * @param {unknown} cases
 * @returns {Promise<Array<{
 *   id: string,
 *   report: {
 *     stable: boolean,
 *     completed: number,
 *     firstMismatch: number | null,
 *     changedKeys: string[],
 *   },
 * }>>}
 */
export async function repeatSuite(cases) {
  const suiteCases = assertCases(cases);
  const results = [];

  for (const entry of suiteCases) {
    try {
      const options = {
        makeRun: entry.makeRun,
        keys: entry.keys,
      };
      if (entry.runs !== undefined) {
        options.runs = entry.runs;
      }
      const report = await repeat(options);
      results.push({ id: entry.id, report });
    } catch (error) {
      if (error instanceof RepeatRunError) {
        throw new RepeatRunError(error.trial, error.cause, entry.id);
      }
      throw error;
    }
  }

  return results;
}
