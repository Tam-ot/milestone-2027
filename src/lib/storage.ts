import {
  HANDWRITING_FONTS,
  type ColorPaletteId,
  type Goal,
  type HandwritingFontId,
  type PlannerState,
  type Quarter,
  type TodoItem,
  type UserAccount,
} from '../types';
import { getRecentDates } from './date2027';
import { DEFAULT_PALETTE, isColorPaletteId } from './themes';

export const STORAGE_KEY = 'planner-2027-state-v1';
export const ACTIVE_STORAGE_KEY = 'planner-2027-active-key-v1';
export const GUEST_STORAGE_KEY = 'planner-2027-state-v1:guest';
export const DEFAULT_VISION_BOARD_IMAGE = '/vision-board-2027.jpg';

const LEGACY_DEFAULT_AFFIRMATIONS = [
  'Mình chọn làm ít việc hơn nhưng làm sâu, chỉn chu và hoàn thành tới nơi tới chốn.',
  'Sức khỏe, giấc ngủ và năng lượng tích cực luôn là nền tảng cho mọi bứt phá trong năm 2027.',
  'Mỗi ngày tiến thêm 1% bằng kỷ luật nhẹ nhàng — tin vào quá trình, thành quả sẽ tự đến.',
  'Mình chủ động kiến tạo cơ hội, sống trọn vẹn hiện tại và biết ơn từng cột mốc đi qua.',
];

export const DEFAULT_AFFIRMATIONS = [
  'Ngừng trì hoãn. Ngừng viện cớ. Đã đến lúc biến những điều bạn nói thành những gì bạn thực sự làm.',
  'Năm 2027, tôi chọn hành động thay vì sợ hãi, phát triển thay vì đứng yên và bứt phá thay vì giới hạn bản thân.',
  'Kỷ luật bản thân ngay cả khi không ai nhìn thấy. Thành quả sẽ lên tiếng thay bạn.',
  'Tôi không chờ đợi thời điểm hoàn hảo. Tôi chủ động tạo ra thời điểm của mình.',
  'Bước ra khỏi vùng an toàn. Không có sự bứt phá nào đến từ việc mãi chọn con đường dễ dàng.',
  'Tôi làm chủ lựa chọn, kiểm soát hành động và chịu trách nhiệm cho tương lai của chính mình.',
];

function isLegacyDefaultAffirmations(items: string[]): boolean {
  return (
    items.length === LEGACY_DEFAULT_AFFIRMATIONS.length &&
    items.every((val, i) => val === LEGACY_DEFAULT_AFFIRMATIONS[i])
  );
}

export function isSafeImageSrc(value: unknown): value is string {
  if (typeof value !== 'string' || value.length === 0) return false;
  if (value.startsWith('data:image/') || value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'lh3.googleusercontent.com' ||
        parsed.hostname.endsWith('.googleusercontent.com'))
    );
  } catch {
    return false;
  }
}

/**
 * Splits multi-sentence affirmations onto clean lines after sentence punctuation
 * while keeping consecutive short punchy sentences paired on one line.
 */
export function splitAffirmationLines(text: string): string[] {
  const sentences = text
    .split(/(?<=[.!?])\s+(?=[^\s])/g)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 1) return [text];

  const lines: string[] = [];
  for (const sentence of sentences) {
    const prev = lines[lines.length - 1];
    if (prev && prev.length < 24 && prev.length + sentence.length + 1 <= 46) {
      lines[lines.length - 1] = `${prev} ${sentence}`;
    } else {
      lines.push(sentence);
    }
  }
  return lines;
}

export function uid(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createSeedState(anchor: Date = new Date()): PlannerState {
  const recent = getRecentDates(10, anchor);
  const logDays = (indices: number[]) =>
    Object.fromEntries(indices.filter((i) => recent[i]).map((i) => [recent[i], true]));

  return {
    version: 1,
    theme: 'light',
    palette: DEFAULT_PALETTE,
    account: {
      name: 'Chế độ khách',
      email: 'Đăng nhập Google để lưu theo tài khoản riêng',
      bio: '',
      signedIn: false,
      provider: 'local',
    },
    northStar: 'Tập trung sâu · Bứt phá bền vững 2027',
    motto: 'Ít việc hơn nhưng làm tới nơi tới chốn — mỗi quý một cột mốc rõ ràng.',
    keywords: ['Chủ động', 'Kỷ luật nhẹ', 'Sáng tạo'],
    quarterThemes: {
      Q1: 'Nền tảng & Khởi tốc',
      Q2: 'Tăng tốc & Ra sản phẩm',
      Q3: 'Tối ưu & Mở rộng',
      Q4: 'Thu hoạch & Tổng kết',
    },
    affirmationFont: 'playwrite',
    calendarGlass: 'clear',
    reminders: { enabled: true, time: '08:30' },
    affirmations: [...DEFAULT_AFFIRMATIONS],
    visionCards: [
      {
        id: 'vis-1',
        title: 'Ra mắt dự án cá nhân chủ lực',
        note: 'Hoàn thiện phiên bản công khai, thu thập 500 người dùng đầu tiên và tạo dòng giá trị thật.',
        quarter: 'Q2',
        category: 'career',
        metric: '500+ users',
      },
      {
        id: 'vis-2',
        title: 'Quỹ dự phòng & đầu tư kỷ luật',
        note: 'Tự động trích 25% thu nhập hàng tháng vào quỹ dự phòng 12 tháng và danh mục dài hạn.',
        quarter: 'Q4',
        category: 'finance',
        metric: '12 tháng dự phòng',
      },
      {
        id: 'vis-3',
        title: 'Chinh phục cự ly Half Marathon',
        note: 'Duy trì chạy bộ 3 buổi/tuần, ngủ trước 23h và hoàn thành 21km vào mùa thu 2027.',
        quarter: 'Q3',
        category: 'health',
        metric: '21.1 km',
      },
      {
        id: 'vis-4',
        title: 'Làm chủ hệ sinh thái AI & 3D Web',
        note: 'Xây dựng ít nhất 4 sản phẩm thực chiến kết hợp UI/UX, GSAP Motion và Blender.',
        quarter: 'Q1',
        category: 'learning',
        metric: '4 sản phẩm',
      },
    ],
    goals: [
      {
        id: 'goal-1',
        title: 'Thiết lập hệ thống làm việc & ra mắt MVP đầu tiên',
        quarter: 'Q1',
        category: 'career',
        targetDate: '2027-03-28',
        keyResults: [
          { id: 'kr-1', text: 'Chốt cấu trúc sản phẩm & design system tinh gọn', done: true },
          { id: 'kr-2', text: 'Hoàn thành bản web tương tác mượt trên mobile & desktop', done: true },
          { id: 'kr-3', text: 'Mời 20 người dùng thử và tổng hợp phản hồi', done: false },
        ],
      },
      {
        id: 'goal-2',
        title: 'Tích lũy quỹ tài chính an toàn & theo dõi chi tiêu',
        quarter: 'Q2',
        category: 'finance',
        targetDate: '2027-06-30',
        keyResults: [
          { id: 'kr-4', text: 'Tách riêng 3 tài khoản: Sinh hoạt / Dự phòng / Đầu tư', done: true },
          { id: 'kr-5', text: 'Đạt 50% mục tiêu quỹ dự phòng năm 2027', done: false },
          { id: 'kr-6', text: 'Review dòng tiền cuối mỗi tháng (12/12 lần)', done: false },
        ],
      },
      {
        id: 'goal-3',
        title: 'Nâng cấp thể lực — Hoàn thành giải chạy 21km',
        quarter: 'Q3',
        category: 'health',
        targetDate: '2027-09-19',
        keyResults: [
          { id: 'kr-7', text: 'Chạy đều đặn tối thiểu 60km/tháng trong Q1–Q2', done: false },
          { id: 'kr-8', text: 'Hoàn thành bài chạy thử 15km dưới 95 phút', done: false },
          { id: 'kr-9', text: 'Cán đích Half Marathon 21.1km không chấn thương', done: false },
        ],
      },
      {
        id: 'goal-4',
        title: 'Đọc 18 cuốn sách tinh tuyển & viết ghi chú áp dụng',
        quarter: 'Q4',
        category: 'learning',
        targetDate: '2027-12-20',
        keyResults: [
          { id: 'kr-10', text: 'Đọc đều 1.5 cuốn/tháng (25 trang mỗi ngày)', done: false },
          { id: 'kr-11', text: 'Xuất bản 12 bài tổng kết kiến thức thực hành', done: false },
        ],
      },
    ],
    tasks: [
      {
        id: 'task-1',
        title: 'Chốt bản kế hoạch chi tiết Quý 1/2027',
        description: 'Rà soát toàn bộ ưu tiên tuần 1–12 và gắn ngày cụ thể trên lịch 2027.',
        status: 'done',
        quarter: 'Q1',
        priority: 'high',
        category: 'personal',
        dueDate: '2027-01-05',
        checklist: [
          { id: 'c-1', text: 'Viết 3 từ khóa chủ đạo năm 2027', done: true },
          { id: 'c-2', text: 'Chốt 4 chủ đề cho 4 quý', done: true },
        ],
        createdAt: '2026-12-21',
      },
      {
        id: 'task-2',
        title: 'Thiết kế bộ icon & chuyển động micro-interaction',
        description: 'Tối ưu tốc độ khung hình 60fps trên điện thoại với GSAP transform.',
        status: 'doing',
        quarter: 'Q1',
        priority: 'high',
        category: 'career',
        dueDate: '2027-01-18',
        checklist: [
          { id: 'c-3', text: 'Kiểm tra vuốt ngang Kanban trên màn hình 375px', done: true },
          { id: 'c-4', text: 'Thêm chế độ giảm chuyển động reduced-motion', done: true },
          { id: 'c-5', text: 'Tinh chỉnh tốc độ stagger dưới 400ms', done: false },
        ],
        createdAt: '2026-12-21',
      },
      {
        id: 'task-3',
        title: 'Lập bảng phân bổ ngân sách năm 2027',
        description: 'Chia tỷ lệ 50/25/25 và cài chuyển khoản tự động ngày mùng 2 hàng tháng.',
        status: 'planned',
        quarter: 'Q1',
        priority: 'medium',
        category: 'finance',
        dueDate: '2027-01-25',
        checklist: [
          { id: 'c-6', text: 'Tổng kết chi phí cố định năm cũ', done: true },
          { id: 'c-7', text: 'Cài lịch trích quỹ dự phòng tự động', done: false },
        ],
        createdAt: '2026-12-21',
      },
      {
        id: 'task-4',
        title: 'Đăng ký giải chạy mùa thu & giáo án 16 tuần',
        description: 'Chọn giải chạy tháng 9/2027 và khóa lịch chạy dài sáng Chủ nhật.',
        status: 'planned',
        quarter: 'Q2',
        priority: 'medium',
        category: 'health',
        dueDate: '2027-04-12',
        checklist: [{ id: 'c-8', text: 'Kiểm tra giày chạy & đồng hồ đo nhịp tim', done: false }],
        createdAt: '2026-12-21',
      },
      {
        id: 'task-5',
        title: 'Ý tưởng chuyến đi nghỉ dưỡng nạp năng lượng giữa năm',
        description: '4 ngày offline hoàn toàn ở vùng núi hoặc biển để review giữa năm 2027.',
        status: 'backlog',
        quarter: 'Q3',
        priority: 'low',
        category: 'personal',
        dueDate: '2027-07-10',
        checklist: [],
        createdAt: '2026-12-21',
      },
    ],
    events: [
      {
        id: 'evt-1',
        title: 'Khởi động năm mới 2027 — Kickoff cá nhân',
        date: '2027-01-01',
        category: 'personal',
        note: 'Dành 90 phút sáng đầu năm xem lại North Star và lịch tháng 1.',
      },
      {
        id: 'evt-2',
        title: 'Mùng 1 Tết Nguyên Đán Đinh Mùi 2027',
        date: '2027-02-06',
        category: 'personal',
        note: 'Thời gian trọn vẹn bên gia đình và tái tạo năng lượng.',
      },
      {
        id: 'evt-3',
        title: 'Review Quý 1 & Chốt kế hoạch Quý 2',
        date: '2027-03-31',
        category: 'career',
        note: 'Đo tiến độ Key Results Q1 và điều chỉnh nhịp độ Q2.',
      },
      {
        id: 'evt-4',
        title: 'Mid-Year Reset — Đánh giá nửa chặng đường 2027',
        date: '2027-06-30',
        category: 'personal',
        note: 'Giữ lại việc hiệu quả, mạnh dạn cắt bỏ việc phân tâm.',
      },
      {
        id: 'evt-5',
        title: 'Cột mốc chạy Half Marathon 21.1km',
        date: '2027-09-19',
        category: 'health',
        note: 'Hoàn thành thử thách sức bền lớn nhất trong năm.',
      },
      {
        id: 'evt-6',
        title: 'Tổng kết năm 2027 & Chuẩn bị 2028',
        date: '2027-12-26',
        category: 'personal',
        note: 'Lưu lại thành tựu, bài học và xuất bản sao lưu JSON.',
      },
    ],
    habits: [
      {
        id: 'hab-1',
        title: '90 phút Deep Work đầu ngày',
        category: 'career',
        targetPerWeek: 5,
        logs: logDays([2, 3, 4, 6, 7, 8, 9]),
      },
      {
        id: 'hab-2',
        title: 'Vận động / Chạy bộ tối thiểu 30 phút',
        category: 'health',
        targetPerWeek: 4,
        logs: logDays([1, 3, 5, 7, 9]),
      },
      {
        id: 'hab-3',
        title: 'Đọc sách 25 trang trước khi ngủ',
        category: 'learning',
        targetPerWeek: 6,
        logs: logDays([0, 2, 4, 5, 6, 8, 9]),
      },
      {
        id: 'hab-4',
        title: 'Ghi chép tài chính & 3 dòng biết ơn',
        category: 'personal',
        targetPerWeek: 7,
        logs: logDays([4, 5, 6, 7, 8, 9]),
      },
    ],
    todos: [
      { id: 'todo-1', text: 'Soát lại mục tiêu trọng tâm tuần này', done: false, createdAt: '2026-12-25' },
      { id: 'todo-2', text: 'Uống đủ 2L nước & đi bộ 15 phút', done: false, createdAt: '2026-12-25' },
      { id: 'todo-3', text: 'Chốt danh sách 3 việc quan trọng cho ngày mai', done: true, createdAt: '2026-12-25' },
    ],
  };
}

export function getGoalProgress(goal: Goal): number {
  if (goal.keyResults.length === 0) return 0;
  const doneCount = goal.keyResults.filter((kr) => kr.done).length;
  return Math.round((doneCount / goal.keyResults.length) * 100);
}

export function getQuarterStats(state: PlannerState, quarter: Quarter) {
  const qGoals = state.goals.filter((g) => g.quarter === quarter);
  const qTasks = state.tasks.filter((t) => t.quarter === quarter);
  const doneTasks = qTasks.filter((t) => t.status === 'done').length;

  const avgGoalProgress =
    qGoals.length > 0
      ? Math.round(qGoals.reduce((sum, g) => sum + getGoalProgress(g), 0) / qGoals.length)
      : qTasks.length > 0
        ? Math.round((doneTasks / qTasks.length) * 100)
        : 0;

  return {
    goalCount: qGoals.length,
    taskCount: qTasks.length,
    doneTaskCount: doneTasks,
    progress: avgGoalProgress,
  };
}

export function getGoogleStorageKey(googleSub: string): string {
  return `${STORAGE_KEY}:google:${googleSub}`;
}

export function getAccountStorageKey(account: UserAccount): string {
  if (!account.signedIn) return GUEST_STORAGE_KEY;
  if (account.provider === 'google' && account.googleSub) {
    return getGoogleStorageKey(account.googleSub);
  }
  return STORAGE_KEY;
}

export function deleteLocalAccountBucket(account: UserAccount): void {
  try {
    const key = getAccountStorageKey(account);
    window.localStorage.removeItem(key);
    if (window.localStorage.getItem(ACTIVE_STORAGE_KEY) === key) {
      window.localStorage.removeItem(ACTIVE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

/**
 * Clean blank workspace for a brand-new user account so they can configure
 * their own North Star, goals, Kanban tasks, calendar events, and habits.
 */
export function createFreshAccountState(
  account: UserAccount,
  theme: 'light' | 'dark' = 'light',
  palette: ColorPaletteId = DEFAULT_PALETTE,
): PlannerState {
  return {
    version: 1,
    theme,
    palette,
    account,
    northStar:
      account.signedIn && account.name.trim() && account.name.trim() !== 'Chế độ khách'
        ? `Hành trình bứt phá 2027 của ${account.name.trim()}`
        : 'Hành trình bứt phá 2027',
    motto: 'Mỗi ngày tiến thêm 1% với sự rõ ràng và kỷ luật nhẹ nhàng.',
    keywords: ['Rõ ràng', 'Chủ động', 'Bền bỉ'],
    quarterThemes: {
      Q1: 'Khởi động & Nền tảng',
      Q2: 'Tăng tốc & Thực thi',
      Q3: 'Tối ưu & Mở rộng',
      Q4: 'Về đích & Tổng kết',
    },
    affirmationFont: 'playwrite',
    calendarGlass: 'clear',
    reminders: { enabled: true, time: '08:30' },
    affirmations: [...DEFAULT_AFFIRMATIONS],
    visionCards: [],
    goals: [],
    tasks: [],
    events: [],
    habits: [],
    todos: [],
  };
}

export function loadStateByKey(key: string): PlannerState | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return parseImportedState(raw);
  } catch {
    return null;
  }
}

export function loadGoogleAccountState(
  googleSub: string,
  email?: string,
): PlannerState | null {
  const direct = loadStateByKey(getGoogleStorageKey(googleSub));
  if (direct) return direct;

  // Auto-recover legacy pre-multi-account data saved in STORAGE_KEY for this same Google user
  const legacy = loadStateByKey(STORAGE_KEY);
  if (legacy && legacy.account.provider === 'google') {
    const sameSub = legacy.account.googleSub && legacy.account.googleSub === googleSub;
    const sameEmail =
      email && legacy.account.email.trim().toLowerCase() === email.trim().toLowerCase();
    if (sameSub || sameEmail) {
      return legacy;
    }
  }
  return null;
}

export function loadLegacyLocalState(): PlannerState | null {
  const legacy = loadStateByKey(STORAGE_KEY);
  if (!legacy) return null;
  const hasContent =
    legacy.goals.length > 0 ||
    legacy.tasks.length > 0 ||
    legacy.habits.length > 0 ||
    Boolean(legacy.visionBoardImage);
  return hasContent ? legacy : null;
}

export function loadGuestState(
  theme: 'light' | 'dark' = 'light',
  palette: ColorPaletteId = DEFAULT_PALETTE,
): PlannerState {
  const existing = loadStateByKey(GUEST_STORAGE_KEY);
  if (existing) {
    return {
      ...existing,
      theme,
      palette,
      account: { ...existing.account, signedIn: false },
    };
  }
  return createFreshAccountState(
    {
      name: 'Chế độ khách',
      email: 'Đăng nhập Google để lưu theo tài khoản riêng',
      bio: '',
      signedIn: false,
      provider: 'local',
    },
    theme,
    palette,
  );
}

export function loadPlannerState(): PlannerState {
  try {
    const activeKey = window.localStorage.getItem(ACTIVE_STORAGE_KEY) || STORAGE_KEY;
    const activeState = loadStateByKey(activeKey);
    if (activeState) return activeState;
    if (activeKey !== STORAGE_KEY) {
      const legacy = loadStateByKey(STORAGE_KEY);
      if (legacy) return legacy;
    }
    return createSeedState();
  } catch {
    return createSeedState();
  }
}

export function savePlannerState(state: PlannerState): boolean {
  const key = getAccountStorageKey(state.account);
  const serialized = JSON.stringify(state);
  try {
    window.localStorage.setItem(key, serialized);
    window.localStorage.setItem(ACTIVE_STORAGE_KEY, key);
    return true;
  } catch {
    // QuotaExceededError fallback: never drop goals/tasks/habits silently due to a large custom image
    try {
      if (key !== GUEST_STORAGE_KEY) {
        window.localStorage.removeItem(GUEST_STORAGE_KEY);
      }
      window.localStorage.setItem(key, serialized);
      window.localStorage.setItem(ACTIVE_STORAGE_KEY, key);
      return true;
    } catch {
      try {
        const compact: PlannerState = { ...state, visionBoardImage: undefined };
        window.localStorage.setItem(key, JSON.stringify(compact));
        window.localStorage.setItem(ACTIVE_STORAGE_KEY, key);
        return false;
      } catch {
        return false;
      }
    }
  }
}

export function parseImportedState(rawJson: string): PlannerState | null {
  try {
    const data = JSON.parse(rawJson) as Partial<PlannerState>;
    if (
      !data ||
      typeof data !== 'object' ||
      typeof data.northStar !== 'string' ||
      !Array.isArray(data.goals) ||
      !Array.isArray(data.tasks) ||
      !Array.isArray(data.habits) ||
      !Array.isArray(data.visionCards)
    ) {
      return null;
    }

    const fallback = createSeedState();
    const rawAccount =
      data.account && typeof data.account === 'object' ? data.account : undefined;
    return {
      version: typeof data.version === 'number' ? data.version : 1,
      theme: data.theme === 'dark' ? 'dark' : 'light',
      palette: isColorPaletteId(data.palette) ? data.palette : DEFAULT_PALETTE,
      account: {
        name:
          typeof rawAccount?.name === 'string' && rawAccount.name.trim()
            ? rawAccount.name.trim().slice(0, 60)
            : fallback.account.name,
        email:
          typeof rawAccount?.email === 'string' && rawAccount.email.trim()
            ? rawAccount.email.trim().slice(0, 100)
            : fallback.account.email,
        bio:
          typeof rawAccount?.bio === 'string'
            ? rawAccount.bio.trim().slice(0, 140)
            : fallback.account.bio,
        avatar: isSafeImageSrc(rawAccount?.avatar) ? rawAccount.avatar : undefined,
        signedIn:
          typeof rawAccount?.signedIn === 'boolean' ? rawAccount.signedIn : false,
        provider: rawAccount?.provider === 'google' ? 'google' : 'local',
        googleSub:
          typeof rawAccount?.googleSub === 'string'
            ? rawAccount.googleSub.slice(0, 80)
            : undefined,
        lastSignedInAt:
          typeof rawAccount?.lastSignedInAt === 'string'
            ? rawAccount.lastSignedInAt.slice(0, 40)
            : undefined,
      },
      northStar:
        data.northStar.trim() === 'Hành trình bứt phá 2027 của Chế độ khách'
          ? 'Hành trình bứt phá 2027'
          : data.northStar,
      motto: typeof data.motto === 'string' ? data.motto : fallback.motto,
      keywords: Array.isArray(data.keywords) ? data.keywords.slice(0, 6) : fallback.keywords,
      quarterThemes:
        data.quarterThemes && typeof data.quarterThemes === 'object'
          ? { ...fallback.quarterThemes, ...data.quarterThemes }
          : fallback.quarterThemes,
      visionBoardImage: isSafeImageSrc(data.visionBoardImage)
        ? data.visionBoardImage
        : undefined,
      affirmationFont:
        typeof data.affirmationFont === 'string' && data.affirmationFont in HANDWRITING_FONTS
          ? (data.affirmationFont as HandwritingFontId)
          : 'playwrite',
      calendarGlass:
        data.calendarGlass === 'clear' ||
        data.calendarGlass === 'frosted' ||
        data.calendarGlass === 'blur'
          ? data.calendarGlass
          : 'clear',
      reminders:
        data.reminders && typeof data.reminders === 'object'
          ? {
              enabled:
                typeof data.reminders.enabled === 'boolean' ? data.reminders.enabled : true,
              time:
                typeof data.reminders.time === 'string' &&
                /^([01]\d|2[0-3]):[0-5]\d$/.test(data.reminders.time)
                  ? data.reminders.time
                  : '08:30',
              lastNotifiedDate:
                typeof data.reminders.lastNotifiedDate === 'string' &&
                /^\d{4}-\d{2}-\d{2}$/.test(data.reminders.lastNotifiedDate)
                  ? data.reminders.lastNotifiedDate
                  : undefined,
            }
          : { enabled: true, time: '08:30' },
      affirmations:
        Array.isArray(data.affirmations) &&
        data.affirmations.every((item) => typeof item === 'string') &&
        !isLegacyDefaultAffirmations(data.affirmations)
          ? data.affirmations
          : fallback.affirmations,
      visionCards: data.visionCards,
      goals: data.goals,
      tasks: data.tasks,
      events: Array.isArray(data.events) ? data.events : fallback.events,
      habits: data.habits,
      todos: Array.isArray(data.todos)
        ? data.todos.filter(
            (item): item is TodoItem =>
              Boolean(item) &&
              typeof item === 'object' &&
              typeof item.id === 'string' &&
              typeof item.text === 'string' &&
              typeof item.done === 'boolean',
          )
        : [],
    };
  } catch {
    return null;
  }
}
