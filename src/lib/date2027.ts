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

export interface VietnamHoliday2027 {
  date: string;
  name: string;
  shortName: string;
  kind: 'public' | 'special';
  lunarLabel?: string;
}

/**
 * Official Vietnam public holidays & notable cultural/special observances in 2027 (Year of Đinh Mùi).
 */
export const VIETNAM_HOLIDAYS_2027: readonly VietnamHoliday2027[] = [
  { date: '2027-01-01', name: 'Tết Dương lịch', shortName: 'Tết DL', kind: 'public' },
  {
    date: '2027-01-30',
    name: 'Lễ cúng Ông Công Ông Táo',
    shortName: 'Ông Táo',
    kind: 'special',
    lunarLabel: '23/12 ÂL',
  },
  { date: '2027-02-03', name: 'Ngày thành lập Đảng CSVN', shortName: '3/2', kind: 'special' },
  {
    date: '2027-02-05',
    name: 'Giao thừa Tết Đinh Mùi',
    shortName: 'Giao thừa',
    kind: 'public',
    lunarLabel: '29 Tết ÂL',
  },
  {
    date: '2027-02-06',
    name: 'Mùng 1 Tết Nguyên Đán Đinh Mùi',
    shortName: 'Mùng 1',
    kind: 'public',
    lunarLabel: '1/1 ÂL',
  },
  {
    date: '2027-02-07',
    name: 'Mùng 2 Tết Nguyên Đán',
    shortName: 'Mùng 2',
    kind: 'public',
    lunarLabel: '2/1 ÂL',
  },
  {
    date: '2027-02-08',
    name: 'Mùng 3 Tết Nguyên Đán',
    shortName: 'Mùng 3',
    kind: 'public',
    lunarLabel: '3/1 ÂL',
  },
  { date: '2027-02-14', name: 'Lễ Tình nhân (Valentine)', shortName: 'Valentine', kind: 'special' },
  {
    date: '2027-02-20',
    name: 'Rằm tháng Giêng (Tết Nguyên Tiêu)',
    shortName: 'Rằm T1',
    kind: 'special',
    lunarLabel: '15/1 ÂL',
  },
  { date: '2027-02-27', name: 'Ngày Thầy thuốc Việt Nam', shortName: '27/2', kind: 'special' },
  { date: '2027-03-08', name: 'Ngày Quốc tế Phụ nữ', shortName: '8/3', kind: 'special' },
  { date: '2027-03-26', name: 'Ngày thành lập Đoàn TNCS HCM', shortName: '26/3', kind: 'special' },
  {
    date: '2027-04-16',
    name: 'Giỗ Tổ Hùng Vương',
    shortName: 'Giỗ Tổ',
    kind: 'public',
    lunarLabel: '10/3 ÂL',
  },
  {
    date: '2027-04-30',
    name: 'Ngày Giải phóng miền Nam, thống nhất đất nước',
    shortName: '30/4',
    kind: 'public',
  },
  { date: '2027-05-01', name: 'Ngày Quốc tế Lao động', shortName: '1/5', kind: 'public' },
  { date: '2027-05-19', name: 'Ngày sinh Chủ tịch Hồ Chí Minh', shortName: '19/5', kind: 'special' },
  {
    date: '2027-05-20',
    name: 'Lễ Phật Đản',
    shortName: 'Phật Đản',
    kind: 'special',
    lunarLabel: '15/4 ÂL',
  },
  { date: '2027-06-01', name: 'Ngày Quốc tế Thiếu nhi', shortName: '1/6', kind: 'special' },
  {
    date: '2027-06-09',
    name: 'Tết Đoan Ngọ',
    shortName: 'Đoan Ngọ',
    kind: 'special',
    lunarLabel: '5/5 ÂL',
  },
  { date: '2027-06-28', name: 'Ngày Gia đình Việt Nam', shortName: '28/6', kind: 'special' },
  { date: '2027-07-27', name: 'Ngày Thương binh - Liệt sĩ', shortName: '27/7', kind: 'special' },
  {
    date: '2027-08-16',
    name: 'Lễ Vu Lan (Rằm tháng Bảy)',
    shortName: 'Vu Lan',
    kind: 'special',
    lunarLabel: '15/7 ÂL',
  },
  { date: '2027-08-19', name: 'Cách mạng Tháng Tám thành công', shortName: '19/8', kind: 'special' },
  { date: '2027-09-02', name: 'Ngày Quốc khánh Việt Nam', shortName: 'Quốc khánh', kind: 'public' },
  {
    date: '2027-09-15',
    name: 'Tết Trung Thu',
    shortName: 'Trung Thu',
    kind: 'special',
    lunarLabel: '15/8 ÂL',
  },
  { date: '2027-10-20', name: 'Ngày Phụ nữ Việt Nam', shortName: '20/10', kind: 'special' },
  { date: '2027-11-20', name: 'Ngày Nhà giáo Việt Nam', shortName: '20/11', kind: 'special' },
  { date: '2027-11-24', name: 'Ngày Văn hóa Việt Nam', shortName: 'Văn hóa VN', kind: 'public' },
  { date: '2027-12-22', name: 'Ngày thành lập QĐND Việt Nam', shortName: '22/12', kind: 'special' },
  { date: '2027-12-25', name: 'Lễ Giáng sinh (Noel)', shortName: 'Giáng sinh', kind: 'special' },
];

export const VIETNAM_HOLIDAYS_BY_DATE: ReadonlyMap<string, VietnamHoliday2027[]> = (() => {
  const map = new Map<string, VietnamHoliday2027[]>();
  for (const h of VIETNAM_HOLIDAYS_2027) {
    const list = map.get(h.date);
    if (list) list.push(h);
    else map.set(h.date, [h]);
  }
  return map;
})();

export function getVietnamHolidaysByDate(dateStr: string): VietnamHoliday2027[] {
  return VIETNAM_HOLIDAYS_BY_DATE.get(dateStr) ?? [];
}
