import { describe, expect, it } from 'vitest';
import { evaluateFormula, parseRef, parseRange } from './formulas.js';

describe('parseRef', () => {
  it('parses A1', () => {
    expect(parseRef('A1')).toEqual({ row: 0, col: 0 });
    expect(parseRef('B2')).toEqual({ row: 1, col: 1 });
  });
});

describe('parseRange', () => {
  it('expands A1:A3 vertically', () => {
    const cells = parseRange('A1:A3');
    expect(cells).toHaveLength(3);
    expect(cells[0]).toEqual({ row: 0, col: 0 });
    expect(cells[2]).toEqual({ row: 2, col: 0 });
  });
});

describe('evaluateFormula', () => {
  const grid: Record<string, string> = {
    '0,0': '10',
    '1,0': '20',
    '2,0': '5',
  };
  const get = (r: number, c: number) => grid[`${r},${c}`] ?? '';

  it('sums a range', () => {
    expect(evaluateFormula('=SUM(A1:A3)', get)).toBe('35');
  });

  it('returns plain text unchanged', () => {
    expect(evaluateFormula('hello', get)).toBe('hello');
  });
});
