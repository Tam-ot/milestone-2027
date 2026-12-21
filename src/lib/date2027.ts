import type { Quarter } from '../types';

export const MONTHS_VI = [
  'Tháng 1',
  'Tháng 2',
  'Tháng 3',
  'Tháng 4',
  'Tháng 5',
  'Tháng 6',
  'Tháng 7',
  'Tháng 8',
  'Tháng 9',
  'Tháng 10',
  'Tháng 11',
  'Tháng 12',
] as const;

export const WEEKDAYS_VI = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const;

export interface CalendarCell {
  dateStr: string;
  day: number;
  inMonth: boolean;
  isWeekend: boolean;
}

export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getDaysInMonth(year: number, monthIndex: number): number {
  return new Date(year, monthIndex + 1, 0).getDate();
}

/**
 * Generates a 35- or 42-cell Mon-Sun calendar grid for a month in 2027.
 */
export function getMonthGrid2027(monthIndex: number): CalendarCell[] {
  const year = 2027;
  const firstDay = new Date(year, monthIndex, 1);
  // Convert JS Sunday=0..Saturday=6 into Monday=0..Sunday=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = getDaysInMonth(year, monthIndex);
  const totalCells = startOffset + daysInMonth > 35 ? 42 : 35;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < totalCells; i++) {
    const cellDate = new Date(year, monthIndex, 1 - startOffset + i);
    const col = i % 7;
    cells.push({
      dateStr: toIsoDate(cellDate),
      day: cellDate.getDate(),
      inMonth: cellDate.getFullYear() === year && cellDate.getMonth() === monthIndex,
      isWeekend: col === 5 || col === 6,
    });
  }
  return cells;
}

export interface Year2027Progress {
  phase: 'countdown' | 'active' | 'completed';
  daysRemainingToStart: number;
  hoursRemainingToStart: number;
  dayOfYear: number;
  totalDays: 365;
  percent: number;
}

export function getYear2027Progress(now: Date = new Date()): Year2027Progress {
  const start2027 = new Date(2027, 0, 1, 0, 0, 0).getTime();
  const end2027 = new Date(2028, 0, 1, 0, 0, 0).getTime();
  const current = now.getTime();
  const msPerDay = 86_400_000;

  if (current < start2027) {
    const diff = start2027 - current;
    const days = Math.floor(diff / msPerDay);
    const hours = Math.floor((diff % msPerDay) / 3_600_000);
    return {
      phase: 'countdown',
      daysRemainingToStart: days,
      hoursRemainingToStart: hours,
      dayOfYear: 0,
      totalDays: 365,
      percent: 0,
    };
  }

  if (current >= end2027) {
    return {
      phase: 'completed',
      daysRemainingToStart: 0,
      hoursRemainingToStart: 0,
      dayOfYear: 365,
      totalDays: 365,
      percent: 100,
    };
  }

  const elapsed = current - start2027;
  const dayOfYear = Math.min(365, Math.floor(elapsed / msPerDay) + 1);
  const percent = Math.min(100, Math.round(((elapsed / (end2027 - start2027)) * 100) * 10) / 10);

  return {
    phase: 'active',
    daysRemainingToStart: 0,
    hoursRemainingToStart: 0,
    dayOfYear,
    totalDays: 365,
    percent,
  };
}

export function getQuarterFromDate(dateStr: string): Quarter {
  const parts = dateStr.split('-');
  const month = Number(parts[1] ?? 1);
  if (month <= 3) return 'Q1';
  if (month <= 6) return 'Q2';
  if (month <= 9) return 'Q3';
  return 'Q4';
}

export function getRecentDates(days: number, anchor: Date = new Date()): string[] {
  const result: string[] = [];
  const base = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    result.push(toIsoDate(d));
  }
  return result;
}

export function computeStreak(
  logs: Record<string, boolean>,
  anchor: Date = new Date(),
): number {
  const base = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate());
  let streak = 0;

  // Allow streak to stay alive if today isn't checked yet but yesterday was
  const todayStr = toIsoDate(base);
  const startOffset = logs[todayStr] ? 0 : 1;

  for (let i = startOffset; i < 400; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    if (logs[toIsoDate(d)]) {
      streak++;
    } else {
      break;
    }
  }
  return streak;
}

export function formatDateVi(dateStr?: string): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return `${d}/${m}/${y}`;
}
