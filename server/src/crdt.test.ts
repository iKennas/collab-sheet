import { describe, expect, it } from 'vitest';
import { applyUpdate, mergeCell, cellKey } from './crdt.js';

describe('mergeCell', () => {
  it('picks higher timestamp', () => {
    const a = { raw: 'old', ts: 1, clientId: 'a' };
    const b = { raw: 'new', ts: 2, clientId: 'b' };
    expect(mergeCell(a, b).raw).toBe('new');
    expect(mergeCell(b, a).raw).toBe('new');
  });

  it('breaks ties by clientId', () => {
    const a = { raw: 'x', ts: 5, clientId: 'aaa' };
    const b = { raw: 'y', ts: 5, clientId: 'bbb' };
    expect(mergeCell(a, b).raw).toBe('y');
  });
});

describe('applyUpdate', () => {
  it('stores merged value in state', () => {
    const key = cellKey(0, 0);
    const state = applyUpdate(new Map(), key, { raw: 'hi', ts: 1, clientId: 'c1' });
    expect(state.get(key)?.raw).toBe('hi');
  });
});
