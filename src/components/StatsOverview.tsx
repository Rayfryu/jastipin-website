import React from 'react';
import { 
  CheckCircle2,
  Clock
} from 'lucide-react';
import { JastipItem } from '../types/jastip';
import { formatIDR } from '../utils/security';

interface StatsOverviewProps {
  items: JastipItem[];
  isAdmin: boolean;
}

export const StatsOverview: React.FC<StatsOverviewProps> = ({ items, isAdmin }) => {
  if (!isAdmin) return null;

  const totalOmset = items.reduce((sum, item) => sum + (item.totalPriceIdr * item.quantity), 0);
  const totalFeeProfit = items.reduce((sum, item) => sum + (item.jastipFee * item.quantity), 0);
  const activeCount = items.filter(i => !['COMPLETED', 'CANCELLED'].includes(i.status)).length;
  const completedCount = items.filter(i => i.status === 'COMPLETED').length;

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
      {/* Metric 1: Total Transaksi */}
      <div className="group relative overflow-hidden glass-card p-4 sm:p-5 rounded-3xl transition-all duration-200">
        <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-indigo-400/15 blur-2xl pointer-events-none" />
        <span className="text-[11px] font-bold text-slate-500 block">
          Total Nilai Belanja
        </span>
        <p className="mt-1.5 text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
          {formatIDR(totalOmset)}
        </p>
        <p className="mt-1 text-xs text-slate-500 font-medium tabular-nums">
          {items.length} pesanan titipan
        </p>
      </div>

      {/* Metric 2: Profit Fee Jastip */}
      <div className="group relative overflow-hidden glass-card p-4 sm:p-5 rounded-3xl transition-all duration-200">
        <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-emerald-400/15 blur-2xl pointer-events-none" />
        <span className="text-[11px] font-bold text-slate-500 block">
          Keuntungan Fee Jastip
        </span>
        <p className="mt-1.5 text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
          {formatIDR(totalFeeProfit)}
        </p>
        <p className="mt-1 text-xs text-emerald-700 font-semibold">
          Margin Bersih Jastiper
        </p>
      </div>

      {/* Metric 3: Active Orders */}
      <div className="group relative overflow-hidden glass-card p-4 sm:p-5 rounded-3xl transition-all duration-200">
        <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-amber-400/15 blur-2xl pointer-events-none" />
        <span className="text-[11px] font-bold text-slate-500 block">
          Titipan Sedang Berjalan
        </span>
        <p className="mt-1.5 text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
          {activeCount} <span className="text-xs font-semibold text-slate-500">Barang</span>
        </p>
        <p className="mt-1 text-xs text-amber-700 font-semibold flex items-center space-x-1.5">
          <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
          <span>Buka PO &amp; Ekspedisi</span>
        </p>
      </div>

      {/* Metric 4: Completed */}
      <div className="group relative overflow-hidden glass-card p-4 sm:p-5 rounded-3xl transition-all duration-200">
        <div className="absolute -right-8 -top-8 w-24 h-24 rounded-full bg-teal-400/15 blur-2xl pointer-events-none" />
        <span className="text-[11px] font-bold text-slate-500 block">
          Selesai Diterima
        </span>
        <p className="mt-1.5 text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
          {completedCount} <span className="text-xs font-semibold text-slate-500">Tuntas</span>
        </p>
        <p className="mt-1 text-xs text-emerald-700 font-semibold flex items-center space-x-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
          <span>Pengiriman Sukses</span>
        </p>
      </div>
    </div>
  );
};
