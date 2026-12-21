import { describe, expect, it } from 'vitest';
import {
  computeStreak,
  getMonthGrid2027,
  getQuarterFromDate,
  getYear2027Progress,
} from './date2027';
import { createSeedState, getGoalProgress, parseImportedState } from './storage';

describe('2027 calendar & progress logic', () => {
  it('places Jan 1, 2027 on Friday (column index 4 in Mon-Sun grid)', () => {
    const jan = getMonthGrid2027(0);
    const jan1Idx = jan.findIndex((c) => c.dateStr === '2027-01-01');
    expect(jan1Idx).toBe(4);
    expect(jan[jan1Idx].inMonth).toBe(true);
  });

  it('has 28 days in Feb 2027 (non-leap year)', () => {
    const feb = getMonthGrid2027(1);
    const inMonthDays = feb.filter((c) => c.inMonth);
    expect(inMonthDays).toHaveLength(28);
    expect(inMonthDays[27].dateStr).toBe('2027-02-28');
  });

  it('computes countdown before 2027 and active progress inside 2027', () => {
    const pre = getYear2027Progress(new Date(2026, 11, 21, 12, 0, 0));
    expect(pre.phase).toBe('countdown');
    expect(pre.daysRemainingToStart).toBe(10);

    const mid = getYear2027Progress(new Date(2027, 6, 2, 12, 0, 0));
    expect(mid.phase).toBe('active');
    expect(mid.percent).toBeGreaterThan(49);
    expect(mid.percent).toBeLessThan(51);
  });

  it('maps dates to quarters and computes habit streaks accurately', () => {
    expect(getQuarterFromDate('2027-03-31')).toBe('Q1');
    expect(getQuarterFromDate('2027-04-01')).toBe('Q2');
    expect(getQuarterFromDate('2027-10-15')).toBe('Q4');

    const anchor = new Date(2027, 0, 10);
    expect(
      computeStreak(
        { '2027-01-10': true, '2027-01-09': true, '2027-01-08': true },
        anchor,
      ),
    ).toBe(3);
  });

  it('validates imported JSON and calculates goal progress', () => {
    const seed = createSeedState();
    const roundTrip = parseImportedState(JSON.stringify(seed));
    expect(roundTrip?.northStar).toBe(seed.northStar);
    expect(parseImportedState('{"bad": true}')).toBeNull();
    expect(parseImportedState('not-json')).toBeNull();

    expect(getGoalProgress(seed.goals[0])).toBe(67);

    const withSafeImg = parseImportedState(
      JSON.stringify({ ...seed, visionBoardImage: 'data:image/jpeg;base64,abc' }),
    );
    expect(withSafeImg?.visionBoardImage).toBe('data:image/jpeg;base64,abc');

    const withUnsafeImg = parseImportedState(
      JSON.stringify({
        ...seed,
        visionBoardImage: 'javascript:alert(1)',
        affirmationFont: 'charm',
      }),
    );
    expect(withUnsafeImg?.visionBoardImage).toBeUndefined();
    expect(withUnsafeImg?.affirmations.length).toBeGreaterThan(0);
    expect(withUnsafeImg?.affirmationFont).toBe('charm');
  });
});
