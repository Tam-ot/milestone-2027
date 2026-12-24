import { BookOpen, Briefcase, HeartPulse, UserRound, Wallet } from 'lucide-react';
import { CATEGORY_META, type Category } from '../types';

export const CATEGORY_ICONS: Record<Category, typeof Briefcase> = {
  career: Briefcase,
  finance: Wallet,
  health: HeartPulse,
  learning: BookOpen,
  personal: UserRound,
};

const CATEGORY_ORB_STYLES: Record<Category, string> = {
  career:
    'bg-gradient-to-br from-teal-500 to-emerald-600 text-white dark:from-[#E05A6D] dark:to-[#B94A67] dark:text-[#FFF5F6]',
  finance:
    'bg-gradient-to-br from-amber-400 to-orange-500 text-white dark:from-amber-400 dark:to-orange-500 dark:text-slate-950',
  health:
    'bg-gradient-to-br from-emerald-500 to-teal-600 text-white dark:from-emerald-400 dark:to-teal-500 dark:text-slate-950',
  learning:
    'bg-gradient-to-br from-indigo-500 to-sky-500 text-white dark:from-indigo-400 dark:to-sky-400 dark:text-slate-950',
  personal:
    'bg-gradient-to-br from-rose-500 to-pink-500 text-white dark:from-rose-400 dark:to-pink-500 dark:text-white',
};

export function CategoryIcon({
  category,
  className = 'h-3.5 w-3.5',
}: {
  category: Category;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return <Icon className={className} />;
}

export function CategoryIconOrb({
  category,
  size = 'sm',
}: {
  category: Category;
  size?: 'sm' | 'md';
}) {
  const Icon = CATEGORY_ICONS[category];
  const dims = size === 'md' ? 'h-8 w-8 rounded-xl' : 'h-7 w-7 rounded-lg';
  const iconDims = size === 'md' ? 'h-4 w-4' : 'h-3.5 w-3.5';

  return (
    <span
      title={CATEGORY_META[category].label}
      className={`liquid-glass-orb inline-flex shrink-0 items-center justify-center ${dims} ${CATEGORY_ORB_STYLES[category]}`}
    >
      <Icon className={iconDims} />
    </span>
  );
}
