import type { ColorPaletteId } from '../types';

export interface ColorPaletteMeta {
  id: ColorPaletteId;
  name: string;
  vibe: string;
  stops: [string, string, string];
  previewGradient: string;
}

export const DEFAULT_PALETTE: ColorPaletteId = 'velvet-nebula';

export const COLOR_PALETTES: Record<ColorPaletteId, ColorPaletteMeta> = {
  'amber-horizon': {
    id: 'amber-horizon',
    name: 'Amber Horizon',
    vibe: 'Hoàng hôn ấm áp',
    stops: ['#F9F2D6', '#F4E097', '#FD7C36'],
    previewGradient:
      'radial-gradient(at 15% 18%, #F9F2D6 0%, transparent 56%), radial-gradient(at 85% 22%, #F4E097 0%, transparent 54%), radial-gradient(at 78% 86%, #FD7C36 0%, transparent 58%), linear-gradient(135deg, #F9F2D6 0%, #F4E097 50%, #FD7C36 100%)',
  },
  'azure-dream': {
    id: 'azure-dream',
    name: 'Azure Dream',
    vibe: 'Bầu trời & oải hương',
    stops: ['#56D8F5', '#E7ADF6', '#3781F6'],
    previewGradient:
      'radial-gradient(at 14% 20%, #56D8F5 0%, transparent 55%), radial-gradient(at 84% 24%, #E7ADF6 0%, transparent 55%), radial-gradient(at 68% 88%, #3781F6 0%, transparent 58%), linear-gradient(135deg, #56D8F5 0%, #E7ADF6 50%, #3781F6 100%)',
  },
  'velvet-nebula': {
    id: 'velvet-nebula',
    name: 'Velvet Nebula',
    vibe: 'Hồng đào & tinh vân',
    stops: ['#FDD7CA', '#E9A8C5', '#D5B7EF'],
    previewGradient:
      'radial-gradient(at 16% 18%, #FDD7CA 0%, transparent 56%), radial-gradient(at 54% 52%, #E9A8C5 0%, transparent 54%), radial-gradient(at 86% 84%, #D5B7EF 0%, transparent 58%), linear-gradient(135deg, #FDD7CA 0%, #E9A8C5 50%, #D5B7EF 100%)',
  },
  'emerald-meadow': {
    id: 'emerald-meadow',
    name: 'Emerald Meadow',
    vibe: 'Thảo nguyên tươi mới',
    stops: ['#EEF6B2', '#E5F97E', '#53D25B'],
    previewGradient:
      'radial-gradient(at 18% 16%, #EEF6B2 0%, transparent 56%), radial-gradient(at 78% 26%, #E5F97E 0%, transparent 54%), radial-gradient(at 76% 86%, #53D25B 0%, transparent 58%), linear-gradient(135deg, #EEF6B2 0%, #E5F97E 50%, #53D25B 100%)',
  },
  'frost-iris': {
    id: 'frost-iris',
    name: 'Frost Iris',
    vibe: 'Bạc hà & diên vĩ',
    stops: ['#D3F5CF', '#635EE2', '#A8DBFA'],
    previewGradient:
      'radial-gradient(at 15% 18%, #D3F5CF 0%, transparent 55%), radial-gradient(at 82% 28%, #635EE2 0%, transparent 55%), radial-gradient(at 26% 86%, #A8DBFA 0%, transparent 58%), linear-gradient(135deg, #D3F5CF 0%, #A8DBFA 48%, #635EE2 100%)',
  },
};

export const COLOR_PALETTE_LIST: ColorPaletteMeta[] = [
  COLOR_PALETTES['amber-horizon'],
  COLOR_PALETTES['azure-dream'],
  COLOR_PALETTES['velvet-nebula'],
  COLOR_PALETTES['emerald-meadow'],
  COLOR_PALETTES['frost-iris'],
];

export function isColorPaletteId(v: unknown): v is ColorPaletteId {
  return typeof v === 'string' && Object.prototype.hasOwnProperty.call(COLOR_PALETTES, v);
}
