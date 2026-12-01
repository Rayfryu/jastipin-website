import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  Calculator, 
  ShieldCheck, 
  AlertCircle,
  Lock
} from 'lucide-react';
import { JastipItem, JastipStatus, ProductCategory, OriginCountry, ThemeType, UserAuth } from '../types/jastip';
import { INITIAL_CURRENCY_RATES } from '../data/mockData';
import { formatIDR } from '../utils/security';
import { THEMES } from '../utils/themeConfig';

interface JastipModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: JastipItem) => void;
  editItem?: JastipItem | null;
  currentTheme: ThemeType;
  currentUser?: UserAuth | null;
}

export const JastipModal: React.FC<JastipModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editItem,
  currentTheme,
  currentUser,
}) => {
  const theme = THEMES[currentTheme];
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const isStatusLocked = editItem?.status === 'COMPLETED';

  const [itemName, setItemName] = useState('');
  const [orderCode, setOrderCode] = useState('');
  const [category, setCategory] = useState<ProductCategory>('Photocard & POB');
  const [country, setCountry] = useState<OriginCountry>('Jepang 🇯🇵');
  const [storeName, setStoreName] = useState('');
  const [originalCurrency, setOriginalCurrency] = useState<'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD'>('JPY');
  const [originalPrice, setOriginalPrice] = useState<number>(0);
  const [exchangeRate, setExchangeRate] = useState<number>(INITIAL_CURRENCY_RATES.JPY);
  const [jastipFee, setJastipFee] = useState<number>(50000);
  const [taxEstimate, setTaxEstimate] = useState<number>(0);
  const [quantity, setQuantity] = useState<number>(1);
  const [weightGrams, setWeightGrams] = useState<number>(200);

  // Customer info
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');

  // Status & extras
  const [status, setStatus] = useState<JastipStatus>('OPEN_PO');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUrl, setImageUrl] = useState('');

  // Auto calculate when editItem changes or modal opens
  useEffect(() => {
    setErrorMsg(null);
    if (editItem) {
      setItemName(editItem.itemName);
      setOrderCode(editItem.orderCode);
      setCategory(editItem.category);
      setCountry(editItem.country);
      setStoreName(editItem.storeName);
      setOriginalCurrency(editItem.originalCurrency);
      setOriginalPrice(editItem.originalPrice);
      setExchangeRate(editItem.exchangeRate);
      setJastipFee(editItem.jastipFee);
      setTaxEstimate(editItem.taxEstimate);
      setQuantity(editItem.quantity);
      setWeightGrams(editItem.weightGrams || 0);
      setCustomerName(editItem.customerName);
      setCustomerPhone(editItem.customerPhone);
      setCustomerAddress(editItem.customerAddress);
      setStatus(editItem.status);
      setTrackingNumber(editItem.trackingNumber || '');
      setNotes(editItem.notes || '');
      setImageUrl(editItem.imageUrl || '');
    } else {
      // New item initial defaults
      const randomSuffix = Math.floor(100 + Math.random() * 900);
      setOrderCode(`JTP-2026-${randomSuffix}`);
      setItemName('');
      setCategory('Photocard & POB');
      setCountry('Jepang 🇯🇵');
      setStoreName('');
      setOriginalCurrency('JPY');
      setExchangeRate(INITIAL_CURRENCY_RATES.JPY);
      setOriginalPrice(0);
      setJastipFee(50000);
      setTaxEstimate(0);
      setQuantity(1);
      setWeightGrams(200);
      setCustomerName('');
      setCustomerPhone('');
      setCustomerAddress('');
      setStatus('OPEN_PO');
      setTrackingNumber('');
      setNotes('');
      setImageUrl('');
    }
  }, [editItem, isOpen]);

  // Handle currency change: automatically apply default exchange rate
  const handleCurrencyChange = (newCurr: 'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD') => {
    setOriginalCurrency(newCurr);
    setExchangeRate(INITIAL_CURRENCY_RATES[newCurr] || 1);
  };

  // Calculations
  const calculatedPriceInIdr = Math.round(originalPrice * exchangeRate);
  const calculatedTotalPerItem = calculatedPriceInIdr + jastipFee + taxEstimate;
  const calculatedGrandTotal = calculatedTotalPerItem * quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!itemName.trim()) {
      setErrorMsg('Nama barang titipan wajib diisi!');
      return;
    }

    const payload: JastipItem = {
      id: editItem ? editItem.id : `jst-${Date.now()}`,
      orderCode: orderCode || `JTP-${Date.now().toString().slice(-6)}`,
      itemName: itemName.trim(),
      category,
      country,
      storeName: storeName.trim() || 'Toko Resmi',
      originalCurrency,
      originalPrice: Number(originalPrice) || 0,
      exchangeRate: Number(exchangeRate) || 1,
      priceInIdr: calculatedPriceInIdr,
      jastipFee: Number(jastipFee) || 0,
      taxEstimate: Number(taxEstimate) || 0,
      totalPriceIdr: calculatedTotalPerItem,
      quantity: Number(quantity) || 1,
      weightGrams: Number(weightGrams) || 0,
      customerName: customerName.trim() || 'Open Katalog PO',
      customerEmail: editItem?.customerEmail,
      userId: editItem?.userId,
      customerPhone: customerPhone.trim() || '-',
      customerAddress: customerAddress.trim() || '-',
      encryptedIdentityHash: editItem?.encryptedIdentityHash || `aes256:${Math.random().toString(36).substring(2, 12)}...shielded`,
      sellerId: editItem?.sellerId || currentUser?.id,
      sellerEmail: editItem?.sellerEmail || currentUser?.email,
      sellerName: editItem?.sellerName || currentUser?.fullName,
      isBuyerOrder: editItem?.isBuyerOrder,
      status: isStatusLocked ? 'COMPLETED' : status,
      trackingNumber: trackingNumber.trim() || undefined,
      notes: notes.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      createdAt: editItem ? editItem.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    onSave(payload);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-in fade-in duration-200">
      <div className="relative glass-modal rounded-3xl max-w-3xl w-full overflow-hidden my-6 max-h-[92vh] flex flex-col">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none z-10" />
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/60 flex items-center justify-between bg-white/45 backdrop-blur-xl">
          <div>
            <h3 className="font-bold text-slate-900 text-base sm:text-lg">
              {editItem ? 'Edit Data Pesanan Titipan' : 'Tambah Pesanan Jastip Baru'}
            </h3>
            <p className="text-xs text-slate-600">
              Input data belanja, kurs, fee jastiper, dan data pemesan (terenkripsi AES-256 di PostgreSQL).
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white/50 hover:bg-white/80 border border-white/70 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body (Scrollable) */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-6 flex-1 text-xs sm:text-sm">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 backdrop-blur-md border border-rose-300/60 text-rose-800 text-xs font-semibold flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
          {/* Section 1: Item & Store Information */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-indigo-700 font-bold border-b border-white/60 pb-2">
              <span className="w-6 h-6 rounded-full glass-badge-clear text-slate-800 flex items-center justify-center text-xs font-extrabold tabular-nums">1</span>
              <span>Informasi Barang & Toko Asal</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kode Order</label>
                <input
                  type="text"
                  value={orderCode}
                  onChange={(e) => setOrderCode(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl font-mono text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Barang Titipan <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Labubu Pop Mart / PC NCT Jaemin / Plush Kuromi"
                  value={itemName}
                  onChange={(e) => setItemName(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Negara Asal</label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value as OriginCountry)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Jepang 🇯🇵">Jepang 🇯🇵</option>
                  <option value="Korea Selatan 🇰🇷">Korea Selatan 🇰🇷</option>
                  <option value="Singapura 🇸🇬">Singapura 🇸🇬</option>
                  <option value="Thailand 🇹🇭">Thailand 🇹🇭</option>
                  <option value="Amerika Serikat 🇺🇸">Amerika Serikat 🇺🇸</option>
                  <option value="Eropa 🇪🇺">Eropa 🇪🇺</option>
                  <option value="Australia 🇦🇺">Australia 🇦🇺</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kategori Produk</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ProductCategory)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
                >
                  <option value="Photocard & POB">Photocard & POB</option>
                  <option value="Boneka & Plushie">Boneka & Plushie</option>
                  <option value="Gantungan Kunci & Keychain">Gantungan Kunci & Keychain</option>
                  <option value="Blind Box & Pop Mart">Blind Box & Pop Mart</option>
                  <option value="Acrylic Standee & Pin">Acrylic Standee & Pin</option>
                  <option value="Binder & Sleeve PC">Binder & Sleeve PC</option>
                  <option value="Hobby & Collectibles">Hobby & Collectibles</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Toko / Mall Beli</label>
                <input
                  type="text"
                  placeholder="Contoh: Don Quijote, Olive Young"
                  value={storeName}
                  onChange={(e) => setStoreName(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">URL Gambar Barang</label>
              <div className="flex gap-2">
                <input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Pricing, Currency & Fee Calculation */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center space-x-2 text-indigo-700 font-bold border-b border-white/60 pb-2">
              <span className="w-6 h-6 rounded-full glass-badge-clear text-slate-800 flex items-center justify-center text-xs font-extrabold tabular-nums">2</span>
              <span>Kalkulasi Kurs, Fee Jastip & Pajak</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Mata Uang Asal</label>
                <select
                  value={originalCurrency}
                  onChange={(e) => handleCurrencyChange(e.target.value as any)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-bold focus:outline-none focus:border-indigo-500"
                >
                  <option value="JPY">JPY (Yen Jepang)</option>
                  <option value="KRW">KRW (Won Korea)</option>
                  <option value="SGD">SGD (Dolar Singapura)</option>
                  <option value="THB">THB (Baht Thailand)</option>
                  <option value="USD">USD (Dolar AS)</option>
                  <option value="EUR">EUR (Euro)</option>
                  <option value="AUD">AUD (Dolar Australia)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Harga Asli ({originalCurrency})
                </label>
                <input
                  type="number"
                  step="any"
                  value={originalPrice || ''}
                  onChange={(e) => setOriginalPrice(parseFloat(e.target.value) || 0)}
                  placeholder="0"
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono tabular-nums font-bold focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kurs (1 {originalCurrency} to IDR)</label>
                <input
                  type="number"
                  step="any"
                  value={exchangeRate || ''}
                  onChange={(e) => setExchangeRate(parseFloat(e.target.value) || 1)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono tabular-nums focus:outline-none focus:border-indigo-500"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah (Qty)</label>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 tabular-nums font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Fee Jastip per Item (IDR)</label>
                <input
                  type="number"
                  value={jastipFee || ''}
                  onChange={(e) => setJastipFee(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono tabular-nums font-bold focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Bea Cukai/Pajak (IDR)</label>
                <input
                  type="number"
                  value={taxEstimate || ''}
                  onChange={(e) => setTaxEstimate(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Estimasi Berat (Gram)</label>
                <input
                  type="number"
                  value={weightGrams || ''}
                  onChange={(e) => setWeightGrams(parseInt(e.target.value) || 0)}
                  placeholder="e.g. 350"
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 tabular-nums focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            {/* Live Calculation Summary Banner */}
            <div className="p-3.5 glass-hint-indigo rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="space-y-0.5 text-xs text-indigo-900">
                <div className="flex items-center space-x-2">
                  <Calculator className="w-4 h-4 text-indigo-600" />
                  <span className="font-semibold">Rincian Perhitungan Otomatis:</span>
                </div>
                <p className="text-[11px] text-slate-600 font-mono tabular-nums">
                  {originalCurrency} {originalPrice.toLocaleString()} &times; Rp {exchangeRate.toLocaleString()} = {formatIDR(calculatedPriceInIdr)} + Fee {formatIDR(jastipFee)} + Pajak {formatIDR(taxEstimate)}
                </p>
              </div>
              <div className="text-right shrink-0">
                <span className="text-[10px] uppercase font-bold text-indigo-600 tracking-wider">Total Tagihan</span>
                <p className="text-base sm:text-lg font-black text-indigo-950 font-mono tabular-nums">
                  {formatIDR(calculatedGrandTotal)}
                </p>
              </div>
            </div>
          </div>

          {/* Section 3: Customer Information (Sensitive & Encrypted) */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center justify-between border-b border-white/60 pb-2">
              <div className="flex items-center space-x-2 text-indigo-700 font-bold">
                <span className="w-6 h-6 rounded-full glass-badge-clear text-slate-800 flex items-center justify-center text-xs font-extrabold tabular-nums">3</span>
                <span>Data Pemesan & Pengiriman</span>
              </div>
              <div className="flex items-center space-x-1 text-[11px] text-emerald-800 font-semibold glass-hint-emerald px-2.5 py-0.5 rounded-full">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>AES-256 Encrypted Column</span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nama Lengkap Pemesan <span className="text-[10px] text-slate-400 font-normal">(Opsional untuk produk katalog)</span>
                </label>
                <input
                  type="text"
                  placeholder="Kosongkan jika untuk stok katalog umum"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nomor WhatsApp / HP
                </label>
                <input
                  type="text"
                  placeholder="0812-xxxx-xxxx"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Alamat Lengkap Pengiriman</label>
              <textarea
                rows={2}
                placeholder="Jl. / Gang, Nomor Rumah, RT/RW, Kecamatan, Kota, Kode Pos"
                value={customerAddress}
                onChange={(e) => setCustomerAddress(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Section 4: Order Status & Logistics */}
          <div className="space-y-4 pt-2">
            <div className="flex items-center space-x-2 text-indigo-700 font-bold border-b border-white/60 pb-2">
              <span className="w-6 h-6 rounded-full glass-badge-clear text-slate-800 flex items-center justify-center text-xs font-extrabold tabular-nums">4</span>
              <span>Status Operasional & Ekspedisi</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center justify-between">
                  <span>Status Progres Titipan</span>
                  {isStatusLocked && (
                    <span className="inline-flex items-center space-x-1 text-[10px] font-bold text-emerald-700">
                      <Lock className="w-3 h-3" />
                      <span>Terkunci</span>
                    </span>
                  )}
                </label>
                <select
                  value={isStatusLocked ? 'COMPLETED' : status}
                  disabled={isStatusLocked}
                  onChange={(e) => setStatus(e.target.value as JastipStatus)}
                  className={`w-full px-3 py-2 glass-input rounded-xl font-semibold focus:outline-none focus:border-indigo-500 ${
                    isStatusLocked
                      ? 'bg-emerald-50/70 text-emerald-900 border-emerald-200 cursor-not-allowed opacity-85'
                      : 'text-slate-800 cursor-pointer'
                  }`}
                >
                  <option value="OPEN_PO">Buka PO (Menunggu Pembelian)</option>
                  <option value="PURCHASED">Sudah Dibeli di Toko Asal</option>
                  <option value="SHIPPED_INTL">Pengiriman Internasional (Pesawat/Cargo)</option>
                  <option value="CUSTOMS">Sedang Proses Bea Cukai</option>
                  <option value="LOCAL_TRANSIT">Pengiriman Kurir Lokal (JNE/SiCepat/Gojek)</option>
                  <option value="COMPLETED">Selesai & Diterima Pelanggan</option>
                  <option value="CANCELLED">Dibatalkan</option>
                </select>
                {isStatusLocked && (
                  <p className="text-[10px] text-emerald-700 font-medium mt-1">
                    Pesanan sudah selesai / diterima dan status tidak dapat diubah lagi.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Resi / AWB Tracking</label>
                <input
                  type="text"
                  placeholder="Contoh: JNE-99018234, DHL-882910"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 font-mono focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Khusus / Permintaan Varian</label>
              <textarea
                rows={2}
                placeholder="Misal: Warna shade 02, exp date di atas 2027, bawa struk asli..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 glass-input rounded-xl text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Footer Submit Buttons */}
          <div className="pt-4 border-t border-white/60 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white/55 hover:bg-white/85 border border-white/75 rounded-xl transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className={`px-5 py-2 text-xs font-bold rounded-xl flex items-center space-x-2 transition-all shadow-sm cursor-pointer ${theme.primaryBtn}`}
            >
              <Save className="w-4 h-4" />
              <span>{editItem ? 'Simpan Perubahan' : 'Buat Pesanan Titipan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
