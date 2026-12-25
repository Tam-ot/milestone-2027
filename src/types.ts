export type Quarter = 'Q1' | 'Q2' | 'Q3' | 'Q4';

export type Category = 'career' | 'finance' | 'health' | 'learning' | 'personal';

export type Priority = 'high' | 'medium' | 'low';

export type KanbanStatus = 'backlog' | 'planned' | 'doing' | 'done';

export type NavTab = 'vision' | 'goals' | 'kanban' | 'calendar' | 'habits' | 'focus' | 'analytics';

export type HandwritingFontId = 'playwrite' | 'dancing' | 'charm' | 'patrick' | 'mali';

export type CalendarGlassMode = 'clear' | 'frosted' | 'blur';

export type ColorPaletteId =
  | 'amber-horizon'
  | 'azure-dream'
  | 'velvet-nebula'
  | 'emerald-meadow'
  | 'frost-iris';

export const HANDWRITING_FONTS: Record<
  HandwritingFontId,
  {
    label: string;
    family: string;
    baseClass: string;
    accentClass: string;
  }
> = {
  playwrite: {
    label: 'Thảo Việt',
    family: "'Playwrite VN', cursive",
    baseClass: 'text-[14px] sm:text-[16px] leading-[1.95]',
    accentClass: 'text-[16px] sm:text-[18px] leading-[1.95]',
  },
  dancing: {
    label: 'Bay bổng',
    family: "'Dancing Script', cursive",
    baseClass: 'text-[19px] sm:text-[22px] leading-[1.6]',
    accentClass: 'text-[22px] sm:text-[26px] leading-[1.55]',
  },
  charm: {
    label: 'Bút máy',
    family: "'Charm', cursive",
    baseClass: 'text-[17px] sm:text-[20px] leading-[1.7]',
    accentClass: 'text-[20px] sm:text-[23px] leading-[1.65]',
  },
  patrick: {
    label: 'Sổ tay',
    family: "'Patrick Hand', cursive",
    baseClass: 'text-[17px] sm:text-[19px] leading-[1.65]',
    accentClass: 'text-[19px] sm:text-[22px] leading-[1.6]',
  },
  mali: {
    label: 'Tự nhiên',
    family: "'Mali', cursive",
    baseClass: 'text-[15px] sm:text-[17px] leading-[1.75]',
    accentClass: 'text-[17px] sm:text-[19px] leading-[1.7]',
  },
};

export interface VisionCard {
  id: string;
  title: string;
  note: string;
  quarter: Quarter;
  category: Category;
  metric: string;
}

export interface KeyResult {
  id: string;
  text: string;
  done: boolean;
}

export interface Goal {
  id: string;
  title: string;
  quarter: Quarter;
  category: Category;
  targetDate: string; // YYYY-MM-DD in 2027
  keyResults: KeyResult[];
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface KanbanTask {
  id: string;
  title: string;
  description: string;
  status: KanbanStatus;
  quarter: Quarter;
  priority: Priority;
  category: Category;
  dueDate?: string; // YYYY-MM-DD
  checklist: ChecklistItem[];
  createdAt: string;
}

/** Minutes before a calendar event to fire a notification: 0 (on time), 5m, 15m, 30m, 1d, 2d, 5d */
export type EventReminderLeadMinutes = 0 | 5 | 15 | 30 | 1440 | 2880 | 7200;

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  /** Optional event local time in 24h HH:MM format, defaults to 09:00 */
  time?: string;
  /** Selected reminder lead times in minutes before event start */
  reminderMinutes?: EventReminderLeadMinutes[];
  /** True when the user checked off or swiped right to complete the scheduled event */
  done?: boolean;
  category: Category;
  note: string;
}

export interface Habit {
  id: string;
  title: string;
  category: Category;
  targetPerWeek: number;
  logs: Record<string, boolean>; // YYYY-MM-DD -> completed
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  createdAt: string;
}

export interface UserAccount {
  name: string;
  email: string;
  bio: string;
  avatar?: string;
  signedIn: boolean;
  provider?: 'local' | 'google';
  googleSub?: string;
  lastSignedInAt?: string;
}

export interface ReminderSettings {
  enabled: boolean;
  /** Daily reminder time in 24h HH:MM format, e.g. "08:30" */
  time: string;
  /** ISO date YYYY-MM-DD when today's reminder was last delivered */
  lastNotifiedDate?: string;
}

export interface PlannerState {
  version: number;
  theme: 'light' | 'dark';
  palette: ColorPaletteId;
  account: UserAccount;
  northStar: string;
  motto: string;
  keywords: string[];
  quarterThemes: Record<Quarter, string>;
  visionBoardImage?: string;
  affirmationFont: HandwritingFontId;
  calendarGlass: CalendarGlassMode;
  reminders: ReminderSettings;
  affirmations: string[];
  visionCards: VisionCard[];
  goals: Goal[];
  tasks: KanbanTask[];
  events: CalendarEvent[];
  habits: Habit[];
  todos?: TodoItem[];
}

export const CATEGORY_META: Record<
  Category,
  { label: string; dot: string; badge: string; softBg: string }
> = {
  career: {
    label: 'Sự nghiệp',
    dot: 'bg-teal-600 dark:bg-teal-400',
    badge: 'bg-teal-500/12 text-teal-800 dark:text-teal-300 border-teal-500/25',
    softBg: 'from-teal-500/15 to-emerald-500/5',
  },
  finance: {
    label: 'Tài chính',
    dot: 'bg-amber-500 dark:bg-amber-400',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/25',
    softBg: 'from-amber-500/15 to-orange-500/5',
  },
  health: {
    label: 'Sức khỏe',
    dot: 'bg-emerald-600 dark:bg-emerald-400',
    badge: 'bg-emerald-500/12 text-emerald-800 dark:text-emerald-300 border-emerald-500/25',
    softBg: 'from-emerald-500/15 to-teal-500/5',
  },
  learning: {
    label: 'Học tập',
    dot: 'bg-indigo-600 dark:bg-indigo-400',
    badge: 'bg-indigo-500/12 text-indigo-800 dark:text-indigo-300 border-indigo-500/25',
    softBg: 'from-indigo-500/15 to-sky-500/5',
  },
  personal: {
    label: 'Cá nhân',
    dot: 'bg-rose-500 dark:bg-rose-400',
    badge: 'bg-rose-500/12 text-rose-800 dark:text-rose-300 border-rose-500/25',
    softBg: 'from-rose-500/15 to-amber-500/5',
  },
};

export const QUARTER_META: Record<
  Quarter,
  { label: string; range: string; months: [number, number, number]; accent: string }
> = {
  Q1: {
    label: 'Quý 1',
    range: 'T1 – T3',
    months: [0, 1, 2],
    accent: 'text-teal-700 dark:text-teal-300 bg-teal-500/12 border-teal-500/25',
  },
  Q2: {
    label: 'Quý 2',
    range: 'T4 – T6',
    months: [3, 4, 5],
    accent: 'text-indigo-700 dark:text-indigo-300 bg-indigo-500/12 border-indigo-500/25',
  },
  Q3: {
    label: 'Quý 3',
    range: 'T7 – T9',
    months: [6, 7, 8],
    accent: 'text-amber-800 dark:text-amber-300 bg-amber-500/15 border-amber-500/25',
  },
  Q4: {
    label: 'Quý 4',
    range: 'T10 – T12',
    months: [9, 10, 11],
    accent: 'text-rose-700 dark:text-rose-300 bg-rose-500/12 border-rose-500/25',
  },
};

export const PRIORITY_META: Record<Priority, { label: string; badge: string }> = {
  high: {
    label: 'Ưu tiên cao',
    badge: 'bg-rose-500/15 text-rose-700 dark:text-rose-300',
  },
  medium: {
    label: 'Trung bình',
    badge: 'bg-amber-500/15 text-amber-800 dark:text-amber-300',
  },
  low: {
    label: 'Thấp',
    badge: 'bg-stone-500/15 text-stone-700 dark:text-stone-300',
  },
};

export const KANBAN_COLUMNS: {
  status: KanbanStatus;
  title: string;
  subtitle: string;
  dot: string;
}[] = [
  { status: 'backlog', title: 'Ý tưởng', subtitle: 'Ghi nhận cho 2027', dot: 'bg-stone-400' },
  { status: 'planned', title: 'Kế hoạch', subtitle: 'Sẵn sàng triển khai', dot: 'bg-indigo-500' },
  { status: 'doing', title: 'Đang làm', subtitle: 'Tập trung hiện tại', dot: 'bg-amber-500' },
  { status: 'done', title: 'Hoàn thành', subtitle: 'Đã cán đích', dot: 'bg-emerald-500' },
];
