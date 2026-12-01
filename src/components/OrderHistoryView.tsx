import React, { useState, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Search,
  History,
  ShoppingBag,
  Package,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  MapPin,
  Building2,
  Calendar,
  Truck,
  ArrowRight,
  FileText,
  User as UserIcon,
  X,
} from 'lucide-react';
import { JastipItem, JastipStatus, UserAuth } from '../types/jastip';
import { formatIDR, maskPhoneNumber, maskAddress } from '../utils/security';
import { getEffectivePaymentStatus } from './PaymentView';
import { AnimatedFilterSelect } from './AnimatedFilterSelect';

interface OrderHistoryViewProps {
  isAdmin: boolean;
  currentUser: UserAuth;
  items: JastipItem[];
  onGoToCatalog: () => void;
  onGoToTracking: () => void;
}

const STATUS_META: Record<JastipStatus, { label: string; badge: string }> = {
  OPEN_PO: {
    label: 'Buka PO',
    badge: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  PURCHASED: {
    label: 'Sudah Dibeli',
    badge: 'bg-blue-50 text-blue-900 border-blue-300',
  },
  SHIPPED_INTL: {
    label: 'Kirim Internasional',
    badge: 'bg-indigo-50 text-indigo-900 border-indigo-300',
  },
  CUSTOMS: {
    label: 'Proses Bea Cukai',
    badge: 'bg-rose-50 text-rose-900 border-rose-300',
  },
  LOCAL_TRANSIT: {
    label: 'Kurir Lokal',
    badge: 'bg-teal-50 text-teal-900 border-teal-300',
  },
  COMPLETED: {
    label: 'Selesai & Diterima',
    badge: 'bg-emerald-50 text-emerald-900 border-emerald-300',
  },
  CANCELLED: {
    label: 'Dibatalkan',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '-';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const isBuyerClaimedOrder = (item: JastipItem): boolean => {
  return (
    item.customerName.trim().toLowerCase() !== 'open katalog po' ||
    Boolean(item.customerEmail) ||
    Boolean(item.userId)
  );
};

export const OrderHistoryView: React.FC<OrderHistoryViewProps> = ({
  isAdmin,
  currentUser,
  items,
  onGoToCatalog,
  onGoToTracking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | JastipStatus>('ALL');
  const [sellerScopeFilter, setSellerScopeFilter] = useState<'ALL' | 'BUYER_ONLY'>('ALL');
  const [showSensitiveData, setShowSensitiveData] = useState(false);

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt).getTime() || 0;
      const timeB = new Date(b.updatedAt || b.createdAt).getTime() || 0;
      return timeB - timeA;
    });
  }, [items]);

  const filteredItems = useMemo(() => {
    return sortedItems.filter((item) => {
      if (isAdmin && sellerScopeFilter === 'BUYER_ONLY' && !isBuyerClaimedOrder(item)) {
        return false;
      }

      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const corpus = [
          item.orderCode,
          item.itemName,
          item.country,
          item.storeName,
          item.category,
          item.customerName,
          item.customerEmail || '',
          item.sellerName || '',
          item.notes || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!corpus.includes(q)) return false;
      }

      return true;
    });
  }, [sortedItems, isAdmin, sellerScopeFilter, statusFilter, searchQuery]);

  const summary = useMemo(() => {
    const relevant = isAdmin ? sortedItems.filter(isBuyerClaimedOrder) : sortedItems;
    const completedCount = relevant.filter((i) => i.status === 'COMPLETED').length;
    const cancelledCount = relevant.filter((i) => i.status === 'CANCELLED').length;
    const activeCount = relevant.length - completedCount - cancelledCount;
    const totalValue = relevant
      .filter((i) => i.status !== 'CANCELLED')
      .reduce((acc, i) => acc + i.totalPriceIdr * i.quantity, 0);

    return {
      totalOrders: relevant.length,
      activeCount,
      completedCount,
      totalValue,
    };
  }, [sortedItems, isAdmin]);

  return (
    <div className="space-y-5">
      {/* Top Header Card */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg flex items-center space-x-1.5 ${
                isAdmin ? 'glass-hint-amber text-amber-900' : 'glass-hint-indigo text-indigo-900'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>{isAdmin ? 'Riwayat Transaksi Toko' : 'Riwayat Pemesanan Pribadi'}</span>
            </span>
            <span className="text-xs text-slate-500 font-mono">&bull; Tersinkronisasi</span>
          </div>
          <h3 className="font-black text-lg text-slate-900 mt-1.5">
            {isAdmin
              ? `Riwayat Pemesanan Masuk: ${currentUser.fullName}`
              : 'Riwayat Pemesanan Saya'}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            {isAdmin
              ? 'Daftar lengkap pemesanan pembeli, rincian pembayaran, dan catatan transaksi toko Anda.'
              : `Seluruh catatan titipan belanja untuk akun ${currentUser.fullName}.`}
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={onGoToTracking}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 glass-input hover:bg-white/90 transition-colors flex items-center space-x-1.5 cursor-pointer"
          >
            <Truck className="w-3.5 h-3.5 text-indigo-600" />
            <span>{isAdmin ? 'Logistik' : 'Estimasi Saya'}</span>
          </button>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-slate-900/90 hover:bg-slate-950 transition-colors flex items-center space-x-1.5 cursor-pointer shadow-xs"
          >
            <span>Lihat Katalog</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold">
            <span>{isAdmin ? 'Pesanan Pembeli' : 'Total Pemesanan'}</span>
            <ShoppingBag className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {summary.totalOrders}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold">
            <span>Sedang Diproses</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {summary.activeCount}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold">
            <span>Selesai</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {summary.completedCount}
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-500 text-[11px] font-bold">
            <span>{isAdmin ? 'Total Nilai Pesanan' : 'Total Belanja'}</span>
            <Package className="w-4 h-4 text-purple-500" />
          </div>
          <p className="text-base sm:text-lg font-black text-slate-900 mt-1 tabular-nums truncate">
            {formatIDR(summary.totalValue)}
          </p>
        </div>
      </div>

      {/* Filter & History List Container */}
      <div className="glass-surface rounded-3xl overflow-hidden">
        {/* Toolbar */}
        <div className="p-4 sm:p-5 border-b border-white/75 bg-white/40 backdrop-blur-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isAdmin
                  ? 'Cari kode order, produk, atau nama pemesan...'
                  : 'Cari kode order, nama produk, atau toko...'
              }
              className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 transition-all placeholder:text-slate-400 font-medium text-slate-900"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-full hover:bg-white/70 transition-colors cursor-pointer"
                title="Hapus pencarian"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <AnimatedFilterSelect
                value={sellerScopeFilter}
                onChange={(val) => setSellerScopeFilter(val as 'ALL' | 'BUYER_ONLY')}
                ariaLabel="Filter Data Riwayat"
                icon={<UserIcon className="w-3.5 h-3.5" />}
                minMenuWidth={210}
                options={[
                  { value: 'ALL', label: `Semua Data (${sortedItems.length})` },
                  {
                    value: 'BUYER_ONLY',
                    label: `Pesanan Pembeli (${sortedItems.filter(isBuyerClaimedOrder).length})`,
                  },
                ]}
              />
            )}

            <AnimatedFilterSelect
              value={statusFilter}
              onChange={(val) => setStatusFilter(val as 'ALL' | JastipStatus)}
              ariaLabel="Filter Status Pesanan"
              icon={<Clock className="w-3.5 h-3.5" />}
              minMenuWidth={200}
              options={[
                { value: 'ALL', label: 'Semua Status' },
                { value: 'OPEN_PO', label: 'Buka PO' },
                { value: 'PURCHASED', label: 'Sudah Dibeli' },
                { value: 'SHIPPED_INTL', label: 'Kirim Internasional' },
                { value: 'CUSTOMS', label: 'Proses Bea Cukai' },
                { value: 'LOCAL_TRANSIT', label: 'Kurir Lokal' },
                { value: 'COMPLETED', label: 'Selesai & Diterima' },
                { value: 'CANCELLED', label: 'Dibatalkan' },
              ]}
            />

            {isAdmin && (
              <button
                type="button"
                onClick={() => setShowSensitiveData(!showSensitiveData)}
                className={`flex items-center space-x-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer whitespace-nowrap ${
                  showSensitiveData
                    ? 'glass-hint-amber text-amber-900'
                    : 'glass-input text-slate-700 hover:bg-white/85'
                }`}
              >
                {showSensitiveData ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5 text-amber-700" />
                    <span>Data Terbuka</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5 text-slate-600" />
                    <span>Enkripsi AES</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {/* History Items */}
        <motion.div
          key={`${sellerScopeFilter}-${statusFilter}-${filteredItems.length === 0 ? 'empty' : 'list'}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
        {filteredItems.length === 0 ? (
          <div className="p-12 text-center">
            <div className="w-14 h-14 glass-hint-indigo rounded-2xl flex items-center justify-center mx-auto text-indigo-600 mb-3">
              <History className="w-6 h-6" />
            </div>
            <h4 className="text-base font-black text-slate-900">
              {items.length === 0
                ? 'Belum Ada Riwayat Pemesanan'
                : 'Tidak Ada Riwayat yang Cocok'}
            </h4>
            <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
              {items.length === 0
                ? isAdmin
                  ? 'Riwayat pemesanan akan terisi saat pembeli memesan barang dari katalog Anda.'
                  : 'Anda belum pernah memesan barang titipan. Pilih barang favorit di Katalog untuk mulai menitip.'
                : 'Coba ubah kata kunci pencarian atau pilih filter status lainnya.'}
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={onGoToCatalog}
                className="mt-5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all inline-flex items-center space-x-2 shadow-md cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Buka Katalog Titipan</span>
              </button>
            )}
          </div>
        ) : (
          <div className="p-4 sm:p-5 space-y-3">
            {filteredItems.map((item) => {
              const statusMeta = STATUS_META[item.status];
              const isClaimed = isBuyerClaimedOrder(item);

              return (
                <div
                  key={item.id}
                  className="glass-card rounded-2xl p-4 sm:p-5 transition-all duration-200"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    {/* Left: Product & Metadata */}
                    <div className="flex items-start gap-3.5 min-w-0">
                      <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white/80 shrink-0 border border-white/90 shadow-2xs flex items-center justify-center text-2xl">
                        {item.imageUrl ? (
                          <img
                            src={item.imageUrl}
                            alt={item.itemName}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          '📦'
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/85 border border-slate-200/80 text-slate-800">
                            {item.orderCode}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${statusMeta.badge}`}
                          >
                            {statusMeta.label}
                          </span>
                          {(() => {
                            const pStatus = getEffectivePaymentStatus(item);
                            const pBadge =
                              pStatus === 'PAID'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : pStatus === 'WAITING_VERIFICATION'
                                  ? 'bg-amber-50 text-amber-800 border-amber-200'
                                  : pStatus === 'REFUNDED'
                                    ? 'bg-slate-100 text-slate-600 border-slate-200'
                                    : 'bg-rose-50 text-rose-700 border-rose-200';
                            const pText =
                              pStatus === 'PAID'
                                ? 'Lunas'
                                : pStatus === 'WAITING_VERIFICATION'
                                  ? 'Menunggu Verifikasi'
                                  : pStatus === 'REFUNDED'
                                    ? 'Refund / Batal'
                                    : 'Belum Bayar';
                            return (
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${pBadge}`}
                              >
                                {pText}
                              </span>
                            );
                          })()}
                          {isAdmin && (
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                                isClaimed
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {isClaimed ? 'Pesanan Pembeli' : 'Open Katalog PO'}
                            </span>
                          )}
                        </div>

                        <h4 className="font-extrabold text-sm text-slate-900 leading-snug truncate">
                          {item.itemName}
                        </h4>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 font-medium">
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-indigo-500" />
                            <span>{item.country}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Building2 className="w-3 h-3 text-slate-400" />
                            <span>{item.storeName}</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-400" />
                            <span>{formatDateTime(item.updatedAt || item.createdAt)}</span>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Price & Quantity */}
                    <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-200/60 shrink-0">
                      <div className="text-left lg:text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Total ({item.quantity} pcs)
                        </span>
                        <span className="text-base font-black text-slate-900 tabular-nums">
                          {formatIDR(item.totalPriceIdr * item.quantity)}
                        </span>
                      </div>

                      {!isAdmin ? (
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50/80 border border-indigo-200/70 px-2.5 py-1 rounded-xl">
                          Jastiper: {item.sellerName || 'Jastiper Resmi'}
                        </span>
                      ) : (
                        <span className="text-[11px] font-semibold text-slate-500 bg-white/75 border border-slate-200/70 px-2.5 py-1 rounded-xl">
                          {item.category}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Buyer Info & Notes Row */}
                  {(isAdmin || item.notes) && (
                    <div className="mt-3 pt-3 border-t border-slate-200/60 grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
                      {isAdmin && (
                        <div className="p-2.5 rounded-xl bg-white/60 border border-white/85 flex items-start gap-2.5">
                          <UserIcon className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 truncate">
                              Pemesan: {item.customerName}
                            </p>
                            {isClaimed ? (
                              <>
                                <p className="text-[11px] text-slate-600 font-mono truncate">
                                  {showSensitiveData
                                    ? item.customerPhone
                                    : maskPhoneNumber(item.customerPhone)}
                                  {item.customerEmail ? ` • ${item.customerEmail}` : ''}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {showSensitiveData
                                    ? item.customerAddress
                                    : maskAddress(item.customerAddress)}
                                </p>
                              </>
                            ) : (
                              <p className="text-[11px] text-slate-500">
                                Belum ada pembeli yang memesan barang ini
                              </p>
                            )}
                          </div>
                        </div>
                      )}

                      {item.notes && (
                        <div className="p-2.5 rounded-xl bg-white/60 border border-white/85 flex items-start gap-2">
                          <FileText className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <span className="font-bold text-slate-700 block text-[11px]">
                              Catatan Pemesanan:
                            </span>
                            <p className="text-slate-600 text-[11px] leading-relaxed">
                              {item.notes}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
        </motion.div>
      </div>
    </div>
  );
};
