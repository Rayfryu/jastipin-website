import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { 
  Search, 
  Edit3, 
  Trash2, 
  ExternalLink, 
  MapPin, 
  Building2, 
  Eye, 
  EyeOff, 
  LayoutGrid, 
  Table as TableIcon, 
  CheckCircle2, 
  Tag, 
  Truck, 
  RotateCcw, 
  Plane, 
  FileText, 
  Clock, 
  Package, 
  ShoppingBag, 
  Plus, 
  Minus, 
  Check, 
  X,
  LogIn,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  CheckSquare,
  Square
} from 'lucide-react';
import { JastipItem, JastipStatus, ProductCategory, ThemeType } from '../types/jastip';
import { formatIDR, maskPhoneNumber, maskAddress } from '../utils/security';
import { THEMES } from '../utils/themeConfig';
import { AnimatedFilterSelect } from './AnimatedFilterSelect';

interface JastipListProps {
  items: JastipItem[];
  currentTheme: ThemeType;
  onEdit: (item: JastipItem) => void;
  onDelete: (item: JastipItem) => void;
  onMultiDelete?: (items: JastipItem[]) => void;
  onOpenNew: () => void;
  isAdmin: boolean;
  currentUser: any;
  onOpenLogin: () => void;
  onBuyItem?: (item: JastipItem, quantity: number, notes: string) => void;
}

const STATUS_CONFIG: Record<JastipStatus, { label: string; badge: string; step: number }> = {
  OPEN_PO: { 
    label: 'Buka PO', 
    badge: 'bg-amber-50 text-amber-900 border-amber-300 font-bold',
    step: 1 
  },
  PURCHASED: { 
    label: 'Sudah Dibeli', 
    badge: 'bg-blue-50 text-blue-900 border-blue-300 font-bold',
    step: 2 
  },
  SHIPPED_INTL: { 
    label: 'Kirim Internasional', 
    badge: 'bg-indigo-50 text-indigo-900 border-indigo-300 font-bold',
    step: 3 
  },
  CUSTOMS: { 
    label: 'Proses Bea Cukai', 
    badge: 'bg-rose-50 text-rose-900 border-rose-300 font-bold',
    step: 4 
  },
  LOCAL_TRANSIT: { 
    label: 'Kurir Lokal', 
    badge: 'bg-teal-50 text-teal-900 border-teal-300 font-bold',
    step: 5 
  },
  COMPLETED: { 
    label: 'Selesai & Diterima', 
    badge: 'bg-emerald-50 text-emerald-900 border-emerald-300 font-bold',
    step: 6 
  },
  CANCELLED: { 
    label: 'Dibatalkan', 
    badge: 'bg-slate-100 text-slate-700 border-slate-300 font-bold',
    step: 0 
  },
};

export const JastipList: React.FC<JastipListProps> = ({
  items,
  currentTheme,
  onEdit,
  onDelete,
  onMultiDelete,
  onOpenNew,
  isAdmin,
  currentUser,
  onOpenLogin,
  onBuyItem,
}) => {
  const theme = THEMES[currentTheme];
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedCountry, setSelectedCountry] = useState<string>('ALL');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [showSensitiveData, setShowSensitiveData] = useState<boolean>(false);
  const [detailItem, setDetailItem] = useState<JastipItem | null>(null);

  // Multi-delete state
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);
  const [isMultiDeleteModalOpen, setIsMultiDeleteModalOpen] = useState<boolean>(false);

  // Pagination state (Admin)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(10);

  // Buy checkout modal state
  const [buyItem, setBuyItem] = useState<JastipItem | null>(null);
  const [buyQuantity, setBuyQuantity] = useState<number>(1);
  const [buyNotes, setBuyNotes] = useState<string>('');
  const [buySuccess, setBuySuccess] = useState<boolean>(false);

  // Reset transient state when switching accounts to enforce strict UI isolation
  useEffect(() => {
    setSelectedItemIds([]);
    setIsMultiDeleteModalOpen(false);
    setDetailItem(null);
    setBuyItem(null);
    setCurrentPage(1);
  }, [currentUser?.id, isAdmin]);

  // Reset page when search or filter changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, selectedCategory, selectedCountry]);

  // Clean selected items that no longer exist and jump to page 1 when new items are added
  const prevItemsCountRef = useRef<number>(items.length);
  useEffect(() => {
    const validIds = new Set(items.map(i => i.id));
    setSelectedItemIds(prev => prev.filter(id => validIds.has(id)));
    if (items.length > prevItemsCountRef.current) {
      setCurrentPage(1);
    }
    prevItemsCountRef.current = items.length;
  }, [items]);

  // Helper to normalize strings (remove emojis, lowercase, trim)
  const normalize = (str: string) => {
    return str
      .replace(/[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}]/gu, '')
      .toLowerCase()
      .trim();
  };

  // Filter items matching: Negara, Tipe Produk / Kategori, hingga Nama Produk
  const filteredItems = items.filter(item => {
    // 1. Text Search matching (Negara, Tipe Produk/Kategori, Nama Produk, Toko, Catatan)
    if (searchQuery.trim()) {
      const searchTerms = searchQuery
        .toLowerCase()
        .trim()
        .split(/\s+/)
        .filter(term => term.length > 0);

      // Concatenated searchable text for this item
      const itemSearchCorpus = [
        item.itemName,
        item.category,
        item.country,
        item.storeName,
        item.sellerName || '',
        item.notes || '',
        item.orderCode,
        isAdmin ? item.customerName : ''
      ].join(' ').toLowerCase();

      // Check that every term the user typed matches somewhere in the item's info
      const matchesAllTerms = searchTerms.every(term => itemSearchCorpus.includes(term));
      if (!matchesAllTerms) return false;
    }

    // 2. Category Dropdown Filter
    if (selectedCategory !== 'ALL' && item.category !== selectedCategory) {
      return false;
    }

    // 3. Country Dropdown Filter (matched without emojis)
    if (selectedCountry !== 'ALL') {
      const normItemCountry = normalize(item.country);
      const normSelectedCountry = normalize(selectedCountry);
      if (!normItemCountry.includes(normSelectedCountry)) {
        return false;
      }
    }

    return true;
  });

  // Pagination calculations
  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedItems = filteredItems.slice(startIndex, endIndex);

  // Admin sees paginated slice; buyers see entire filtered items
  const displayItems = isAdmin ? paginatedItems : filteredItems;

  // Selection helpers
  const isAllPageSelected = paginatedItems.length > 0 && paginatedItems.every(item => selectedItemIds.includes(item.id));
  const isAllFilteredSelected = filteredItems.length > 0 && filteredItems.every(item => selectedItemIds.includes(item.id));

  const toggleSelectAllPage = () => {
    if (isAllPageSelected) {
      const pageIds = new Set(paginatedItems.map(i => i.id));
      setSelectedItemIds(prev => prev.filter(id => !pageIds.has(id)));
    } else {
      const pageIds = paginatedItems.map(i => i.id);
      setSelectedItemIds(prev => Array.from(new Set([...prev, ...pageIds])));
    }
  };

  const toggleSelectAllFiltered = () => {
    if (isAllFilteredSelected) {
      setSelectedItemIds([]);
    } else {
      setSelectedItemIds(filteredItems.map(i => i.id));
    }
  };

  const toggleSelectItem = (id: string) => {
    setSelectedItemIds(prev => 
      prev.includes(id) ? prev.filter(itemId => itemId !== id) : [...prev, id]
    );
  };

  const handleExecuteMultiDelete = () => {
    const itemsToDelete = items.filter(item => selectedItemIds.includes(item.id));
    if (onMultiDelete) {
      onMultiDelete(itemsToDelete);
    } else {
      itemsToDelete.forEach(item => onDelete(item));
    }
    setSelectedItemIds([]);
    setIsMultiDeleteModalOpen(false);
  };

  const categories: ProductCategory[] = [
    'Photocard & POB',
    'Boneka & Plushie',
    'Gantungan Kunci & Keychain',
    'Blind Box & Pop Mart',
    'Acrylic Standee & Pin',
    'Binder & Sleeve PC',
    'Hobby & Collectibles',
    'Lainnya'
  ];

  const countries = ['Jepang', 'Korea Selatan', 'Singapura', 'Thailand', 'Amerika Serikat', 'Eropa'];

  const handleConfirmOrder = () => {
    if (!buyItem || buySuccess) return;
    const confirmedItem = buyItem;
    const confirmedQty = buyQuantity;
    const confirmedNotes = buyNotes;
    setBuySuccess(false);
    setBuyItem(null);
    if (onBuyItem) {
      onBuyItem(confirmedItem, confirmedQty, confirmedNotes);
    }
  };

  return (
    <div className="glass-surface rounded-3xl overflow-hidden">
      
      {/* 1. Integrated Search & Filter Bar (Hint Glass Blur) */}
      <div className="p-4 sm:p-5 border-b border-white/75 bg-white/40 backdrop-blur-xl">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari produk"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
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

          {/* Filters Row */}
          <div className="flex flex-wrap items-center gap-2">
            <AnimatedFilterSelect
              value={selectedCategory}
              onChange={setSelectedCategory}
              ariaLabel="Filter Kategori"
              icon={<Tag className="w-3.5 h-3.5" />}
              minMenuWidth={220}
              options={[
                { value: 'ALL', label: 'Semua Kategori' },
                ...categories.map((c) => ({ value: c, label: c })),
              ]}
            />

            <AnimatedFilterSelect
              value={selectedCountry}
              onChange={setSelectedCountry}
              ariaLabel="Filter Negara"
              icon={<MapPin className="w-3.5 h-3.5" />}
              minMenuWidth={190}
              options={[
                { value: 'ALL', label: 'Semua Negara' },
                ...countries.map((c) => ({ value: c, label: c })),
              ]}
            />

            {/* Admin Sensitive Data Toggle (Grid View Only) */}
            {isAdmin && viewMode === 'grid' && (
              <button
                onClick={() => setShowSensitiveData(!showSensitiveData)}
                title={showSensitiveData ? "Sembunyikan / Masking Data Pribadi" : "Buka Dekripsi Data Sensitif (AES-256)"}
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

            {/* View Mode Toggle (Admin Only) */}
            {isAdmin && (
              <div className="flex items-center bg-white/55 backdrop-blur-md p-0.5 rounded-xl border border-slate-200/80">
                <button
                  onClick={() => setViewMode('table')}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode === 'table' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Tampilan Tabel Admin"
                >
                  <TableIcon className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                    viewMode === 'grid' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                  title="Tampilan Kartu Admin"
                >
                  <LayoutGrid className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Counter and Filter Reset */}
        <div className="mt-3 flex items-center justify-between text-xs text-slate-600 pt-2.5 border-t border-slate-200/60 font-medium">
          <div className="tabular-nums">
            Menampilkan <span className="font-bold text-slate-900">{filteredItems.length}</span> {isAdmin ? 'pesanan titipan' : 'katalog barang titipan'}
          </div>
          {(selectedCategory !== 'ALL' || selectedCountry !== 'ALL' || searchQuery) && (
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedCountry('ALL');
                setSearchQuery('');
              }}
              className="text-slate-900 font-bold hover:underline flex items-center space-x-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset Filter</span>
            </button>
          )}
        </div>
      </div>

      {/* Multi-Delete Action Bar for Admin */}
      {isAdmin && selectedItemIds.length > 0 && (
        <div className="mx-4 sm:mx-5 my-3 p-3.5 bg-rose-500/[0.08] backdrop-blur-xl rounded-2xl border border-rose-200/80 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center space-x-3">
            <span className="w-8 h-8 rounded-full glass-badge-clear text-rose-700 border-rose-300/75 flex items-center justify-center font-black text-xs shrink-0 tabular-nums">
              {selectedItemIds.length}
            </span>
            <div>
              <p className="text-xs font-black text-slate-900 flex items-center space-x-1.5">
                <span>{selectedItemIds.length} Pesanan Ditandai</span>
                <span className="text-[10px] font-bold text-rose-700 bg-rose-100/80 px-2 py-0.5 rounded-md">
                  Multi-Select Aktif
                </span>
              </p>
              <p className="text-[11px] text-slate-600 font-medium">
                Pilih aksi massal untuk pesanan titipan yang dipilih
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto justify-end">
            {!isAllFilteredSelected && filteredItems.length > paginatedItems.length && (
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-700 glass-input hover:bg-white transition-colors cursor-pointer"
              >
                Pilih Semua Hasil ({filteredItems.length})
              </button>
            )}

            <button
              type="button"
              onClick={() => setSelectedItemIds([])}
              className="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 bg-white/75 hover:bg-white border border-white/80 transition-colors cursor-pointer"
            >
              Batal Pilih
            </button>

            <button
              type="button"
              onClick={() => setIsMultiDeleteModalOpen(true)}
              className="px-3.5 py-1.5 rounded-xl text-xs font-black text-white bg-rose-600 hover:bg-rose-700 shadow-sm shadow-rose-600/20 transition-all flex items-center space-x-1.5 cursor-pointer active:scale-[0.98]"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih ({selectedItemIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Content View */}
      <motion.div
        key={`${selectedCategory}-${selectedCountry}-${isAdmin ? viewMode : 'buyer'}-${filteredItems.length === 0 ? 'empty' : 'list'}`}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      >
      {filteredItems.length === 0 ? (
        <div className="p-12 text-center">
          <div className="w-14 h-14 glass-hint-indigo rounded-2xl flex items-center justify-center mx-auto text-indigo-600 mb-3">
            <Package className="w-6 h-6" />
          </div>
          <h3 className="text-base font-bold text-slate-900">
            {isAdmin && items.length === 0
              ? 'Katalog Toko Anda Masih Kosong'
              : 'Belum ada barang yang cocok'}
          </h3>
          <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
            {isAdmin && items.length === 0
              ? `Akun penjual ${currentUser?.fullName || ''} memiliki katalog pribadi yang terpisah dari akun penjual lain. Tambahkan barang pertama Anda untuk mulai berjualan.`
              : 'Gunakan filter di atas untuk menemukan barang dari negara atau kategori lain.'}
          </p>
          {isAdmin && (
            <button
              onClick={onOpenNew}
              className={`mt-4 inline-flex items-center space-x-2 px-4 py-2 rounded-xl text-xs font-bold cursor-pointer ${theme.primaryBtn}`}
            >
              <span>+ Tambah Barang Jualan</span>
            </button>
          )}
        </div>
      ) : !isAdmin ? (

        /* ========================================================================= */
        /* CONSUMER & GUEST STOREFRONT - HINT GLASS BLUR CARDS                       */
        /* ========================================================================= */
        <div className="p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filteredItems.map((item) => {
            return (
              <div 
                key={item.id}
                className="glass-card rounded-3xl transition-all duration-200 hover:-translate-y-0.5 overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Large Product Image Container */}
                  <div className="h-64 sm:h-72 w-full overflow-hidden bg-slate-100/70 relative">
                    {item.imageUrl ? (
                      <img 
                        src={item.imageUrl} 
                        alt={item.itemName} 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" 
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 bg-white/40">
                        <ShoppingBag className="w-12 h-12 text-slate-300" />
                        <span className="text-xs font-semibold mt-2">Katalog Jastip</span>
                      </div>
                    )}
                    
                    {/* Subtle contrast scrim + Hint Glass Overlays */}
                    <div className="absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-slate-950/20 to-transparent pointer-events-none" />
                    <div className="absolute top-3 left-3 bg-white/75 backdrop-blur-md px-2.5 py-1 rounded-xl text-[11px] font-bold text-slate-900 border border-white/80 shadow-xs flex items-center space-x-1">
                      <MapPin className="w-3 h-3 text-indigo-600" />
                      <span>{item.country}</span>
                    </div>

                    <div className="absolute top-3 right-3 bg-slate-950/60 backdrop-blur-md px-2.5 py-1 rounded-xl text-[10px] font-bold text-white border border-white/20 shadow-xs">
                      {item.category}
                    </div>
                  </div>

                  {/* Card Content: Item Name & Store */}
                  <div className="p-4 sm:p-5">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-600">
                      <p className="font-semibold flex items-center space-x-1 truncate">
                        <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                        <span className="truncate">{item.storeName}</span>
                      </p>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-lg glass-hint-indigo text-indigo-800 shrink-0">
                        {item.sellerName || 'Jastiper'}
                      </span>
                    </div>
                    
                    <h3 className="font-extrabold text-base text-slate-900 line-clamp-2 mt-1.5 leading-snug group-hover:text-indigo-950 transition-colors">
                      {item.itemName}
                    </h3>

                    {/* Price - Clear, Bold, and Tabular */}
                    <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-baseline justify-between">
                      <div>
                        <span className="text-[10px] font-bold text-slate-500 block">
                          Harga Jastip
                        </span>
                        <p className="text-xl font-black text-slate-900 tracking-tight tabular-nums">
                          {formatIDR(item.totalPriceIdr)}
                        </p>
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-slate-600 bg-white/70 px-2 py-1 rounded-lg border border-white/80 tabular-nums">
                        {item.originalCurrency} {item.originalPrice.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Action: Buy if logged in, Login if not logged in */}
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                  {currentUser ? (
                    <button
                      onClick={() => {
                        setBuyItem(item);
                        setBuyQuantity(1);
                        setBuyNotes('');
                      }}
                      className="w-full py-3 rounded-2xl text-xs font-extrabold bg-emerald-600/95 hover:bg-emerald-600 text-white shadow-[0_8px_20px_-6px_rgba(16,185,129,0.45),inset_0_1px_0_rgba(255,255,255,0.3)] backdrop-blur-md transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99]"
                    >
                      <ShoppingBag className="w-4 h-4" />
                      <span>Beli / Titip Sekarang</span>
                    </button>
                  ) : (
                    <button
                      onClick={onOpenLogin}
                      className="w-full py-3 rounded-2xl text-xs font-bold bg-slate-900/90 hover:bg-slate-950 text-white shadow-[0_8px_20px_-6px_rgba(15,23,42,0.35),inset_0_1px_0_rgba(255,255,255,0.2)] backdrop-blur-md transition-all flex items-center justify-center space-x-2 cursor-pointer active:scale-[0.99]"
                    >
                      <span>Masuk untuk Membeli</span>
                      <span>&rarr;</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

      ) : viewMode === 'table' ? (
        
        /* ========================================================================= */
        /* ADMIN TABLE VIEW - RINGKAS: BARANG TITIPAN, ASAL, HARGA BARANG, AKSI      */
        /* ========================================================================= */
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-white/50 backdrop-blur-md text-slate-700 uppercase tracking-wider font-extrabold border-b border-slate-200/70">
              <tr>
                <th className="py-3 px-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllPageSelected}
                    onChange={toggleSelectAllPage}
                    className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/20 cursor-pointer"
                    title={isAllPageSelected ? "Batal pilih semua di halaman ini" : "Pilih semua di halaman ini"}
                  />
                </th>
                <th className="py-3 px-4">Barang Titipan</th>
                <th className="py-3 px-4">Asal</th>
                <th className="py-3 px-4">Harga Barang</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/50 font-medium">
              {displayItems.map((item) => {
                const isSelected = selectedItemIds.includes(item.id);
                return (
                  <tr key={item.id} className={`transition-colors ${isSelected ? 'bg-indigo-500/[0.08] hover:bg-indigo-500/[0.12]' : 'hover:bg-white/60'}`}>
                    
                    {/* Checkbox */}
                    <td className="py-3.5 px-3 text-center">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectItem(item.id)}
                        className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/20 cursor-pointer"
                      />
                    </td>
                    
                    {/* Barang Titipan */}
                    <td className="py-3.5 px-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-200">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-slate-400 font-bold">
                              📦
                            </div>
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center space-x-2">
                            <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                              {item.orderCode}
                            </span>
                            <span className="font-bold text-slate-900 truncate">{item.itemName}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 flex items-center space-x-1 truncate">
                            <Building2 className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="truncate">{item.storeName}</span>
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Asal */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-bold text-slate-900 block">{item.country}</span>
                      <span className="text-[11px] text-slate-500">{item.category}</span>
                    </td>

                    {/* Harga Barang */}
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-bold text-slate-900 text-sm block tabular-nums">
                        {formatIDR(item.totalPriceIdr * item.quantity)}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                        {item.originalCurrency} {item.originalPrice.toLocaleString()}
                        {item.quantity > 1 ? ` × ${item.quantity} pcs` : ''}
                      </span>
                    </td>

                    {/* Aksi */}
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailItem(item)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
                          title="Lihat Detail Pesanan"
                        >
                          Detail
                        </button>
                        <button
                          type="button"
                          onClick={() => onEdit(item)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                          title="Edit Data Titipan"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDelete(item)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        
        /* ========================================================================= */
        /* ADMIN GRID VIEW                                                           */
        /* ========================================================================= */
        <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {displayItems.map((item) => {
            const isSelected = selectedItemIds.includes(item.id);
            return (
              <div 
                key={item.id}
                className={`glass-card rounded-2xl transition-all p-4 flex flex-col justify-between ${
                  isSelected 
                    ? 'ring-2 ring-indigo-500/35 bg-indigo-500/[0.06]' 
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => toggleSelectItem(item.id)}
                        className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900/20 cursor-pointer"
                        title={isSelected ? "Batal pilih pesanan ini" : "Pilih pesanan ini"}
                      />
                      <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded bg-white/80 text-slate-700 border border-slate-200/80">
                        {item.orderCode}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-start space-x-3">
                    <div className="w-14 h-14 rounded-xl overflow-hidden bg-white/70 shrink-0 border border-white/80">
                      {item.imageUrl ? (
                        <img src={item.imageUrl} alt={item.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-xl">
                          🛍️
                        </div>
                      )}
                    </div>
                    <div>
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2">
                        {item.itemName}
                      </h4>
                      <p className="text-[11px] text-slate-500 flex items-center space-x-1 mt-1">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>{item.country} &bull; {item.storeName}</span>
                      </p>
                    </div>
                  </div>

                  {/* Customer Preview */}
                  <div className="mt-3 p-2.5 rounded-xl bg-white/55 border border-white/80 text-xs">
                    <p className="font-bold text-slate-900">{item.customerName}</p>
                    <p className="text-[11px] text-slate-500 font-mono">
                      {showSensitiveData ? item.customerPhone : maskPhoneNumber(item.customerPhone)}
                    </p>
                  </div>

                  {/* Pricing Breakdown */}
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                    <div className="p-2 rounded-xl bg-white/55 border border-white/80">
                      <span className="text-[10px] text-slate-400 block font-semibold">Harga Asli</span>
                      <span className="font-mono font-bold text-slate-800 tabular-nums">
                        {item.originalCurrency} {item.originalPrice.toLocaleString()}
                      </span>
                    </div>
                    <div className="p-2 rounded-xl bg-white/55 border border-white/80">
                      <span className="text-[10px] text-slate-400 block font-semibold">Fee Jastip</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatIDR(item.jastipFee)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold">Total Bayar</span>
                    <p className="text-sm font-black text-slate-900 tabular-nums">
                      {formatIDR(item.totalPriceIdr * item.quantity)}
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5">
                    <button
                      onClick={() => setDetailItem(item)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-700 bg-white/75 hover:bg-white border border-white/85 transition-colors cursor-pointer"
                    >
                      Detail
                    </button>
                    <button
                      onClick={() => onEdit(item)}
                      className="p-1.5 rounded-xl text-slate-600 hover:bg-white bg-white/60 border border-white/85 cursor-pointer"
                      title="Edit"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => onDelete(item)}
                      className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50/80 bg-white/60 border border-white/85 cursor-pointer transition-colors"
                      title="Hapus"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
      </motion.div>

      {/* Pagination Bar (Admin View) */}
      {isAdmin && totalItems > 0 && (
        <div className="p-4 sm:p-5 border-t border-white/75 bg-white/45 backdrop-blur-xl flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Info & Page Size */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium tabular-nums">
            <div>
              Menampilkan <span className="font-extrabold text-slate-900">{totalItems === 0 ? 0 : startIndex + 1}</span> - <span className="font-extrabold text-slate-900">{endIndex}</span> dari <span className="font-extrabold text-slate-900">{totalItems}</span> pesanan
            </div>

            <div className="flex items-center space-x-1.5 pl-3 border-l border-slate-300/70">
              <span className="text-slate-500 font-semibold text-[11px]">Per halaman:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="px-2.5 py-1 glass-input rounded-lg text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-400 cursor-pointer"
              >
                <option value={5}>5</option>
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
              </select>
            </div>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center space-x-1">
              {/* Previous Button */}
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                disabled={safeCurrentPage === 1}
                className="px-3 py-1.5 rounded-xl text-xs font-bold glass-input text-slate-700 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sebelumnya</span>
              </button>

              {/* Numbered Page Buttons */}
              <div className="flex items-center space-x-1 px-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(page => {
                    if (totalPages <= 7) return true;
                    if (page === 1 || page === totalPages) return true;
                    if (Math.abs(page - safeCurrentPage) <= 1) return true;
                    return false;
                  })
                  .map((page, idx, arr) => {
                    const prevPage = arr[idx - 1];
                    const hasGap = prevPage && page - prevPage > 1;

                    return (
                      <React.Fragment key={page}>
                        {hasGap && (
                          <span className="px-1 text-slate-400 font-bold text-xs select-none">...</span>
                        )}
                        <button
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`w-8 h-8 rounded-full glass-badge-clear text-xs font-black transition-all cursor-pointer tabular-nums ${
                            safeCurrentPage === page
                              ? 'text-slate-950 border-indigo-400/80 ring-2 ring-indigo-500/20'
                              : 'text-slate-600 hover:text-slate-900 hover:bg-white/70'
                          }`}
                        >
                          {page}
                        </button>
                      </React.Fragment>
                    );
                  })}
              </div>

              {/* Next Button */}
              <button
                type="button"
                onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                disabled={safeCurrentPage === totalPages}
                className="px-3 py-1.5 rounded-xl text-xs font-bold glass-input text-slate-700 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed transition-colors flex items-center space-x-1 cursor-pointer"
              >
                <span className="hidden sm:inline">Selanjutnya</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Portaled Modals (rendered directly in document.body so backdrop-filter/transform ancestors don't trap fixed positioning) */}
      {(isMultiDeleteModalOpen || buyItem || (isAdmin && detailItem)) &&
        createPortal(
          <>
            {/* Multi-Delete Confirmation Modal */}
            {isMultiDeleteModalOpen && (
              <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4">
                <div className="glass-modal rounded-3xl max-w-lg w-full p-6 text-center my-auto animate-in fade-in zoom-in-95 duration-200">
                  <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-4 border border-rose-200">
                    <AlertTriangle className="w-7 h-7" />
                  </div>

                  <h3 className="text-lg font-black text-slate-900">
                    Hapus {selectedItemIds.length} Pesanan Sekaligus?
                  </h3>
                  <p className="text-xs text-slate-500 mt-2 max-w-sm mx-auto leading-relaxed">
                    Anda akan menghapus <strong className="text-slate-800">{selectedItemIds.length} pesanan titipan</strong> yang telah dipilih. Tindakan ini bersifat permanen dan data akan dihapus dari sistem.
                  </p>

                  {/* List preview of items to be deleted */}
                  <div className="mt-4 p-3 rounded-2xl bg-slate-50 border border-slate-200 max-h-48 overflow-y-auto text-left space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Daftar Barang Terpilih ({selectedItemIds.length}):
                    </span>
                    {items.filter(item => selectedItemIds.includes(item.id)).map(item => (
                      <div key={item.id} className="flex items-center justify-between text-xs py-1.5 px-2.5 rounded-xl bg-white border border-slate-200/70 shadow-2xs">
                        <div className="flex items-center space-x-2 truncate mr-2">
                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                            {item.orderCode}
                          </span>
                          <span className="font-bold text-slate-800 truncate">{item.itemName}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 shrink-0 font-medium">{item.customerName}</span>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setIsMultiDeleteModalOpen(false)}
                      className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                    >
                      Batalkan
                    </button>
                    <button
                      type="button"
                      onClick={handleExecuteMultiDelete}
                      className="px-5 py-2.5 text-xs font-black text-white bg-rose-600 hover:bg-rose-700 rounded-xl transition-all shadow-md shadow-rose-600/20 flex items-center space-x-2 cursor-pointer active:scale-[0.98]"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Ya, Hapus {selectedItemIds.length} Pesanan</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* 3. Instant Buy / Order Modal (For Logged In Users) */}
            {buyItem && (
              <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-3 sm:p-4">
                <div className="glass-modal rounded-3xl max-w-md w-full p-4 sm:p-5 relative my-auto overflow-hidden animate-in fade-in zoom-in-95 duration-200">
                  <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/95 to-transparent pointer-events-none" />
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/60">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl glass-hint-emerald text-emerald-800 flex items-center justify-center shrink-0">
                        <ShoppingBag className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-extrabold text-sm text-slate-900 leading-tight truncate">
                          Konfirmasi Titipan Belanja
                        </h3>
                        <p className="text-[11px] text-slate-500 truncate">
                          Pesan langsung dari jastiper terpercaya
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBuyItem(null)}
                      className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-white/70 rounded-xl transition-colors shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {buySuccess ? (
                    <div className="py-7 text-center space-y-2.5">
                      <div className="w-14 h-14 rounded-full glass-hint-emerald text-emerald-600 flex items-center justify-center mx-auto">
                        <Check className="w-7 h-7" />
                      </div>
                      <h4 className="text-base font-black text-slate-900">Pesanan Titipan Berhasil!</h4>
                      <p className="text-xs text-slate-600 max-w-xs mx-auto leading-relaxed">
                        Titipan Anda untuk <strong>{buyItem.itemName}</strong> telah diterima dan akan segera dibelikan oleh Jastiper.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-3.5 space-y-3 text-xs">
                      {/* Product Summary */}
                      <div className="flex items-center gap-3 p-2.5 bg-white/60 rounded-2xl border border-white/85">
                        <div className="w-14 h-14 rounded-xl overflow-hidden bg-white shrink-0 border border-white/90 shadow-2xs">
                          {buyItem.imageUrl ? (
                            <img src={buyItem.imageUrl} alt={buyItem.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-xl">
                              🛍️
                            </div>
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="inline-flex items-center max-w-full text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/85 border border-slate-200/70 text-slate-700 truncate">
                            <span className="truncate">{buyItem.country} &bull; {buyItem.storeName}</span>
                          </div>
                          <h4 className="font-extrabold text-slate-900 text-xs mt-1 line-clamp-2 leading-snug">
                            {buyItem.itemName}
                          </h4>
                          <p className="text-xs font-black text-slate-900 mt-0.5 tabular-nums">
                            {formatIDR(buyItem.totalPriceIdr)}{' '}
                            <span className="text-[10px] font-medium text-slate-500">/ barang</span>
                          </p>
                        </div>
                      </div>

                      {/* Unified Quantity & Buyer Info Card */}
                      <div className="bg-white/60 rounded-2xl border border-white/85 divide-y divide-slate-200/60">
                        <div className="flex items-center justify-between px-3 py-2.5">
                          <span className="font-bold text-slate-800 text-xs">Jumlah Titipan</span>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => setBuyQuantity(Math.max(1, buyQuantity - 1))}
                              className="w-7 h-7 rounded-lg glass-input flex items-center justify-center text-slate-700 hover:bg-white font-bold transition-colors cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="font-extrabold text-sm text-slate-900 w-6 text-center tabular-nums">
                              {buyQuantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => setBuyQuantity(buyQuantity + 1)}
                              className="w-7 h-7 rounded-lg glass-input flex items-center justify-center text-slate-700 hover:bg-white font-bold transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="px-3 py-2.5 space-y-1.5">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-500 shrink-0">Nama Pemesan</span>
                            <span className="font-bold text-slate-900 truncate">{currentUser?.fullName}</span>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-slate-500 shrink-0">Email Kontak</span>
                            <span className="font-mono text-[11px] text-slate-700 truncate">{currentUser?.email}</span>
                          </div>
                        </div>
                      </div>

                      {/* Notes Input */}
                      <div>
                        <label className="block text-slate-700 font-bold mb-1">
                          Catatan Khusus <span className="font-normal text-slate-400">(opsional)</span>
                        </label>
                        <textarea
                          rows={2}
                          value={buyNotes}
                          onChange={(e) => setBuyNotes(e.target.value)}
                          placeholder="Contoh: Varian warna, ukuran, atau keterangan lainnya."
                          className="w-full px-3 py-2 text-xs glass-input rounded-xl focus:outline-none focus:border-indigo-500 resize-none"
                        />
                      </div>

                      {/* Total Payment Bar */}
                      <div className="p-3 bg-slate-950/90 backdrop-blur-xl border border-white/15 text-white rounded-2xl flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Total Estimasi
                          </span>
                          <span className="text-base sm:text-lg font-black text-emerald-400 tracking-tight tabular-nums block truncate">
                            {formatIDR(buyItem.totalPriceIdr * buyQuantity)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={handleConfirmOrder}
                          className="px-4 py-2.5 bg-emerald-500 hover:bg-emerald-400 active:scale-[0.98] text-slate-950 font-black rounded-xl text-xs transition-all shadow-xs cursor-pointer flex items-center gap-1.5 shrink-0"
                        >
                          <Check className="w-4 h-4" />
                          <span>Lanjut Pembayaran</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. Sleek Order Detail Modal (Admin Only) */}
            {isAdmin && detailItem && (
              <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/55 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
                <div className="glass-modal rounded-3xl max-w-lg w-full p-6 relative my-auto overflow-hidden">
                  <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/95 to-transparent pointer-events-none" />
                  <div className="flex items-center justify-between pb-3 border-b border-white/60">
                    <div className="flex items-center space-x-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-lg bg-white/70 text-slate-800 border border-white/80">
                        {detailItem.orderCode}
                      </span>
                      <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-lg border backdrop-blur-md ${STATUS_CONFIG[detailItem.status].badge}`}>
                        {STATUS_CONFIG[detailItem.status].label}
                      </span>
                    </div>
                    <button
                      onClick={() => setDetailItem(null)}
                      className="p-1.5 text-slate-500 hover:text-slate-800 bg-white/50 hover:bg-white/80 border border-white/75 rounded-xl cursor-pointer transition-colors"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="mt-4 space-y-4 text-xs">
                    <div className="flex items-start space-x-3">
                      <div className="w-16 h-16 rounded-xl overflow-hidden bg-white/60 shrink-0 border border-white/80 shadow-xs">
                        {detailItem.imageUrl ? (
                          <img src={detailItem.imageUrl} alt={detailItem.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-2xl">
                            🛍️
                          </div>
                        )}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900 text-sm">{detailItem.itemName}</h3>
                        <p className="text-slate-600 mt-0.5">{detailItem.country} &bull; {detailItem.storeName}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Kategori: {detailItem.category}</p>
                      </div>
                    </div>

                    {/* Delivery Timeline / Tracking */}
                    <div className="p-3.5 glass-hint-indigo rounded-2xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-800 text-xs flex items-center space-x-1.5">
                          <Truck className="w-4 h-4 text-indigo-600" />
                          <span>Status Ekspedisi & Pengiriman</span>
                        </span>
                        {detailItem.trackingNumber && (
                          <span className="font-mono text-[11px] font-bold text-indigo-800">
                            AWB: {detailItem.trackingNumber}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 px-1 text-[10px] text-slate-500 font-bold">
                        <span className="text-emerald-700">1. PO</span>
                        <span>&rarr;</span>
                        <span className={STATUS_CONFIG[detailItem.status].step >= 2 ? "text-emerald-700" : ""}>2. Dibeli</span>
                        <span>&rarr;</span>
                        <span className={STATUS_CONFIG[detailItem.status].step >= 3 ? "text-emerald-700" : ""}>3. Pesawat</span>
                        <span>&rarr;</span>
                        <span className={STATUS_CONFIG[detailItem.status].step >= 4 ? "text-emerald-700" : ""}>4. Bea Cukai</span>
                        <span>&rarr;</span>
                        <span className={STATUS_CONFIG[detailItem.status].step >= 5 ? "text-emerald-700" : ""}>5. Kurir</span>
                        <span>&rarr;</span>
                        <span className={STATUS_CONFIG[detailItem.status].step >= 6 ? "text-emerald-700" : ""}>6. Sampai</span>
                      </div>
                    </div>

                    {/* Price Calculation Card */}
                    <div className="p-3.5 bg-slate-950/90 backdrop-blur-xl border border-white/15 text-white rounded-2xl space-y-1.5 shadow-lg">
                      <div className="flex justify-between text-slate-300 text-[11px]">
                        <span>Harga Asli:</span>
                        <span className="font-mono tabular-nums">{detailItem.originalCurrency} {detailItem.originalPrice.toLocaleString()} &times; {detailItem.quantity}</span>
                      </div>
                      <div className="flex justify-between text-slate-300 text-[11px]">
                        <span>Konversi Kurs ({detailItem.exchangeRate.toLocaleString()} IDR):</span>
                        <span className="font-mono tabular-nums">{formatIDR(detailItem.priceInIdr * detailItem.quantity)}</span>
                      </div>
                      <div className="flex justify-between text-slate-300 text-[11px]">
                        <span>Fee Jastip:</span>
                        <span className="font-mono tabular-nums text-emerald-300">+{formatIDR(detailItem.jastipFee * detailItem.quantity)}</span>
                      </div>
                      {detailItem.taxEstimate > 0 && (
                        <div className="flex justify-between text-slate-300 text-[11px]">
                          <span>Pajak / Bea Cukai:</span>
                          <span className="font-mono tabular-nums">+{formatIDR(detailItem.taxEstimate)}</span>
                        </div>
                      )}
                      <div className="pt-2 border-t border-slate-700/80 flex justify-between items-baseline font-bold">
                        <span className="text-xs uppercase text-slate-200">Total Pembayaran:</span>
                        <span className="text-base text-emerald-400 font-mono tabular-nums font-black">
                          {formatIDR(detailItem.totalPriceIdr * detailItem.quantity)}
                        </span>
                      </div>
                    </div>

                    {/* Notes */}
                    {detailItem.notes && (
                      <div className="p-3 bg-white/55 backdrop-blur-md rounded-xl border border-white/80 text-xs">
                        <span className="font-bold text-slate-700 block mb-0.5">Catatan Pemesan:</span>
                        <p className="text-slate-600">{detailItem.notes}</p>
                      </div>
                    )}
                  </div>

                  <div className="mt-5 flex justify-end">
                    <button
                      onClick={() => setDetailItem(null)}
                      className="px-4 py-2 bg-slate-900/95 text-white font-bold text-xs rounded-xl hover:bg-slate-800 border border-white/15 transition-colors cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>,
          document.body
        )}

    </div>
  );
};
