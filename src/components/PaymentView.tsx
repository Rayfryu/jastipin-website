import React, { useState, useMemo, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  CreditCard,
  Wallet,
  QrCode,
  Building,
  CheckCircle2,
  Clock,
  AlertCircle,
  Copy,
  Check,
  ShieldCheck,
  ShoppingBag,
  ArrowRight,
  Search,
  Lock,
  Receipt,
  Truck,
  XCircle,
  X,
  Plus,
  Trash2,
  Edit3,
  Maximize2,
  Download,
  Upload,
} from 'lucide-react';
import {
  JastipItem,
  PaymentMethod,
  PaymentStatus,
  UserAuth,
} from '../types/jastip';
import { formatIDR } from '../utils/security';
import {
  getSellerPaymentConfig,
  saveSellerPaymentConfig,
  SellerBankAccount,
  SellerPaymentConfig,
} from '../utils/sellerPaymentMethods';
import { QrisCodeGraphic } from './QrisCodeGraphic';

interface PaymentViewProps {
  isAdmin: boolean;
  currentUser: UserAuth;
  items: JastipItem[];
  initialSelectedOrderId?: string | null;
  onClearInitialSelected?: () => void;
  onSubmitPayment: (
    orderId: string,
    method: PaymentMethod,
    methodLabel: string,
    proofNote: string
  ) => void;
  onVerifyPayment: (orderId: string, decision: 'PAID' | 'UNPAID') => void;
  onGoToCatalog: () => void;
  onGoToTracking: () => void;
}

export const getEffectivePaymentStatus = (item: JastipItem): PaymentStatus => {
  if (item.paymentStatus) return item.paymentStatus;
  if (item.status === 'CANCELLED') return 'REFUNDED';
  if (
    item.status === 'PURCHASED' ||
    item.status === 'SHIPPED_INTL' ||
    item.status === 'CUSTOMS' ||
    item.status === 'LOCAL_TRANSIT' ||
    item.status === 'COMPLETED'
  ) {
    return 'PAID';
  }
  return 'UNPAID';
};

const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; badge: string }
> = {
  UNPAID: {
    label: 'Belum Bayar',
    badge: 'bg-rose-50 text-rose-800 border-rose-200',
  },
  WAITING_VERIFICATION: {
    label: 'Menunggu Verifikasi',
    badge: 'bg-amber-50 text-amber-900 border-amber-300',
  },
  PAID: {
    label: 'Lunas',
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  REFUNDED: {
    label: 'Dibatalkan / Refund',
    badge: 'bg-slate-100 text-slate-700 border-slate-300',
  },
};

const BANK_PRESETS = ['BCA', 'Mandiri', 'BRI', 'BNI', 'CIMB Niaga', 'SeaBank'];

const getMethodDisplayLabel = (item: JastipItem) => {
  if (item.paymentMethodLabel) return item.paymentMethodLabel;
  if (item.paymentMethod === 'QRIS') return 'QRIS';
  if (item.paymentMethod === 'TRANSFER_BANK') return 'Transfer Bank';
  return 'Belum dipilih';
};

const isBuyerClaimedOrder = (item: JastipItem): boolean => {
  return (
    item.customerName.trim().toLowerCase() !== 'open katalog po' ||
    Boolean(item.customerEmail) ||
    Boolean(item.userId)
  );
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '-';
  return d.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

export const PaymentView: React.FC<PaymentViewProps> = ({
  isAdmin,
  currentUser,
  items,
  initialSelectedOrderId,
  onClearInitialSelected,
  onSubmitPayment,
  onVerifyPayment,
  onGoToCatalog,
  onGoToTracking,
}) => {
  const [filterStatus, setFilterStatus] = useState<'ALL' | PaymentStatus>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(
    initialSelectedOrderId || null
  );

  // Buyer selected payment option key: `BANK:${bankId}` (prioritized) or 'QRIS'
  const [selectedOptionKey, setSelectedOptionKey] = useState<string>('QRIS');
  const [isQrisFullscreenOpen, setIsQrisFullscreenOpen] = useState(false);
  const [activeQrDownloadUrl, setActiveQrDownloadUrl] = useState<string>('');
  const [proofNote, setProofNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Seller Payment Methods Management State
  const [sellerConfig, setSellerConfig] = useState<SellerPaymentConfig>(() =>
    getSellerPaymentConfig(
      currentUser.id,
      currentUser.email,
      currentUser.fullName
    )
  );
  const [isEditingQris, setIsEditingQris] = useState(false);
  const [qrisMerchantInput, setQrisMerchantInput] = useState(
    sellerConfig.qris.merchantName
  );
  const [qrisNmidInput, setQrisNmidInput] = useState(sellerConfig.qris.nmid);
  const [qrisImageInput, setQrisImageInput] = useState(
    sellerConfig.qris.qrisImageUrl || ''
  );

  const [isAddingBank, setIsAddingBank] = useState(false);
  const [bankNameInput, setBankNameInput] = useState('BCA');
  const [bankAccNumberInput, setBankAccNumberInput] = useState('');
  const [bankHolderInput, setBankHolderInput] = useState(
    currentUser.fullName || ''
  );
  const [bankFormError, setBankFormError] = useState<string | null>(null);

  useEffect(() => {
    if (isAdmin) {
      const fresh = getSellerPaymentConfig(
        currentUser.id,
        currentUser.email,
        currentUser.fullName
      );
      setSellerConfig(fresh);
      setQrisMerchantInput(fresh.qris.merchantName);
      setQrisNmidInput(fresh.qris.nmid);
      setQrisImageInput(fresh.qris.qrisImageUrl || '');
      setBankHolderInput(currentUser.fullName || '');
    }
  }, [isAdmin, currentUser.id, currentUser.email, currentUser.fullName]);

  // Scoped records
  const scopedOrders = useMemo(() => {
    const base = isAdmin ? items.filter(isBuyerClaimedOrder) : items;
    return [...base].sort((a, b) => {
      const pA = getEffectivePaymentStatus(a);
      const pB = getEffectivePaymentStatus(b);
      const priority: Record<PaymentStatus, number> = isAdmin
        ? { WAITING_VERIFICATION: 0, UNPAID: 1, PAID: 2, REFUNDED: 3 }
        : { UNPAID: 0, WAITING_VERIFICATION: 1, PAID: 2, REFUNDED: 3 };
      if (priority[pA] !== priority[pB]) {
        return priority[pA] - priority[pB];
      }
      return (
        (new Date(b.updatedAt || b.createdAt).getTime() || 0) -
        (new Date(a.updatedAt || a.createdAt).getTime() || 0)
      );
    });
  }, [items, isAdmin]);

  useEffect(() => {
    if (initialSelectedOrderId) {
      setSelectedOrderId(initialSelectedOrderId);
      setFilterStatus('ALL');
      setFormError(null);
      if (onClearInitialSelected) {
        onClearInitialSelected();
      }
    }
  }, [initialSelectedOrderId, onClearInitialSelected]);

  useEffect(() => {
    if (scopedOrders.length === 0) {
      setSelectedOrderId(null);
      return;
    }
    if (!selectedOrderId || !scopedOrders.some((o) => o.id === selectedOrderId)) {
      setSelectedOrderId(scopedOrders[0].id);
    }
  }, [scopedOrders, selectedOrderId]);

  const filteredOrders = useMemo(() => {
    return scopedOrders.filter((item) => {
      const pStatus = getEffectivePaymentStatus(item);
      if (filterStatus !== 'ALL' && pStatus !== filterStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const corpus = [
          item.orderCode,
          item.paymentCode || '',
          item.itemName,
          item.customerName,
          item.customerEmail || '',
          item.sellerName || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!corpus.includes(q)) return false;
      }
      return true;
    });
  }, [scopedOrders, filterStatus, searchQuery]);

  const stats = useMemo(() => {
    let unpaidCount = 0;
    let waitingCount = 0;
    let paidCount = 0;
    let unpaidTotal = 0;
    let paidTotal = 0;

    for (const item of scopedOrders) {
      const pStatus = getEffectivePaymentStatus(item);
      const amount = item.totalPriceIdr * item.quantity;
      if (pStatus === 'UNPAID') {
        unpaidCount += 1;
        unpaidTotal += amount;
      } else if (pStatus === 'WAITING_VERIFICATION') {
        waitingCount += 1;
      } else if (pStatus === 'PAID') {
        paidCount += 1;
        paidTotal += amount;
      }
    }

    return {
      unpaidCount,
      waitingCount,
      paidCount,
      unpaidTotal,
      paidTotal,
    };
  }, [scopedOrders]);

  const selectedOrder =
    scopedOrders.find((o) => o.id === selectedOrderId) || null;

  // Load payment methods configured by the selected order's seller
  const orderSellerConfig = useMemo(() => {
    if (!selectedOrder) return null;
    return getSellerPaymentConfig(
      selectedOrder.sellerId,
      selectedOrder.sellerEmail,
      selectedOrder.sellerName
    );
  }, [selectedOrder]);

  const primaryBankId = orderSellerConfig?.banks[0]?.id || null;

  // Prioritize Transfer Bank whenever switching order or when seller has bank accounts configured
  useEffect(() => {
    setIsQrisFullscreenOpen(false);
    if (primaryBankId) {
      setSelectedOptionKey(`BANK:${primaryBankId}`);
    } else {
      setSelectedOptionKey('QRIS');
    }
  }, [selectedOrderId, primaryBankId]);

  // Allow closing fullscreen QRIS modal via Escape key
  useEffect(() => {
    if (!isQrisFullscreenOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsQrisFullscreenOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQrisFullscreenOpen]);

  const handleCopy = (value: string, key: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1600);
  };

  // Seller: Save QRIS changes (QRIS is always kept active)
  const handleSaveQris = (e: React.FormEvent) => {
    e.preventDefault();
    const updated = saveSellerPaymentConfig({
      ...sellerConfig,
      qris: {
        merchantName:
          qrisMerchantInput.trim() || `QRIS ${currentUser.fullName}`,
        nmid: qrisNmidInput.trim() || sellerConfig.qris.nmid,
        qrisImageUrl: qrisImageInput.trim(),
      },
    });
    setSellerConfig(updated);
    setIsEditingQris(false);
  };

  const handleUploadQrisFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setQrisImageInput(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDownloadQris = (filename: string) => {
    if (!activeQrDownloadUrl) return;
    const link = document.createElement('a');
    link.href = activeQrDownloadUrl;
    link.download = `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Seller: Add optional bank account
  const handleAddBank = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankNameInput.trim() || !bankAccNumberInput.trim() || !bankHolderInput.trim()) {
      setBankFormError('Nama bank, nomor rekening, dan atas nama wajib diisi.');
      return;
    }
    setBankFormError(null);
    const newBank: SellerBankAccount = {
      id: `bank-${Date.now()}`,
      bankName: bankNameInput.trim(),
      accountNumber: bankAccNumberInput.trim(),
      accountHolder: bankHolderInput.trim(),
    };
    const updated = saveSellerPaymentConfig({
      ...sellerConfig,
      banks: [...sellerConfig.banks, newBank],
    });
    setSellerConfig(updated);
    setBankAccNumberInput('');
    setIsAddingBank(false);
  };

  // Seller: Remove optional bank account
  const handleRemoveBank = (bankId: string) => {
    const updated = saveSellerPaymentConfig({
      ...sellerConfig,
      banks: sellerConfig.banks.filter((b) => b.id !== bankId),
    });
    setSellerConfig(updated);
  };

  const handleBuyerSubmitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrder || !orderSellerConfig) return;
    if (!proofNote.trim()) {
      setFormError(
        'Mohon isi nama pengirim atau nomor referensi pembayaran terlebih dahulu.'
      );
      return;
    }

    let method: PaymentMethod = 'QRIS';
    let methodLabel = `QRIS (${orderSellerConfig.qris.merchantName})`;

    if (selectedOptionKey.startsWith('BANK:')) {
      const bankId = selectedOptionKey.replace('BANK:', '');
      const foundBank = orderSellerConfig.banks.find((b) => b.id === bankId);
      if (foundBank) {
        method = 'TRANSFER_BANK';
        methodLabel = `Transfer Bank ${foundBank.bankName} (${foundBank.accountNumber})`;
      }
    }

    setFormError(null);
    onSubmitPayment(
      selectedOrder.id,
      method,
      methodLabel,
      proofNote.trim()
    );
    setProofNote('');
  };

  return (
    <div className="space-y-5">
      {/* 1. Structured Header & Flow Indicator */}
      <div className="glass-surface rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <span
              className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg flex items-center space-x-1.5 ${
                isAdmin
                  ? 'glass-hint-amber text-amber-900'
                  : 'glass-hint-emerald text-emerald-900'
              }`}
            >
              <CreditCard className="w-3.5 h-3.5" />
              <span>
                {isAdmin
                  ? 'Pembayaran & Rekening Toko'
                  : 'Menu Pembayaran Terstruktur'}
              </span>
            </span>
            <span className="text-xs text-slate-500 font-mono flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Transfer Bank &amp; QRIS</span>
            </span>
          </div>

          <h3 className="font-black text-lg text-slate-900 mt-1.5">
            {isAdmin
              ? `Pembayaran & Verifikasi: ${currentUser.fullName}`
              : 'Pembayaran & Tagihan Titipan Saya'}
          </h3>
          <p className="text-xs text-slate-600 mt-0.5 max-w-2xl">
            {isAdmin
              ? 'Transfer Bank menjadi metode prioritas utama toko Anda; QRIS tetap aktif otomatis sebagai opsi tambahan.'
              : 'Ikuti 3 langkah pembayaran: pilih tagihan pesanan, bayar via Transfer Bank (prioritas) atau QRIS penjual, lalu kirim referensi.'}
          </p>
        </div>

        {/* 3-Step Flow Pill Strip */}
        {!isAdmin && (
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold bg-white/60 border border-white/85 rounded-2xl px-3.5 py-2.5 shrink-0">
            <span className="text-indigo-700">1. Pilih Tagihan</span>
            <span className="text-slate-400">&rarr;</span>
            <span className="text-indigo-700">2. Tf Bank / QRIS</span>
            <span className="text-slate-400">&rarr;</span>
            <span className="text-emerald-700">3. Verifikasi &amp; Lunas</span>
          </div>
        )}
      </div>

      {/* 2. Summary Metrics Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>Belum Dibayar</span>
            <AlertCircle className="w-4 h-4 text-rose-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.unpaidCount}{' '}
            <span className="text-xs font-semibold text-slate-500">Tagihan</span>
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>Menunggu Verifikasi</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.waitingCount}{' '}
            <span className="text-xs font-semibold text-slate-500">Proses</span>
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>Sudah Lunas</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-xl font-black text-slate-900 mt-1 tabular-nums">
            {stats.paidCount}{' '}
            <span className="text-xs font-semibold text-slate-500">Transaksi</span>
          </p>
        </div>

        <div className="glass-surface rounded-2xl p-4">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>{isAdmin ? 'Dana Terverifikasi' : 'Total Tagihan Aktif'}</span>
            <Wallet className="w-4 h-4 text-indigo-500" />
          </div>
          <p className="text-base sm:text-lg font-black text-slate-900 mt-1 tabular-nums truncate">
            {formatIDR(isAdmin ? stats.paidTotal : stats.unpaidTotal)}
          </p>
        </div>
      </div>

      {/* 3. SELLER PAYMENT METHODS CONFIGURATION (QRIS Wajib + Add Bank Opsional) */}
      {isAdmin && (
        <div className="glass-surface rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
            <div>
              <h4 className="font-black text-sm text-slate-900 flex items-center gap-2">
                <Building className="w-4 h-4 text-indigo-600" />
                <span>Metode Pembayaran Toko Anda</span>
              </h4>
              <p className="text-xs text-slate-500 mt-0.5">
                Transfer Bank menjadi metode prioritas utama saat rekening ditambahkan. QRIS tetap aktif otomatis sebagai metode tambahan.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setIsAddingBank(!isAddingBank);
                setBankFormError(null);
              }}
              className="px-3.5 py-2 rounded-xl text-xs font-extrabold text-white bg-slate-900 hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shrink-0"
            >
              {isAddingBank ? (
                <>
                  <X className="w-3.5 h-3.5" />
                  <span>Tutup Form Bank</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tambah Rekening Bank</span>
                </>
              )}
            </button>
          </div>

          {/* Add Bank Form (Optional) */}
          {isAddingBank && (
            <form
              onSubmit={handleAddBank}
              className="p-4 rounded-2xl bg-white/75 border border-indigo-200/80 space-y-3"
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-600 mr-1">
                  Pilih Cepat Bank:
                </span>
                {BANK_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBankNameInput(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      bankNameInput === preset
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Bank *
                  </label>
                  <input
                    type="text"
                    value={bankNameInput}
                    onChange={(e) => setBankNameInput(e.target.value)}
                    placeholder="Contoh: BCA / Mandiri / BRI"
                    className="w-full px-3 py-2 glass-input rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Nomor Rekening *
                  </label>
                  <input
                    type="text"
                    value={bankAccNumberInput}
                    onChange={(e) => setBankAccNumberInput(e.target.value)}
                    placeholder="Contoh: 882019284410"
                    className="w-full px-3 py-2 glass-input rounded-xl text-slate-900 font-mono font-bold focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Atas Nama Pemilik *
                  </label>
                  <input
                    type="text"
                    value={bankHolderInput}
                    onChange={(e) => setBankHolderInput(e.target.value)}
                    placeholder="Nama pemilik rekening"
                    className="w-full px-3 py-2 glass-input rounded-xl text-slate-900 font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {bankFormError && (
                <p className="text-[11px] font-bold text-rose-600">
                  {bankFormError}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddingBank(false)}
                  className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl text-xs font-black text-white bg-indigo-600 hover:bg-indigo-700 cursor-pointer flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Rekening Bank</span>
                </button>
              </div>
            </form>
          )}

          {/* Configured Methods Grid (Transfer Bank Prioritized First, QRIS Active Fallback) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {/* Prioritized Seller Bank Accounts */}
            {sellerConfig.banks.length === 0 ? (
              <div className="p-4 rounded-2xl bg-indigo-50/55 border border-dashed border-indigo-300/80 flex flex-col justify-center text-xs text-slate-600">
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="font-black text-slate-800">
                    Transfer Bank (Prioritas)
                  </span>
                  <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white uppercase">
                    Utama
                  </span>
                </div>
                <p className="text-[11px]">
                  Klik &ldquo;Tambah Rekening Bank&rdquo; untuk menampilkan Transfer Bank sebagai pilihan pembayaran utama pembeli.
                </p>
              </div>
            ) : (
              sellerConfig.banks.map((bank, index) => (
                <div
                  key={bank.id}
                  className={`p-4 rounded-2xl border flex items-start justify-between gap-2 ${
                    index === 0
                      ? 'glass-hint-indigo border-indigo-300/80'
                      : 'bg-white/65 border-white/90'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Building className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-black text-xs text-slate-900">
                          Bank {bank.bankName}
                        </span>
                        {index === 0 && (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white uppercase">
                            Prioritas
                          </span>
                        )}
                      </div>
                      <span className="font-mono text-xs font-bold text-indigo-800 block truncate mt-0.5">
                        {bank.accountNumber}
                      </span>
                      <span className="text-[11px] text-slate-500 block truncate">
                        a.n. {bank.accountHolder}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveBank(bank.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                    title="Hapus Rekening Bank"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}

            {/* Built-in Mandatory QRIS Card */}
            <div className="p-4 rounded-2xl glass-hint-emerald space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-white p-1 border border-emerald-200/80 shadow-2xs flex items-center justify-center shrink-0 overflow-hidden">
                    <QrisCodeGraphic
                      merchantName={sellerConfig.qris.merchantName}
                      nmid={sellerConfig.qris.nmid}
                      customImageUrl={sellerConfig.qris.qrisImageUrl}
                      alt="Pratinjau QRIS Toko"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-black text-xs text-slate-900">
                        QRIS Toko
                      </span>
                      <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-600 text-white uppercase">
                        Aktif
                      </span>
                    </div>
                    <p className="text-[11px] font-semibold text-emerald-900 truncate max-w-[160px]">
                      {sellerConfig.qris.merchantName}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditingQris(!isEditingQris)}
                  className="p-1.5 rounded-lg text-emerald-800 hover:bg-white/70 transition-colors cursor-pointer shrink-0"
                  title="Ubah Info QRIS"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>

              {isEditingQris ? (
                <form onSubmit={handleSaveQris} className="space-y-2 pt-1 text-xs">
                  <input
                    type="text"
                    value={qrisMerchantInput}
                    onChange={(e) => setQrisMerchantInput(e.target.value)}
                    placeholder="Nama Merchant QRIS"
                    className="w-full px-2.5 py-1.5 glass-input rounded-lg text-xs font-semibold text-slate-900"
                  />
                  <input
                    type="text"
                    value={qrisNmidInput}
                    onChange={(e) => setQrisNmidInput(e.target.value)}
                    placeholder="NMID QRIS"
                    className="w-full px-2.5 py-1.5 glass-input rounded-lg text-xs font-mono text-slate-900"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={qrisImageInput.startsWith('data:') ? 'Gambar QRIS terunggah' : qrisImageInput}
                      onChange={(e) => setQrisImageInput(e.target.value)}
                      placeholder="URL Gambar QRIS (opsional)"
                      className="flex-1 min-w-0 px-2.5 py-1.5 glass-input rounded-lg text-xs text-slate-900"
                    />
                    <label
                      className="px-2.5 py-1.5 rounded-lg bg-white/85 hover:bg-white border border-emerald-300 text-emerald-800 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0"
                      title="Upload gambar QRIS dari perangkat"
                    >
                      <Upload className="w-3 h-3" />
                      <span>Upload</span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleUploadQrisFile}
                        className="hidden"
                      />
                    </label>
                  </div>
                  {qrisImageInput && (
                    <button
                      type="button"
                      onClick={() => setQrisImageInput('')}
                      className="text-[10px] font-semibold text-rose-700 hover:underline cursor-pointer"
                    >
                      Reset ke QRIS Otomatis
                    </button>
                  )}
                  <div className="flex justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setIsEditingQris(false)}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold text-slate-600 hover:bg-white/60 cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 rounded-lg text-[11px] font-bold bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer"
                    >
                      Simpan
                    </button>
                  </div>
                </form>
              ) : (
                <p className="text-[11px] font-mono text-emerald-900/85">
                  NMID: {sellerConfig.qris.nmid}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. Main Content */}
      {scopedOrders.length === 0 ? (
        <div className="glass-surface rounded-3xl p-10 sm:p-12 text-center">
          <div className="w-14 h-14 glass-hint-indigo rounded-2xl flex items-center justify-center mx-auto text-indigo-600 mb-3">
            <Receipt className="w-6 h-6" />
          </div>
          <h4 className="text-base font-black text-slate-900">
            {isAdmin
              ? 'Belum Ada Tagihan Pembeli Masuk'
              : 'Belum Ada Tagihan Pembayaran'}
          </h4>
          <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
            {isAdmin
              ? 'Tagihan dan verifikasi pembayaran akan muncul di sini saat ada pembeli yang memesan barang dari katalog Anda.'
              : 'Pilih barang titipan di Katalog dan konfirmasi pesanan terlebih dahulu untuk melanjutkan ke proses pembayaran.'}
          </p>
          <button
            type="button"
            onClick={onGoToCatalog}
            className="mt-5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all inline-flex items-center space-x-2 shadow-md cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Buka Katalog Titipan</span>
          </button>
        </div>
      ) : isAdmin ? (
        /* ===================================================================== */
        /* SELLER PAYMENT VERIFICATION LEDGER                                    */
        /* ===================================================================== */
        <div className="glass-surface rounded-3xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-white/75 bg-white/40 backdrop-blur-xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari invoice, kode order, barang, atau nama pembeli..."
                className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400 font-medium text-slate-900"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 rounded-full cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'ALL', label: 'Semua' },
                  { id: 'WAITING_VERIFICATION', label: 'Perlu Verifikasi' },
                  { id: 'UNPAID', label: 'Belum Bayar' },
                  { id: 'PAID', label: 'Lunas' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterStatus(tab.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    filterStatus === tab.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'glass-input text-slate-700 hover:bg-white/85'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="p-4 sm:p-5 space-y-3">
            {filteredOrders.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-500 font-medium">
                Tidak ada transaksi pembayaran yang cocok dengan filter saat ini.
              </div>
            ) : (
              filteredOrders.map((order) => {
                const pStatus = getEffectivePaymentStatus(order);
                const pMeta = PAYMENT_STATUS_META[pStatus];
                const totalAmount = order.totalPriceIdr * order.quantity;
                const invoiceCode =
                  order.paymentCode ||
                  `INV-${order.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`;

                return (
                  <div
                    key={order.id}
                    className="glass-card rounded-2xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white/80 shrink-0 border border-white/90 flex items-center justify-center text-xl">
                          {order.imageUrl ? (
                            <img
                              src={order.imageUrl}
                              alt={order.itemName}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            '💳'
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/85 border border-slate-200/80 text-slate-800">
                              {invoiceCode}
                            </span>
                            <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {order.orderCode}
                            </span>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${pMeta.badge}`}
                            >
                              {pMeta.label}
                            </span>
                          </div>
                          <h4 className="font-extrabold text-sm text-slate-900 truncate">
                            {order.itemName}
                          </h4>
                          <p className="text-[11px] text-slate-600 mt-0.5">
                            Pemesan:{' '}
                            <strong className="text-slate-900">
                              {order.customerName}
                            </strong>
                            {order.customerEmail ? ` (${order.customerEmail})` : ''} &bull;{' '}
                            {order.quantity} pcs
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
                        <div className="sm:text-right">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                            Total Tagihan
                          </span>
                          <span className="text-base font-black text-slate-900 tabular-nums">
                            {formatIDR(totalAmount)}
                          </span>
                        </div>

                        {pStatus === 'WAITING_VERIFICATION' ? (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onVerifyPayment(order.id, 'UNPAID')}
                              className="px-3 py-2 rounded-xl text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Tolak</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onVerifyPayment(order.id, 'PAID')}
                              className="px-3.5 py-2 rounded-xl text-xs font-black text-white bg-emerald-600 hover:bg-emerald-700 transition-colors cursor-pointer flex items-center gap-1.5 shadow-xs"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Verifikasi Lunas</span>
                            </button>
                          </div>
                        ) : pStatus === 'UNPAID' ? (
                          <button
                            type="button"
                            onClick={() => onVerifyPayment(order.id, 'PAID')}
                            className="px-3.5 py-2 rounded-xl text-xs font-bold text-slate-800 glass-input hover:bg-white transition-colors cursor-pointer flex items-center gap-1.5"
                          >
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Tandai Lunas</span>
                          </button>
                        ) : pStatus === 'PAID' ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-emerald-50/90 text-emerald-800 border border-emerald-200 select-none">
                            <Lock className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Terverifikasi Lunas</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Payment Detail Strip */}
                    {(order.paymentMethod || order.paymentMethodLabel || order.paymentProofNote || order.paidAt) && (
                      <div className="pt-3 border-t border-slate-200/60 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span>
                            Metode:{' '}
                            <strong className="text-slate-900">
                              {getMethodDisplayLabel(order)}
                            </strong>
                          </span>
                          {order.paymentProofNote && (
                            <span>
                              Ref / Pengirim:{' '}
                              <strong className="text-indigo-800 font-mono">
                                {order.paymentProofNote}
                              </strong>
                            </span>
                          )}
                        </div>
                        {order.paidAt && (
                          <span className="text-slate-500">
                            Waktu konfirmasi: {formatDateTime(order.paidAt)}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* ===================================================================== */
        /* BUYER STRUCTURED 3-STEP CHECKOUT & INVOICE WORKSPACE                  */
        /* ===================================================================== */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Invoice / Order Selector */}
          <div className="lg:col-span-5 glass-surface rounded-3xl overflow-hidden">
            <div className="p-4 border-b border-white/75 bg-white/40 backdrop-blur-xl space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-black text-sm text-slate-900">
                  Daftar Tagihan Pesanan
                </h4>
                <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                  {filteredOrders.length} item
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'Semua' },
                    { id: 'UNPAID', label: 'Belum Bayar' },
                    { id: 'WAITING_VERIFICATION', label: 'Verifikasi' },
                    { id: 'PAID', label: 'Lunas' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilterStatus(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                      filterStatus === tab.id
                        ? 'bg-slate-900 text-white shadow-xs'
                        : 'glass-input text-slate-700 hover:bg-white/85'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-3 space-y-2.5 max-h-[600px] overflow-y-auto">
              {filteredOrders.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Tidak ada tagihan pada filter ini.
                </div>
              ) : (
                filteredOrders.map((order) => {
                  const pStatus = getEffectivePaymentStatus(order);
                  const pMeta = PAYMENT_STATUS_META[pStatus];
                  const isActive = order.id === selectedOrder?.id;

                  return (
                    <button
                      key={order.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(order.id);
                        setFormError(null);
                      }}
                      className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-white/90 border-indigo-400 ring-2 ring-indigo-500/20 shadow-sm'
                          : 'bg-white/55 hover:bg-white/80 border-white/85'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                          {order.orderCode}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${pMeta.badge}`}
                        >
                          {pMeta.label}
                        </span>
                      </div>
                      <h5 className="font-extrabold text-xs text-slate-900 line-clamp-1">
                        {order.itemName}
                      </h5>
                      <div className="mt-1.5 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 truncate mr-2">
                          Toko: {order.sellerName || order.storeName} &bull; {order.quantity} pcs
                        </span>
                        <span className="font-black text-slate-900 tabular-nums shrink-0">
                          {formatIDR(order.totalPriceIdr * order.quantity)}
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Right Column: Structured Checkout / Status Panel */}
          <div className="lg:col-span-7 glass-surface rounded-3xl p-5 sm:p-6">
            {!selectedOrder || !orderSellerConfig ? (
              <div className="py-12 text-center text-xs text-slate-500">
                Pilih salah satu tagihan di sebelah kiri untuk melihat rincian pembayaran.
              </div>
            ) : (
              (() => {
                const pStatus = getEffectivePaymentStatus(selectedOrder);
                const pMeta = PAYMENT_STATUS_META[pStatus];
                const subtotalBarang =
                  selectedOrder.priceInIdr * selectedOrder.quantity;
                const totalFee =
                  selectedOrder.jastipFee * selectedOrder.quantity;
                const totalTax =
                  selectedOrder.taxEstimate * selectedOrder.quantity;
                const grandTotal =
                  selectedOrder.totalPriceIdr * selectedOrder.quantity;
                const invoiceCode =
                  selectedOrder.paymentCode ||
                  `INV-${selectedOrder.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`;
                const selectedBank = selectedOptionKey.startsWith('BANK:')
                  ? orderSellerConfig.banks.find(
                      (b) => b.id === selectedOptionKey.replace('BANK:', '')
                    ) || null
                  : null;

                return (
                  <div className="space-y-5">
                    {/* Step 1: Invoice Summary */}
                    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/70">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-white/85 border border-slate-200 text-slate-800">
                            {invoiceCode}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2.5 py-0.5 rounded-lg border ${pMeta.badge}`}
                          >
                            {pMeta.label}
                          </span>
                        </div>
                        <h4 className="font-black text-base text-slate-900 mt-1.5">
                          {selectedOrder.itemName}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Jastiper:{' '}
                          <strong className="text-slate-700">
                            {selectedOrder.sellerName || selectedOrder.storeName}
                          </strong>{' '}
                          &bull; {selectedOrder.country}
                        </p>
                      </div>

                      <div className="text-left sm:text-right">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Total Pembayaran
                        </span>
                        <span className="text-xl font-black text-slate-950 tabular-nums">
                          {formatIDR(grandTotal)}
                        </span>
                      </div>
                    </div>

                    {/* Rincian Biaya */}
                    <div className="p-4 rounded-2xl bg-white/60 border border-white/85 space-y-2 text-xs">
                      <div className="flex justify-between text-slate-600">
                        <span>
                          Harga Barang ({selectedOrder.quantity} &times;{' '}
                          {formatIDR(selectedOrder.priceInIdr)})
                        </span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatIDR(subtotalBarang)}
                        </span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>Fee Jastiper</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {formatIDR(totalFee)}
                        </span>
                      </div>
                      {totalTax > 0 && (
                        <div className="flex justify-between text-slate-600">
                          <span>Estimasi Pajak / Bea Cukai</span>
                          <span className="font-bold text-slate-900 tabular-nums">
                            {formatIDR(totalTax)}
                          </span>
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-200/70 flex justify-between font-black text-slate-900">
                        <span>Total Tagihan</span>
                        <span className="tabular-nums text-indigo-700">
                          {formatIDR(grandTotal)}
                        </span>
                      </div>
                    </div>

                    {pStatus === 'UNPAID' ? (
                      <form onSubmit={handleBuyerSubmitPayment} className="space-y-4">
                        {/* Step 2: Select Payment Method (Transfer Bank Prioritized First + Built-in QRIS) */}
                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-2">
                            Langkah 2 &bull; Pilih Metode Pembayaran (Transfer Bank / QRIS)
                          </label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            {/* Prioritized Seller Bank Accounts */}
                            {orderSellerConfig.banks.map((bank, index) => {
                              const key = `BANK:${bank.id}`;
                              const isChosen = selectedOptionKey === key;
                              return (
                                <button
                                  key={bank.id}
                                  type="button"
                                  onClick={() => setSelectedOptionKey(key)}
                                  className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                                    isChosen
                                      ? 'bg-white/95 border-indigo-500 ring-2 ring-indigo-500/20 shadow-xs'
                                      : 'bg-white/55 hover:bg-white/80 border-white/85'
                                  }`}
                                >
                                  <div className="w-8 h-8 rounded-xl glass-hint-indigo text-indigo-700 flex items-center justify-center shrink-0">
                                    <Building className="w-4 h-4" />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center justify-between gap-1.5">
                                      <p className="font-extrabold text-xs text-slate-900 truncate">
                                        Transfer Bank {bank.bankName}
                                      </p>
                                      {index === 0 && (
                                        <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-indigo-600 text-white uppercase shrink-0">
                                          Prioritas
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[10px] text-slate-500 font-mono truncate">
                                      {bank.accountNumber}
                                    </p>
                                  </div>
                                </button>
                              );
                            })}

                            {/* Built-in QRIS Option - opens fullscreen blurred view when selected */}
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedOptionKey('QRIS');
                                setIsQrisFullscreenOpen(true);
                              }}
                              className={`p-3 rounded-2xl border text-left transition-all cursor-pointer flex items-start gap-2.5 ${
                                selectedOptionKey === 'QRIS'
                                  ? 'bg-white/95 border-emerald-500 ring-2 ring-emerald-500/20 shadow-xs'
                                  : 'bg-white/55 hover:bg-white/80 border-white/85'
                              }`}
                            >
                              <div className="w-8 h-8 rounded-xl glass-hint-emerald text-emerald-700 flex items-center justify-center shrink-0">
                                <QrCode className="w-4 h-4" />
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-1">
                                  <p className="font-extrabold text-xs text-slate-900 truncate">
                                    QRIS Instan
                                  </p>
                                  <Maximize2 className="w-3 h-3 text-emerald-600 shrink-0" />
                                </div>
                                <p className="text-[10px] text-slate-500 truncate">
                                  {orderSellerConfig.qris.merchantName}
                                </p>
                              </div>
                            </button>
                          </div>
                        </div>

                        {/* Payment Instructions Box */}
                        <div className="p-4 rounded-2xl bg-slate-950/90 text-white border border-white/15 space-y-3">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400 block">
                                {selectedBank
                                  ? `Transfer Bank ${selectedBank.bankName}`
                                  : 'Instruksi QRIS Instan'}
                              </span>
                              <p className="text-xs font-bold text-white mt-0.5">
                                {selectedBank
                                  ? `a.n. ${selectedBank.accountHolder}`
                                  : orderSellerConfig.qris.merchantName}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                              Nominal Pas
                            </span>
                          </div>

                          {!selectedBank ? (
                            <div
                              onClick={() => setIsQrisFullscreenOpen(true)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setIsQrisFullscreenOpen(true);
                                }
                              }}
                              className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white/10 hover:bg-white/15 rounded-xl p-3 border border-white/15 transition-colors cursor-pointer group"
                            >
                              <div className="flex flex-col sm:flex-row items-center gap-4">
                                <div className="w-24 h-24 rounded-xl bg-white p-1.5 shrink-0 flex items-center justify-center overflow-hidden shadow-sm group-hover:scale-[1.03] transition-transform">
                                  <QrisCodeGraphic
                                    merchantName={orderSellerConfig.qris.merchantName}
                                    nmid={orderSellerConfig.qris.nmid}
                                    amount={grandTotal}
                                    invoiceCode={invoiceCode}
                                    customImageUrl={orderSellerConfig.qris.qrisImageUrl}
                                    alt={`QRIS ${orderSellerConfig.qris.merchantName}`}
                                  />
                                </div>
                                <div className="text-xs space-y-1 text-center sm:text-left">
                                  <p className="font-bold text-white">
                                    Scan QRIS {orderSellerConfig.qris.merchantName}
                                  </p>
                                  <p className="text-[11px] text-slate-300 font-mono">
                                    NMID: {orderSellerConfig.qris.nmid}
                                  </p>
                                  <p className="font-black text-emerald-400 text-sm tabular-nums">
                                    {formatIDR(grandTotal)}
                                  </p>
                                </div>
                              </div>

                              <span className="px-3 py-1.5 rounded-xl bg-white/15 group-hover:bg-white/25 text-white text-[11px] font-bold inline-flex items-center gap-1.5 shrink-0 transition-colors">
                                <Maximize2 className="w-3.5 h-3.5 text-emerald-300" />
                                <span>Layar Penuh</span>
                              </span>
                            </div>
                          ) : (
                            <div className="flex items-center justify-between gap-2 bg-white/10 rounded-xl px-3.5 py-2.5 border border-white/10">
                              <div>
                                <span className="text-[10px] text-slate-400 block">
                                  Nomor Rekening {selectedBank.bankName}
                                </span>
                                <span className="font-mono font-black text-sm text-emerald-300 tracking-wide">
                                  {selectedBank.accountNumber}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopy(
                                    selectedBank.accountNumber.replace(/\s+/g, ''),
                                    'acc'
                                  )
                                }
                                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
                              >
                                {copiedKey === 'acc' ? (
                                  <>
                                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                                    <span>Disalin</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3.5 h-3.5" />
                                    <span>Salin</span>
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>

                        {/* Step 3: Confirmation Proof Input */}
                        <div>
                          <label className="block text-xs font-extrabold text-slate-800 mb-1.5">
                            Langkah 3 &bull; Konfirmasi Pengirim / No. Referensi *
                          </label>
                          <input
                            type="text"
                            value={proofNote}
                            onChange={(e) => {
                              setProofNote(e.target.value);
                              if (formError) setFormError(null);
                            }}
                            placeholder="Contoh: a.n. Siti Aisyah - Ref 9928172"
                            className="w-full px-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:border-indigo-500 text-slate-900 font-medium"
                          />
                          {formError && (
                            <p className="text-[11px] text-rose-600 font-bold mt-1.5">
                              {formError}
                            </p>
                          )}
                        </div>

                        <button
                          type="submit"
                          className="w-full py-3 rounded-2xl text-xs font-black bg-emerald-600 hover:bg-emerald-700 text-white shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99]"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Kirim Konfirmasi Pembayaran</span>
                        </button>
                      </form>
                    ) : pStatus === 'WAITING_VERIFICATION' ? (
                      <div className="p-5 rounded-2xl glass-hint-amber space-y-2.5">
                        <div className="flex items-center gap-2 text-amber-900 font-black text-sm">
                          <Clock className="w-4 h-4 text-amber-700" />
                          <span>Pembayaran Sedang Diverifikasi Penjual</span>
                        </div>
                        <p className="text-xs text-amber-900/85 leading-relaxed">
                          Konfirmasi pembayaran Anda telah dikirim. Penjual akan memverifikasi dana masuk sebelum membelikan barang titipan Anda.
                        </p>
                        <div className="pt-2 border-t border-amber-300/50 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-amber-950">
                          <div>
                            <span className="text-amber-800/80 block">Metode:</span>
                            <strong>{getMethodDisplayLabel(selectedOrder)}</strong>
                          </div>
                          <div>
                            <span className="text-amber-800/80 block">Referensi / Pengirim:</span>
                            <strong className="font-mono">
                              {selectedOrder.paymentProofNote || '-'}
                            </strong>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="p-5 rounded-2xl glass-hint-emerald space-y-3">
                        <div className="flex items-center gap-2 text-emerald-900 font-black text-sm">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>Pembayaran Terverifikasi Lunas</span>
                        </div>
                        <p className="text-xs text-emerald-900/85 leading-relaxed">
                          Tagihan Anda telah lunas. Anda dapat memantau proses pembelian dan pengiriman internasional pada halaman Estimasi Saya.
                        </p>
                        <div className="pt-2 border-t border-emerald-300/50 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-emerald-950">
                          <div>
                            <span className="text-emerald-800/80 block">Metode:</span>
                            <strong>{getMethodDisplayLabel(selectedOrder)}</strong>
                          </div>
                          <div>
                            <span className="text-emerald-800/80 block">Waktu Pembayaran:</span>
                            <strong>{formatDateTime(selectedOrder.paidAt)}</strong>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={onGoToTracking}
                          className="mt-1 px-4 py-2 rounded-xl text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Pantau Estimasi Saya</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()
            )}
          </div>
        </div>
      )}

      {/* Fullscreen Blurred-Background QRIS Overlay for Buyer */}
      {isQrisFullscreenOpen &&
        !isAdmin &&
        selectedOrder &&
        orderSellerConfig &&
        selectedOptionKey === 'QRIS' &&
        getEffectivePaymentStatus(selectedOrder) === 'UNPAID' &&
        createPortal(
          <div
            onClick={() => setIsQrisFullscreenOpen(false)}
            className="fixed inset-0 z-[100] bg-slate-950/78 backdrop-blur-2xl backdrop-saturate-180 flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200 overflow-y-auto"
            role="dialog"
            aria-modal="true"
            aria-label="Pembayaran QRIS Layar Penuh"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-[32px] bg-white shadow-[0_32px_90px_-15px_rgba(0,0,0,0.65)] overflow-hidden text-slate-900 animate-in zoom-in-95 duration-200 my-auto"
            >
              {/* Authentic QRIS Standard Top Header */}
              <div className="relative bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white px-5 sm:px-6 pt-5 pb-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-rose-600 text-white text-[11px] font-black tracking-wider uppercase">
                        QRIS
                      </span>
                      <span className="text-[10px] font-medium text-slate-300 tracking-wide">
                        QR Code Standar Pembayaran Nasional
                      </span>
                    </div>
                    <h4 className="font-black text-lg text-white mt-2.5 leading-tight">
                      {orderSellerConfig.qris.merchantName}
                    </h4>
                    <p className="text-[11px] font-mono text-slate-300 mt-0.5">
                      NMID: {orderSellerConfig.qris.nmid}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsQrisFullscreenOpen(false)}
                    className="p-2 rounded-full bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
                    aria-label="Tutup QRIS layar penuh"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Scannable QRIS Matrix Frame */}
              <div className="p-5 sm:p-6 space-y-5">
                <div className="bg-slate-50 border border-slate-200/90 rounded-3xl p-5 flex flex-col items-center justify-center relative">
                  {/* Subtle Corner Scanner Guides */}
                  <div className="relative p-3 rounded-2xl bg-white border border-slate-200 shadow-sm">
                    <div className="w-60 h-60 sm:w-64 sm:h-64 flex items-center justify-center overflow-hidden">
                      <QrisCodeGraphic
                        merchantName={orderSellerConfig.qris.merchantName}
                        nmid={orderSellerConfig.qris.nmid}
                        amount={selectedOrder.totalPriceIdr * selectedOrder.quantity}
                        invoiceCode={
                          selectedOrder.paymentCode ||
                          `INV-${selectedOrder.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`
                        }
                        customImageUrl={orderSellerConfig.qris.qrisImageUrl}
                        alt={`QRIS ${orderSellerConfig.qris.merchantName}`}
                        onQrDataUrlReady={setActiveQrDownloadUrl}
                      />
                    </div>
                  </div>

                  <div className="mt-4 text-center space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Total Nominal Tagihan
                    </span>
                    <span className="text-2xl font-black text-emerald-700 tabular-nums block">
                      {formatIDR(selectedOrder.totalPriceIdr * selectedOrder.quantity)}
                    </span>
                    <p className="text-[11px] text-slate-500 truncate max-w-xs">
                      {selectedOrder.orderCode} &bull; {selectedOrder.itemName}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadQris(
                        `QRIS-${selectedOrder.orderCode || 'JastipIn'}`
                      )
                    }
                    disabled={!activeQrDownloadUrl}
                    className="py-3 px-4 rounded-2xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 transition-colors cursor-pointer flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Download className="w-4 h-4 text-indigo-600" />
                    <span>Unduh QRIS</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsQrisFullscreenOpen(false)}
                    className="flex-1 py-3 px-4 rounded-2xl text-xs font-black bg-slate-950 hover:bg-slate-800 text-white shadow-md transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Selesai Scan &amp; Isi Referensi</span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
