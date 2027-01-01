/**
 * Select own top-level JSON scalar fields from a result object.
 *
 * Comparison later uses both value and type, so a snapshot keeps the
 * original scalar types rather than coercing them.
 */

const KEYS_ERROR = 'keys must be a non-empty unique list of top-level keys';

/**
 * @param {unknown} keys
 * @returns {string[]}
 */
export function assertKeys(keys) {
  if (!Array.isArray(keys) || keys.length === 0) {
    throw new TypeError(KEYS_ERROR);
  }

  const seen = new Set();
  const normalized = [];
  for (const key of keys) {
    if (typeof key !== 'string' || key.length === 0) {
      throw new TypeError(KEYS_ERROR);
    }
    if (seen.has(key)) {
      throw new TypeError(KEYS_ERROR);
    }
    seen.add(key);
    normalized.push(key);
  }
  return normalized;
}

/**
 * @param {unknown} value
 * @returns {value is string | number | boolean | null}
 */
export function isJsonScalar(value) {
  if (value === null) {
    return true;
  }
  const type = typeof value;
  if (type === 'string' || type === 'boolean') {
    return true;
  }
  if (type === 'number') {
    return Number.isFinite(value);
  }
  return false;
}

/**
 * @param {unknown} left
 * @param {unknown} right
 * @returns {boolean}
 */
export function scalarsEqual(left, right) {
  return typeof left === typeof right && left === right;
}

/**
 * @param {unknown} result
 * @param {unknown} keys
 * @returns {Record<string, string | number | boolean | null>}
 */
export function select(result, keys) {
  const selectedKeys = assertKeys(keys);

  if (result === null || typeof result !== 'object' || Array.isArray(result)) {
    throw new TypeError('result must be a non-array object');
  }

  /** @type {Record<string, string | number | boolean | null>} */
  const selected = {};
  for (const key of selectedKeys) {
    if (!Object.hasOwn(result, key)) {
      throw new Error(`missing key: ${key}`);
    }
    const value = /** @type {Record<string, unknown>} */ (result)[key];
    if (Array.isArray(value) || !isJsonScalar(value)) {
      throw new TypeError(`field ${key} must be an own JSON scalar`);
    }
    // Define an own data property even for Object.prototype's __proto__ setter.
    Object.defineProperty(selected, key, {
      value, enumerable: true, writable: true, configurable: true,
    });
  }
  return selected;
}
