import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as main from '../../src/index.mjs';
import * as selectModule from '../../src/select.mjs';

describe('runtime exports', () => {
  it('exports select from the main module and the select submodule', () => {
    assert.equal(typeof main.select, 'function');
    assert.equal(typeof selectModule.select, 'function');
    assert.equal(typeof main.repeat, 'function');
    assert.equal(typeof main.RepeatRunError, 'function');
  });

  it('does not export repeat or RepeatRunError from the select submodule', () => {
    assert.equal('repeat' in selectModule, false);
    assert.equal('RepeatRunError' in selectModule, false);
  });
});
