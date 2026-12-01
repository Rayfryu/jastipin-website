import { ThemeType } from '../types/jastip';

export interface ThemeConfig {
  id: ThemeType;
  name: string;
  tagline: string;
  badge: string;
  bgMain: string;
  bgCard: string;
  border: string;
  primaryBtn: string;
  primaryHover: string;
  accentBadge: string;
  activeNav: string;
  headerGrad: string;
}

export const THEMES: Record<ThemeType, ThemeConfig> = {
  'minimal-clean': {
    id: 'minimal-clean',
    name: 'Minimal Modern',
    tagline: 'Clean Indigo & Serene Slate (Standar Minimalis)',
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    bgMain: 'bg-slate-50',
    bgCard: 'bg-white',
    border: 'border-slate-200',
    primaryBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm',
    primaryHover: 'hover:bg-indigo-50 text-indigo-600',
    accentBadge: 'bg-indigo-100 text-indigo-800',
    activeNav: 'bg-indigo-600 text-white',
    headerGrad: 'from-indigo-900 via-slate-900 to-indigo-950',
  },
  'neo-traveler': {
    id: 'neo-traveler',
    name: 'Neo Traveler',
    tagline: 'Fresh Mint & Forest Green (Nuansa Wisata & Belanja)',
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    bgMain: 'bg-emerald-50/40',
    bgCard: 'bg-white',
    border: 'border-emerald-100',
    primaryBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm',
    primaryHover: 'hover:bg-emerald-50 text-emerald-700',
    accentBadge: 'bg-emerald-100 text-emerald-800',
    activeNav: 'bg-emerald-600 text-white',
    headerGrad: 'from-emerald-950 via-teal-900 to-slate-900',
  },
  'luxury-tokyo': {
    id: 'luxury-tokyo',
    name: 'Tokyo Obsidian',
    tagline: 'Sleek Dark Accent & Rose Gold (Boutique & Branded)',
    badge: 'bg-amber-50 text-amber-800 border-amber-200',
    bgMain: 'bg-stone-100',
    bgCard: 'bg-white',
    border: 'border-stone-200',
    primaryBtn: 'bg-stone-900 hover:bg-stone-800 text-white shadow-sm',
    primaryHover: 'hover:bg-stone-100 text-stone-900',
    accentBadge: 'bg-amber-100 text-amber-900',
    activeNav: 'bg-stone-900 text-white',
    headerGrad: 'from-stone-950 via-neutral-900 to-stone-900',
  },
  'warm-market': {
    id: 'warm-market',
    name: 'Warm Pastel',
    tagline: 'Orange Peach & Warm Sand (Ramah Pengguna Awam)',
    badge: 'bg-orange-50 text-orange-700 border-orange-200',
    bgMain: 'bg-amber-50/40',
    bgCard: 'bg-white',
    border: 'border-amber-200/70',
    primaryBtn: 'bg-orange-600 hover:bg-orange-700 text-white shadow-sm',
    primaryHover: 'hover:bg-orange-50 text-orange-700',
    accentBadge: 'bg-orange-100 text-orange-800',
    activeNav: 'bg-orange-600 text-white',
    headerGrad: 'from-stone-900 via-orange-950 to-stone-900',
  },
};
