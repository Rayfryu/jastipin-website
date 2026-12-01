import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { 
  ShoppingBag, 
  FileSpreadsheet, 
  PlusCircle, 
  Key, 
  Server, 
  ShieldCheck, 
  ArrowRight,
  CheckCircle2,
  Database,
  Truck,
  User,
  ExternalLink,
  ChevronRight,
  Info,
  Package,
  Plane,
  Clock,
  MapPin,
  Store,
  Lock
} from 'lucide-react';

import { JastipItem, JastipStatus, PaymentMethod, ThemeType, UserAuth } from './types/jastip';
import { INITIAL_JASTIP_ITEMS } from './data/mockData';
import { THEMES } from './utils/themeConfig';
import { exportJastipToExcel } from './utils/excelExport';
import { generateMockJWT } from './utils/security';

import { Navbar } from './components/Navbar';
import { StatsOverview } from './components/StatsOverview';
import { JastipList } from './components/JastipList';
import { JastipModal } from './components/JastipModal';
import { DeleteConfirmModal } from './components/DeleteConfirmModal';
import { QuickCalculatorModal } from './components/QuickCalculatorModal';
import { LoginModal } from './components/LoginModal';
import { BackendDocsModal } from './components/BackendDocsModal';
import { AuthView } from './components/AuthView';
import { EditProfileModal } from './components/EditProfileModal';
import { OrderHistoryView } from './components/OrderHistoryView';
import { PaymentView, getEffectivePaymentStatus } from './components/PaymentView';
import { AnimatedFilterSelect } from './components/AnimatedFilterSelect';
import { updateRegisteredUserProfile } from './utils/userAccounts';
import doodlePattern from './assets/images/whatsapp_shopping_doodle_1790864554429.jpg';

const initialSellerById = new Map(
  INITIAL_JASTIP_ITEMS.map((item) => [
    item.id,
    {
      sellerId: item.sellerId,
      sellerEmail: item.sellerEmail,
      sellerName: item.sellerName,
    },
  ])
);

const hydrateItemSeller = (item: JastipItem): JastipItem => {
  if (item.sellerId && item.sellerEmail) {
    return item;
  }
  const initialSeller = initialSellerById.get(item.id);
  if (initialSeller) {
    return {
      ...item,
      sellerId: item.sellerId || initialSeller.sellerId,
      sellerEmail: item.sellerEmail || initialSeller.sellerEmail,
      sellerName: item.sellerName || initialSeller.sellerName,
    };
  }
  return {
    ...item,
    sellerId: item.sellerId || 'usr-seller-01',
    sellerEmail: item.sellerEmail || 'admin.jastiper@jastipgo.id',
    sellerName: item.sellerName || 'Arya Pratama',
  };
};

const isUnclaimedCatalogItem = (item: JastipItem): boolean => {
  return (
    item.customerName.trim().toLowerCase() === 'open katalog po' &&
    !item.customerEmail &&
    !item.userId
  );
};

const isSameCatalogProduct = (a: JastipItem, b: JastipItem): boolean => {
  if (a.id === b.id) return true;
  if (a.sourceItemId && a.sourceItemId === b.id) return true;
  if (b.sourceItemId && b.sourceItemId === a.id) return true;
  return (
    a.itemName.trim().toLowerCase() === b.itemName.trim().toLowerCase() &&
    (a.sellerId || '') === (b.sellerId || '')
  );
};

const isSameBuyerIdentity = (order: JastipItem, user: Pick<UserAuth, 'id' | 'email'>): boolean => {
  if (order.customerEmail && user.email) {
    return order.customerEmail.toLowerCase().trim() === user.email.toLowerCase().trim();
  }
  if (order.userId && user.id) {
    return order.userId === user.id;
  }
  return false;
};

const LOGISTICS_STATUS_OPTIONS: { value: JastipStatus; label: string; dotClass: string }[] = [
  { value: 'OPEN_PO', label: 'Open PO', dotClass: 'bg-amber-500 shadow-[0_0_0_3px_rgba(245,158,11,0.18)]' },
  { value: 'PURCHASED', label: 'Dibeli di Toko', dotClass: 'bg-blue-500 shadow-[0_0_0_3px_rgba(59,130,246,0.18)]' },
  { value: 'SHIPPED_INTL', label: 'Pengiriman Luar Negeri', dotClass: 'bg-indigo-500 shadow-[0_0_0_3px_rgba(99,102,241,0.18)]' },
  { value: 'CUSTOMS', label: 'Bea Cukai Bandara', dotClass: 'bg-rose-500 shadow-[0_0_0_3px_rgba(244,63,94,0.18)]' },
  { value: 'LOCAL_TRANSIT', label: 'Kurir Lokal', dotClass: 'bg-teal-500 shadow-[0_0_0_3px_rgba(20,184,166,0.18)]' },
  { value: 'COMPLETED', label: 'Selesai Diterima', dotClass: 'bg-emerald-500 shadow-[0_0_0_3px_rgba(16,185,129,0.18)]' },
];

const LOGISTICS_STATUS_TRIGGER_STYLES: Partial<Record<JastipStatus, string>> = {
  OPEN_PO: 'bg-amber-50/90 hover:bg-amber-100/80 border border-amber-300/85 text-amber-950 shadow-2xs',
  PURCHASED: 'bg-blue-50/90 hover:bg-blue-100/80 border border-blue-300/85 text-blue-950 shadow-2xs',
  SHIPPED_INTL: 'bg-indigo-50/90 hover:bg-indigo-100/80 border border-indigo-300/85 text-indigo-950 shadow-2xs',
  CUSTOMS: 'bg-rose-50/90 hover:bg-rose-100/80 border border-rose-300/85 text-rose-950 shadow-2xs',
  LOCAL_TRANSIT: 'bg-teal-50/90 hover:bg-teal-100/80 border border-teal-300/85 text-teal-950 shadow-2xs',
  COMPLETED: 'bg-emerald-50/90 border border-emerald-300/85 text-emerald-950 shadow-2xs',
};

const deduplicateJastipItems = (rawItems: JastipItem[]): JastipItem[] => {
  // 1. If an unclaimed 'Open Katalog PO' item already has a buyer order for the same product,
  // merge it so the seller doesn't see both 'Open Katalog PO' and the buyer order.
  const buyerOrders = rawItems.filter(i => i.isBuyerOrder);
  const claimedOpenIds = new Set<string>();
  const promotedOrderIds = new Set<string>();

  for (const openItem of rawItems) {
    if (!isUnclaimedCatalogItem(openItem)) continue;
    const matchingOrder = buyerOrders.find(order => isSameCatalogProduct(order, openItem));
    if (matchingOrder) {
      claimedOpenIds.add(openItem.id);
      promotedOrderIds.add(matchingOrder.id);
    }
  }

  const withoutStaleOpen = rawItems
    .filter(item => !claimedOpenIds.has(item.id))
    .map(item => (promotedOrderIds.has(item.id) ? { ...item, isBuyerOrder: false } : item));

  // 2. Deduplicate repeated active orders by the exact same buyer for the same product
  const result: JastipItem[] = [];
  for (const item of withoutStaleOpen) {
    const isActive = item.status !== 'COMPLETED' && item.status !== 'CANCELLED';
    if (isActive && (item.customerEmail || item.userId)) {
      const existingIdx = result.findIndex(existing => {
        const existingActive = existing.status !== 'COMPLETED' && existing.status !== 'CANCELLED';
        if (!existingActive) return false;
        const sameBuyer =
          (item.customerEmail && existing.customerEmail &&
            item.customerEmail.toLowerCase().trim() === existing.customerEmail.toLowerCase().trim()) ||
          (item.userId && existing.userId && item.userId === existing.userId);
        return Boolean(sameBuyer && isSameCatalogProduct(existing, item));
      });

      if (existingIdx !== -1) {
        const existing = result[existingIdx];
        result[existingIdx] = {
          ...existing,
          isBuyerOrder: existing.isBuyerOrder && item.isBuyerOrder,
        };
        continue;
      }
    }
    result.push(item);
  }

  return result;
};

export default function App() {
  // Persistence for items (with automatic seller ownership hydration & deduplication)
  const [items, setItems] = useState<JastipItem[]>(() => {
    try {
      const saved = localStorage.getItem('jastipgo_items_v3');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return deduplicateJastipItems(parsed.map(hydrateItemSeller));
        }
      }
    } catch (e) {
      console.error(e);
    }
    return INITIAL_JASTIP_ITEMS;
  });

  // Theme selection state
  const [currentTheme, setCurrentTheme] = useState<ThemeType>(() => {
    try {
      const saved = localStorage.getItem('jastipgo_theme');
      if (saved && THEMES[saved as ThemeType]) return saved as ThemeType;
    } catch (e) {
      console.error(e);
    }
    return 'minimal-clean';
  });

  // User auth state: starts null so user sees the login form on initial load
  const [currentUser, setCurrentUser] = useState<UserAuth | null>(null);

  // UI state: defaults to 'orders' so visitors view the catalog first
  const [activeTab, setActiveTab] = useState<'orders' | 'history' | 'payment' | 'tracking' | 'auth'>('orders');
  const [pendingPaymentOrderId, setPendingPaymentOrderId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editItem, setEditItem] = useState<JastipItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<JastipItem | null>(null);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isBackendDocsOpen, setIsBackendDocsOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('jastipgo_items_v3', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('jastipgo_theme', currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('jastipgo_auth', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('jastipgo_auth');
    }
  }, [currentUser]);

  // Isolated personal orders for current user (Strict isolation: User A cannot see User B's orders)
  const userPersonalOrders = items.filter(item => {
    if (!currentUser) return false;
    if (item.customerEmail && currentUser.email) {
      return item.customerEmail.toLowerCase().trim() === currentUser.email.toLowerCase().trim();
    }
    if (item.userId && currentUser.id) {
      return item.userId === currentUser.id;
    }
    if (item.customerName && currentUser.fullName) {
      return item.customerName.toLowerCase().trim() === currentUser.fullName.toLowerCase().trim();
    }
    return false;
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const isAdmin = currentUser?.role === 'admin_jastiper';
  const [adminUserFilter, setAdminUserFilter] = useState<string>('ALL');

  // Strict per-seller ownership check: Seller A cannot view or modify Seller B's items
  const isItemOwnedBySeller = (item: JastipItem, user: UserAuth | null): boolean => {
    if (!user || user.role !== 'admin_jastiper') return false;
    if (item.sellerId && user.id) {
      return item.sellerId === user.id;
    }
    if (item.sellerEmail && user.email) {
      return item.sellerEmail.toLowerCase().trim() === user.email.toLowerCase().trim();
    }
    return false;
  };

  const sellerScopedItems = isAdmin
    ? items.filter(item => isItemOwnedBySeller(item, currentUser))
    : [];

  const storefrontItems = items.filter(item => !item.isBuyerOrder);
  const visibleCatalogItems = isAdmin ? sellerScopedItems : storefrontItems;

  useEffect(() => {
    setAdminUserFilter('ALL');
  }, [currentUser?.id]);

  // CRUD Handlers (Enforced Seller Ownership Guards)
  const handleSaveItem = (itemToSave: JastipItem) => {
    if (!currentUser || !isAdmin) {
      showToast('Akses ditolak: hanya akun penjual yang dapat mengelola katalog.');
      return;
    }

    if (editItem) {
      if (!isItemOwnedBySeller(editItem, currentUser)) {
        showToast('Akses ditolak: barang ini milik penjual lain.');
        setEditItem(null);
        return;
      }
      const securedUpdate: JastipItem = {
        ...itemToSave,
        status: editItem.status === 'COMPLETED' ? 'COMPLETED' : itemToSave.status,
        sellerId: editItem.sellerId || currentUser.id,
        sellerEmail: editItem.sellerEmail || currentUser.email,
        sellerName: editItem.sellerName || currentUser.fullName,
      };
      setItems(prev => prev.map(item => item.id === securedUpdate.id ? securedUpdate : item));
      showToast(`Pesanan ${securedUpdate.orderCode} berhasil diperbarui.`);
    } else {
      const itemWithSeller: JastipItem = {
        ...itemToSave,
        customerName: itemToSave.customerName || 'Open Katalog PO',
        sellerId: currentUser.id,
        sellerEmail: currentUser.email,
        sellerName: currentUser.fullName,
      };
      setItems(prev => [itemWithSeller, ...prev]);
      showToast(`Barang ${itemToSave.orderCode} berhasil ditambahkan ke katalog Anda.`);
    }
    setEditItem(null);
  };

  const handleConfirmDelete = () => {
    if (deleteItem) {
      if (!isItemOwnedBySeller(deleteItem, currentUser)) {
        showToast('Akses ditolak: Anda tidak dapat menghapus barang milik penjual lain.');
        setDeleteItem(null);
        return;
      }
      setItems(prev => prev.filter(item => item.id !== deleteItem.id));
      showToast(`Pesanan ${deleteItem.orderCode} telah dihapus.`);
      setDeleteItem(null);
    }
  };

  const handleMultiDelete = (itemsToDelete: JastipItem[]) => {
    const ownedIds = itemsToDelete
      .filter(item => isItemOwnedBySeller(item, currentUser))
      .map(i => i.id);

    if (ownedIds.length === 0) {
      showToast('Akses ditolak: tidak ada barang milik Anda yang dipilih.');
      return;
    }

    setItems(prev => prev.filter(item => !ownedIds.includes(item.id)));
    showToast(`${ownedIds.length} pesanan titipan berhasil dihapus.`);
  };

  const handleStatusChange = (id: string, newStatus: JastipStatus) => {
    const target = items.find(item => item.id === id);
    if (!target || !isItemOwnedBySeller(target, currentUser)) {
      showToast('Akses ditolak: Anda tidak dapat mengubah status barang penjual lain.');
      return;
    }
    if (target.status === 'COMPLETED') {
      showToast('Status pesanan yang sudah selesai atau diterima tidak dapat diubah lagi.');
      return;
    }
    setItems(prev => prev.map(item => {
      if (item.id === id) {
        return { ...item, status: newStatus, updatedAt: new Date().toISOString() };
      }
      return item;
    }));
    showToast(`Status titipan diperbarui ke ${newStatus}.`);
  };

  const handleExportExcel = async () => {
    if (!isAdmin) return;
    await exportJastipToExcel(sellerScopedItems, `Laporan_JastipGo_${currentUser?.username || 'seller'}_${new Date().toISOString().slice(0, 10)}.xlsx`);
    showToast('File laporan Excel (.xlsx) katalog Anda berhasil di-export!');
  };

  const handleBuyItem = (item: JastipItem, quantity: number, notes: string) => {
    if (!currentUser) {
      setActiveTab('auth');
      showToast('Silakan masuk akun terlebih dahulu agar pesanan terhubung ke estimasi pribadi Anda.');
      return;
    }

    const trimmedNotes = notes.trim();
    const resolvedPhone =
      currentUser.phoneNumber ||
      (item.customerPhone && item.customerPhone !== '-' ? item.customerPhone : '0812-9876-5432');
    const resolvedAddress =
      currentUser.address ||
      (item.customerAddress && item.customerAddress !== '-' ? item.customerAddress : 'Alamat Pemesan Terdaftar, Indonesia');

    // 1. Prevent double order if this buyer already has an active order for the same item
    const existingActiveOrder = items.find(
      existing =>
        existing.status !== 'COMPLETED' &&
        existing.status !== 'CANCELLED' &&
        isSameBuyerIdentity(existing, currentUser) &&
        isSameCatalogProduct(existing, item)
    );

    if (existingActiveOrder) {
      const updatedQty = existingActiveOrder.quantity + quantity;
      const existingPayStatus = getEffectivePaymentStatus(existingActiveOrder);
      setItems(prev =>
        prev.map(o =>
          o.id === existingActiveOrder.id
            ? {
                ...o,
                quantity: updatedQty,
                notes: trimmedNotes || o.notes,
                paymentStatus: existingPayStatus === 'PAID' ? 'UNPAID' : existingPayStatus,
                paymentCode: o.paymentCode || `INV-${o.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`,
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
      setPendingPaymentOrderId(existingActiveOrder.id);
      showToast(`Pesanan "${item.itemName}" diperbarui menjadi ${updatedQty} pcs. Silakan lanjutkan pembayaran.`);
      setActiveTab('payment');
      return;
    }

    // 2. If the seller just created this item as an unclaimed "Open Katalog PO",
    // assign this buyer directly to that item instead of creating a duplicate row.
    if (isUnclaimedCatalogItem(item)) {
      const invoiceCode = `INV-${item.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`;
      setItems(prev =>
        prev.map(o =>
          o.id === item.id
            ? {
                ...o,
                customerName: currentUser.fullName,
                customerEmail: currentUser.email,
                userId: currentUser.id,
                customerPhone: resolvedPhone,
                customerAddress: resolvedAddress,
                isBuyerOrder: false,
                quantity,
                notes: trimmedNotes || o.notes,
                paymentStatus: 'UNPAID',
                paymentCode: invoiceCode,
                status: 'OPEN_PO',
                updatedAt: new Date().toISOString(),
              }
            : o
        )
      );
      setPendingPaymentOrderId(item.id);
      showToast(`Pesanan "${item.itemName}" (${quantity} pcs) dibuat. Silakan selesaikan pembayaran.`);
      setActiveTab('payment');
      return;
    }

    // 3. Otherwise, another buyer ordered a catalog item that already belongs to someone else
    const newId = `jst-${Date.now()}`;
    const newOrderCode = `PO-2026-${Math.floor(100 + Math.random() * 900)}`;
    const newOrder: JastipItem = {
      ...item,
      id: newId,
      orderCode: newOrderCode,
      customerName: currentUser.fullName,
      customerEmail: currentUser.email,
      userId: currentUser.id,
      customerPhone: resolvedPhone,
      customerAddress: resolvedAddress,
      sellerId: item.sellerId,
      sellerEmail: item.sellerEmail,
      sellerName: item.sellerName,
      isBuyerOrder: true,
      sourceItemId: item.id,
      quantity: quantity,
      notes: trimmedNotes || item.notes,
      paymentStatus: 'UNPAID',
      paymentCode: `INV-${newOrderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`,
      paymentMethod: undefined,
      paymentMethodLabel: undefined,
      paymentProofNote: undefined,
      paidAt: undefined,
      status: 'OPEN_PO',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setItems(prev => [newOrder, ...prev]);
    setPendingPaymentOrderId(newId);
    showToast(`Pesanan "${item.itemName}" (${quantity} pcs) dibuat. Silakan selesaikan pembayaran.`);
    setActiveTab('payment');
  };

  const handleSubmitPayment = (
    orderId: string,
    method: PaymentMethod,
    methodLabel: string,
    proofNote: string
  ) => {
    if (!currentUser) return;
    const nowIso = new Date().toISOString();
    setItems(prev =>
      prev.map(item =>
        item.id === orderId
          ? {
              ...item,
              paymentStatus: 'WAITING_VERIFICATION',
              paymentMethod: method,
              paymentMethodLabel: methodLabel,
              paymentCode:
                item.paymentCode ||
                `INV-${item.orderCode.replace(/[^A-Z0-9]/gi, '').slice(-6)}`,
              paymentProofNote: proofNote,
              paidAt: nowIso,
              updatedAt: nowIso,
            }
          : item
      )
    );
    showToast('Konfirmasi pembayaran terkirim! Menunggu verifikasi dari penjual.');
  };

  const handleVerifyPayment = (orderId: string, decision: 'PAID' | 'UNPAID') => {
    const target = items.find(i => i.id === orderId);
    if (!target || !isItemOwnedBySeller(target, currentUser)) {
      showToast('Akses ditolak: Anda hanya bisa memverifikasi pembayaran toko Anda.');
      return;
    }
    const nowIso = new Date().toISOString();
    setItems(prev =>
      prev.map(item =>
        item.id === orderId
          ? {
              ...item,
              paymentStatus: decision,
              paidAt: decision === 'PAID' ? item.paidAt || nowIso : undefined,
              updatedAt: nowIso,
            }
          : item
      )
    );
    showToast(
      decision === 'PAID'
        ? `Pembayaran ${target.orderCode} berhasil diverifikasi LUNAS.`
        : `Pembayaran ${target.orderCode} ditolak dan dikembalikan ke status Belum Bayar.`
    );
  };

  const handleApplyCalculator = (calc: {
    currency: 'JPY' | 'KRW' | 'SGD' | 'THB' | 'USD' | 'EUR' | 'AUD';
    originalPrice: number;
    exchangeRate: number;
    fee: number;
    tax: number;
  }) => {
    setEditItem({
      id: `jst-${Date.now()}`,
      orderCode: `JTP-${Math.floor(100 + Math.random() * 900)}`,
      itemName: '',
      category: 'Photocard & POB',
      country: calc.currency === 'JPY' ? 'Jepang 🇯🇵' : calc.currency === 'KRW' ? 'Korea Selatan 🇰🇷' : calc.currency === 'SGD' ? 'Singapura 🇸🇬' : calc.currency === 'THB' ? 'Thailand 🇹🇭' : 'Amerika Serikat 🇺🇸',
      storeName: '',
      originalCurrency: calc.currency,
      originalPrice: calc.originalPrice,
      exchangeRate: calc.exchangeRate,
      priceInIdr: Math.round(calc.originalPrice * calc.exchangeRate),
      jastipFee: calc.fee,
      taxEstimate: calc.tax,
      totalPriceIdr: Math.round(calc.originalPrice * calc.exchangeRate) + calc.fee + calc.tax,
      quantity: 1,
      customerName: '',
      customerPhone: '',
      customerAddress: '',
      sellerId: currentUser?.id,
      sellerEmail: currentUser?.email,
      sellerName: currentUser?.fullName,
      status: 'OPEN_PO',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    setIsModalOpen(true);
  };

  const handleUpdateProfile = (updatedUser: UserAuth, newPassword?: string) => {
    const oldEmail = currentUser?.email || updatedUser.email;
    updateRegisteredUserProfile(updatedUser.id, oldEmail, {
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      phone: updatedUser.phoneNumber,
      newPassword,
    });
    setCurrentUser(updatedUser);
    // Update matching customer orders and seller items
    setItems(prev => prev.map(item => {
      let nextItem = item;
      if ((item.userId && item.userId === updatedUser.id) || (item.customerEmail && item.customerEmail === oldEmail)) {
        nextItem = {
          ...nextItem,
          customerName: updatedUser.fullName,
          customerEmail: updatedUser.email,
          customerPhone: updatedUser.phoneNumber || nextItem.customerPhone,
          customerAddress: updatedUser.address || nextItem.customerAddress,
        };
      }
      if (updatedUser.role === 'admin_jastiper' && ((item.sellerId && item.sellerId === updatedUser.id) || (item.sellerEmail && item.sellerEmail === oldEmail))) {
        nextItem = {
          ...nextItem,
          sellerName: updatedUser.fullName,
          sellerEmail: updatedUser.email,
        };
      }
      return nextItem;
    }));
    showToast(`Profil ${updatedUser.fullName} berhasil diperbarui!`);
    setIsEditProfileOpen(false);
  };

  const theme = THEMES[currentTheme];

  return (
    <div className="min-h-screen bg-[#eef1f5] relative flex flex-col font-sans text-slate-900 transition-colors duration-200 antialiased overflow-x-clip">
      {/* Main Background matching Login Page: Doodle Wallpaper + Ambient Hint Glass Orbs + Radial Vignette */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden bg-[#eef1f5]" aria-hidden="true">
        {/* Ambient Hint Glass Color Orbs so frosted surfaces refract soft depth */}
        <div className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full bg-indigo-400/22 blur-[100px]" />
        <div className="absolute top-1/3 -right-24 w-[380px] h-[380px] rounded-full bg-purple-400/18 blur-[100px]" />
        <div className="absolute -bottom-24 left-1/3 w-[360px] h-[360px] rounded-full bg-emerald-300/16 blur-[95px]" />

        {/* WhatsApp-Style Scattered Doodle Wallpaper (Subtle & Transparent) */}
        <div
          className="absolute inset-0 opacity-[0.08] mix-blend-multiply"
          style={{
            backgroundImage: `url(${doodlePattern})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '280px 280px',
          }}
        />

        {/* Radial Vignette & Soft Ambient Glow */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(238,241,245,0.65)_85%)]" />
      </div>
      
      {/* Toast Alert */}
      {toastMessage && (
        <div
          className={`fixed right-4 sm:right-5 z-50 flex items-center space-x-2 px-4 py-3 bg-slate-950/80 backdrop-blur-2xl backdrop-saturate-150 text-white text-xs font-bold rounded-2xl shadow-[0_18px_40px_-10px_rgba(15,23,42,0.45),inset_0_1px_0_rgba(255,255,255,0.2)] border border-white/20 animate-in fade-in slide-in-from-bottom-2 ${
            activeTab !== 'auth' && currentUser ? 'bottom-24 md:bottom-5' : 'bottom-5'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Ultra-Clean Navigation Bar */}
      <Navbar
        currentTheme={currentTheme}
        onSelectTheme={setCurrentTheme}
        currentUser={currentUser}
        onOpenLoginModal={() => setActiveTab('auth')}
        onLogout={() => {
          setCurrentUser(null);
          setActiveTab('auth');
          showToast('Anda telah keluar dari akun. Kembali ke tampilan awal.');
        }}
        onOpenNewModal={() => {
          setEditItem(null);
          setIsModalOpen(true);
        }}
        onExportExcel={handleExportExcel}
        onOpenCalculator={() => setIsCalculatorOpen(true)}
        onOpenEditProfile={() => setIsEditProfileOpen(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userOrderCount={userPersonalOrders.length}
        orderHistoryCount={
          isAdmin
            ? sellerScopedItems.filter(
                (i) => i.customerName.trim().toLowerCase() !== 'open katalog po' || Boolean(i.customerEmail) || Boolean(i.userId)
              ).length
            : userPersonalOrders.length
        }
        paymentPendingCount={
          isAdmin
            ? sellerScopedItems.filter(
                (i) =>
                  (i.customerName.trim().toLowerCase() !== 'open katalog po' || Boolean(i.customerEmail) || Boolean(i.userId)) &&
                  getEffectivePaymentStatus(i) === 'WAITING_VERIFICATION'
              ).length
            : userPersonalOrders.filter(
                (i) => getEffectivePaymentStatus(i) === 'UNPAID'
              ).length
        }
      />

      {/* Conditional View: Auth View vs Dashboard View */}
      {activeTab === 'auth' ? (
        <main className="flex-1 w-full relative z-10">
          <AuthView
            currentTheme={currentTheme}
            onLoginSuccess={(user) => {
              setCurrentUser(user);
              setActiveTab('orders');
              showToast(`Selamat datang, ${user.fullName}! Berhasil masuk sebagai ${user.role === 'admin_jastiper' ? 'Admin Jastiper' : 'Pengguna'}.`);
            }}
            onContinueAsGuest={() => {
              setActiveTab('orders');
              showToast('Menampilkan katalog titipan publik.');
            }}
          />
        </main>
      ) : (
        <>
          {/* Hero Header: Floating Hint Glass Showcase - Khusus Tampilan Penjual */}
          {currentUser && isAdmin && (
            <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-5 sm:pt-6 pb-1">
              <div className="relative overflow-hidden rounded-[28px] p-6 sm:p-7 bg-white/62 backdrop-blur-2xl backdrop-saturate-180 border border-white/85 shadow-[0_18px_45px_-15px_rgba(79,70,229,0.16),inset_0_1.5px_2px_rgba(255,255,255,0.95)] transition-all duration-200">
                {/* Soft Hint Glass Color Tints */}
                <div className="absolute -top-24 -left-12 w-96 h-56 bg-gradient-to-br from-indigo-400/25 via-purple-400/15 to-pink-400/15 rounded-full blur-3xl pointer-events-none" />
                <div className="absolute -bottom-24 -right-12 w-96 h-56 bg-gradient-to-tl from-teal-400/25 via-emerald-400/15 to-cyan-400/15 rounded-full blur-3xl pointer-events-none" />
                
                {/* Specular Top Light Rim */}
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none" />

                <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div>
                    <div key={`header-${activeTab}`} className="animate-tab-fade">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 mb-1.5">
                        <span className="text-[11px] font-bold px-3 py-1 rounded-xl glass-hint-amber text-amber-900 flex items-center space-x-1.5 whitespace-nowrap">
                          <Store className="w-3.5 h-3.5 text-amber-700" />
                          <span>Panel Penjual</span>
                        </span>
                        
                        <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
                          {activeTab === 'tracking'
                            ? 'Pelacakan Logistik & Kurir'
                            : activeTab === 'history'
                              ? 'Riwayat Pemesanan Toko'
                              : activeTab === 'payment'
                                ? 'Pembayaran & Verifikasi Toko'
                                : 'Katalog Kelola Pesanan'}
                        </h1>

                        <span className="text-[11px] font-extrabold px-3 py-1 rounded-xl bg-white/75 border border-white/90 text-slate-700 backdrop-blur-xl tabular-nums whitespace-nowrap">
                          {sellerScopedItems.length} Barang Milik Anda
                        </span>

                        <span className="text-[11px] font-extrabold px-3 py-1 rounded-xl glass-hint-indigo text-indigo-900 whitespace-nowrap">
                          Toko: {currentUser.fullName}
                        </span>
                      </div>
                      
                      <p className="text-xs text-slate-500 font-medium max-w-2xl leading-relaxed">
                        {activeTab === 'tracking' 
                          ? 'Kontrol status kurir internasional, nomor resi pengiriman, dan tahapan bea cukai khusus katalog Anda.' 
                          : activeTab === 'history'
                            ? 'Pantau pesanan pembeli yang masuk, catatan khusus, dan rincian transaksi toko Anda.'
                            : activeTab === 'payment'
                              ? 'Verifikasi bukti transfer pembeli, pantau status tagihan lunas, dan kelola transaksi toko secara terstruktur.'
                              : 'Katalog pribadi terisolasi — hanya barang dan pesanan dari akun penjual Anda yang dapat diakses di sini.'}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons (Liquid Glass Styled) */}
                  <div className="flex items-center space-x-2.5 shrink-0">
                    <button
                      onClick={() => {
                        setEditItem(null);
                        setIsModalOpen(true);
                      }}
                      className="group relative overflow-hidden px-5 py-2.5 rounded-2xl text-xs font-black tracking-wide text-emerald-950 bg-gradient-to-r from-emerald-500/25 via-teal-500/20 to-emerald-500/30 hover:from-emerald-500/35 hover:via-teal-500/30 hover:to-emerald-500/40 active:scale-[0.97] border border-emerald-400/60 hover:border-emerald-500/70 backdrop-blur-2xl transition-all duration-300 flex items-center space-x-2 shadow-[0_10px_25px_-5px_rgba(16,185,129,0.3),0_0_15px_rgba(52,211,153,0.25),inset_0_1.5px_1.5px_rgba(255,255,255,0.85)] cursor-pointer"
                    >
                      <span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none" />
                      <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />
                      <PlusCircle className="w-4 h-4 text-emerald-800 drop-shadow-[0_0_6px_rgba(52,211,153,0.6)] group-hover:rotate-90 transition-transform duration-300 relative z-10" />
                      <span className="relative z-10 drop-shadow-xs">Buat Titip Baru</span>
                    </button>

                    <button
                      onClick={handleExportExcel}
                      className="group relative overflow-hidden px-4.5 py-2.5 rounded-2xl text-xs font-black text-slate-800 bg-white/75 hover:bg-white/95 border border-white/90 hover:border-white backdrop-blur-2xl transition-all shadow-[0_8px_20px_-4px_rgba(0,0,0,0.06),inset_0_1.5px_1.5px_rgba(255,255,255,1)] flex items-center space-x-2 cursor-pointer active:scale-[0.98]"
                    >
                      <span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none" />
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                      <span>Unduh Excel</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Main Body */}
          <main className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full">
            {/* Metrics Strip (Hanya diperuntukan bagi Admin Jastiper, tersembunyi untuk Pengguna & sebelum login) */}
            {currentUser && isAdmin && (
              <StatsOverview items={sellerScopedItems} isAdmin={isAdmin} />
            )}

            {/* Dynamic View: All Orders vs Tracking Focus with Smooth Fade-In Transition */}
            <div key={`view-${activeTab}`} className="animate-tab-fade">
              {activeTab === 'orders' ? (
                <JastipList
                  items={visibleCatalogItems}
                  currentTheme={currentTheme}
                  onEdit={(item) => {
                    if (!isItemOwnedBySeller(item, currentUser)) {
                      showToast('Akses ditolak: Anda hanya bisa mengedit barang milik toko Anda.');
                      return;
                    }
                    setEditItem(item);
                    setIsModalOpen(true);
                  }}
                  onDelete={(item) => {
                    if (!isItemOwnedBySeller(item, currentUser)) {
                      showToast('Akses ditolak: Anda hanya bisa menghapus barang milik toko Anda.');
                      return;
                    }
                    setDeleteItem(item);
                  }}
                  onMultiDelete={handleMultiDelete}
                  onOpenNew={() => {
                    setEditItem(null);
                    setIsModalOpen(true);
                  }}
                  isAdmin={isAdmin}
                  currentUser={currentUser}
                  onOpenLogin={() => setActiveTab('auth')}
                  onBuyItem={handleBuyItem}
                />
              ) : activeTab === 'history' ? (
                currentUser ? (
                  <OrderHistoryView
                    isAdmin={isAdmin}
                    currentUser={currentUser}
                    items={isAdmin ? sellerScopedItems : userPersonalOrders}
                    onGoToCatalog={() => setActiveTab('orders')}
                    onGoToTracking={() => setActiveTab('tracking')}
                  />
                ) : (
                  <div className="glass-surface rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
                    <div className="w-16 h-16 rounded-2xl glass-hint-indigo text-indigo-600 flex items-center justify-center mx-auto mb-4">
                      <ShieldCheck className="w-8 h-8" />
                    </div>
                    <h3 className="font-black text-xl text-slate-900">Riwayat Pemesanan Terproteksi</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                      Silakan masuk ke akun Anda terlebih dahulu untuk melihat riwayat pemesanan pribadi atau toko.
                    </p>
                    <button
                      onClick={() => setActiveTab('auth')}
                      className="mt-6 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-950/90 hover:bg-slate-900 transition-all shadow-md cursor-pointer inline-flex items-center space-x-2"
                    >
                      <User className="w-4 h-4 text-indigo-300" />
                      <span>Masuk ke Akun Anda</span>
                    </button>
                  </div>
                )
              ) : activeTab === 'payment' ? (
                currentUser ? (
                  <PaymentView
                    isAdmin={isAdmin}
                    currentUser={currentUser}
                    items={isAdmin ? sellerScopedItems : userPersonalOrders}
                    initialSelectedOrderId={pendingPaymentOrderId}
                    onClearInitialSelected={() => setPendingPaymentOrderId(null)}
                    onSubmitPayment={handleSubmitPayment}
                    onVerifyPayment={handleVerifyPayment}
                    onGoToCatalog={() => setActiveTab('orders')}
                    onGoToTracking={() => setActiveTab('tracking')}
                  />
                ) : (
                  <div className="glass-surface rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
                    <div className="w-16 h-16 rounded-2xl glass-hint-indigo text-indigo-600 flex items-center justify-center mx-auto mb-4">
                      <ShieldCheck className="w-8 h-8" />
                    </div>
                    <h3 className="font-black text-xl text-slate-900">Menu Pembayaran Terproteksi</h3>
                    <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                      Silakan masuk ke akun Anda terlebih dahulu untuk mengelola pembayaran dan tagihan pesanan.
                    </p>
                    <button
                      onClick={() => setActiveTab('auth')}
                      className="mt-6 px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-950/90 hover:bg-slate-900 transition-all shadow-md cursor-pointer inline-flex items-center space-x-2"
                    >
                      <User className="w-4 h-4 text-indigo-300" />
                      <span>Masuk ke Akun Anda</span>
                    </button>
                  </div>
                )
              ) : (
                /* TRACKING FOCUS TAB (Strict Per-User Estimation Isolation) */
                <div className="space-y-6">
                  {/* Case 1: Unauthenticated Guest - Privacy Gate */}
                  {!currentUser ? (
                    <div className="glass-surface rounded-3xl p-8 sm:p-12 text-center max-w-2xl mx-auto">
                      <div className="w-16 h-16 rounded-2xl glass-hint-indigo text-indigo-600 flex items-center justify-center mx-auto mb-4">
                        <ShieldCheck className="w-8 h-8" />
                      </div>
                      <span className="text-[11px] font-bold px-3 py-1 rounded-xl glass-hint-indigo text-indigo-800 inline-block mb-2">
                        Privasi Estimasi Terproteksi
                      </span>
                      <h3 className="font-black text-xl text-slate-900">Estimasi Kedatangan Privat</h3>
                      <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                        Setiap pengguna memiliki ruang estimasi kedatangan tersendiri. Pengguna lain <strong>tidak dapat melihat</strong> estimasi maupun barang titipan milik Anda.
                      </p>
                      
                      <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                        <button
                          onClick={() => setActiveTab('auth')}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-950/90 hover:bg-slate-900 backdrop-blur-md transition-all shadow-md cursor-pointer flex items-center justify-center space-x-2"
                        >
                          <User className="w-4 h-4 text-indigo-300" />
                          <span>Masuk ke Akun Anda</span>
                        </button>
                        <button
                          onClick={() => setActiveTab('orders')}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold text-slate-700 glass-input hover:bg-white/90 transition-colors cursor-pointer"
                        >
                          Lihat Katalog Titipan
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Top Header Card */}
                      <div className="glass-surface rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                              isAdmin 
                                ? 'glass-hint-amber text-amber-800' 
                                : 'glass-hint-emerald text-emerald-800'
                            }`}>
                              {isAdmin ? 'Logistik Toko Terisolasi' : 'Estimasi Pribadi Terisolasi'}
                            </span>
                            <span className="text-xs text-slate-500 font-mono">&bull; Real-Time Tracking</span>
                          </div>
                          <h3 className="font-black text-lg text-slate-900 mt-1">
                            {isAdmin ? `Manajemen Ekspedisi Toko: ${currentUser.fullName}` : 'Estimasi Kedatangan Titipan Saya'}
                          </h3>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {isAdmin 
                              ? 'Daftar paket titipan dan barang jualan khusus milik akun penjual Anda (terisolasi dari penjual lain).' 
                              : `Ruang estimasi khusus untuk akun: ${currentUser.fullName} (${currentUser.email}).`}
                          </p>
                        </div>

                        <div className="flex items-center space-x-2">
                          <button
                            onClick={() => setActiveTab('orders')}
                            className="px-4 py-2 rounded-xl text-xs font-bold text-slate-700 glass-input hover:bg-white/90 transition-colors shrink-0 flex items-center space-x-1.5 cursor-pointer self-start sm:self-auto whitespace-nowrap"
                          >
                            <span>Lihat Katalog</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* BUYER PERSONAL ESTIMATION VIEW */}
                      {!isAdmin ? (
                        <div className="space-y-4">
                          {/* Privacy Protection Indicator Banner */}
                          <div className="glass-hint-emerald rounded-2xl p-4 flex items-start space-x-3 text-emerald-950">
                            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0 mt-0.5">
                              <ShieldCheck className="w-4 h-4 text-emerald-700" />
                            </div>
                            <div className="text-xs">
                              <p className="font-black text-emerald-900">Ruang Estimasi Privat & Terisolasi</p>
                              <p className="text-emerald-800/90 mt-0.5 leading-relaxed">
                                Data estimasi ini eksklusif milik akun <strong>{currentUser.fullName}</strong>. Pengguna lain <strong>tidak dapat melihat</strong> pesanan, resi, maupun estimasi Anda.
                              </p>
                            </div>
                          </div>

                          {userPersonalOrders.length === 0 ? (
                            <div className="glass-surface rounded-3xl p-10 text-center">
                              <div className="w-16 h-16 rounded-2xl glass-hint-indigo text-indigo-600 flex items-center justify-center mx-auto mb-4">
                                <Package className="w-8 h-8" />
                              </div>
                              <h4 className="font-black text-base text-slate-900">Belum Ada Titipan Aktif untuk {currentUser.fullName}</h4>
                              <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 leading-relaxed">
                                Karena setiap pengguna memiliki estimasi masing-masing, Anda belum memiliki riwayat estimasi aktif. Silakan pilih barang di <strong>Katalog</strong> untuk mulai menitip.
                              </p>
                              <button
                                onClick={() => setActiveTab('orders')}
                                className="mt-5 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all inline-flex items-center space-x-2 shadow-md cursor-pointer"
                              >
                                <ShoppingBag className="w-4 h-4" />
                                <span>Pilih Barang di Katalog Titipan</span>
                              </button>
                            </div>
                          ) : (
                            <div className="space-y-4">
                              {userPersonalOrders.map((order) => {
                                const isPurchased = order.status !== 'OPEN_PO';
                                const isTransit = ['SHIPPED_INTL', 'CUSTOMS', 'LOCAL_TRANSIT', 'COMPLETED'].includes(order.status);
                                const isCustoms = ['CUSTOMS', 'LOCAL_TRANSIT', 'COMPLETED'].includes(order.status);
                                const isCompleted = order.status === 'COMPLETED';

                                return (
                                  <div key={order.id} className="glass-card rounded-3xl p-5 sm:p-6 transition-all duration-200">
                                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/60">
                                      <div className="flex items-start space-x-3.5">
                                        <div className="w-14 h-14 rounded-2xl bg-white/75 border border-white/80 shrink-0 overflow-hidden flex items-center justify-center font-bold text-2xl">
                                          {order.imageUrl ? (
                                            <img src={order.imageUrl} alt={order.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                          ) : (
                                            '📦'
                                          )}
                                        </div>
                                        <div>
                                          <div className="flex items-center space-x-2">
                                            <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/80 border border-slate-200/70 text-slate-700">
                                              {order.orderCode}
                                            </span>
                                            <span className="text-[11px] font-semibold text-slate-500">
                                              {order.country} &bull; Toko: {order.storeName || 'Official Store'}
                                            </span>
                                          </div>
                                          <h4 className="font-black text-sm text-slate-900 mt-0.5">{order.itemName}</h4>
                                          <p className="text-xs font-semibold text-slate-600 mt-0.5 tabular-nums">
                                            Total: <strong className="text-slate-900 font-bold">{(order.totalPriceIdr * order.quantity).toLocaleString('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })}</strong> ({order.quantity} pcs)
                                          </p>
                                        </div>
                                      </div>

                                      {/* Estimasi Kedatangan Card (Personal) */}
                                      <div className="flex items-center space-x-3 glass-hint-emerald px-4 py-2.5 rounded-2xl self-start lg:self-auto">
                                        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                                          <Clock className="w-4 h-4" />
                                        </div>
                                        <div>
                                          <span className="text-[10px] font-bold text-emerald-800 block">
                                            Estimasi Kedatangan Pribadi
                                          </span>
                                          <span className="text-xs font-bold text-emerald-950 font-mono">
                                            {isCompleted ? 'Barang Sudah Diterima' : (order.status === 'LOCAL_TRANSIT' ? 'Hari Ini / Besok (Kurir Lokal)' : (order.status === 'CUSTOMS' ? '2 - 3 Hari Kerja' : '3 - 5 Hari Kerja (14 Okt 2026)'))}
                                          </span>
                                        </div>
                                      </div>
                                    </div>

                                    {/* Step Progress Bar */}
                                    <div className="mt-4 pt-2">
                                      <div className="grid grid-cols-4 gap-2 text-center">
                                        <div className="flex flex-col items-center">
                                          <div className={`w-7 h-7 rounded-full glass-badge-clear flex items-center justify-center text-xs font-extrabold tabular-nums transition-all ${
                                            isPurchased ? 'text-emerald-700 border-emerald-400/70' : 'text-slate-500'
                                          }`}>
                                            ✓
                                          </div>
                                          <span className="text-[10px] font-bold text-slate-800 mt-1.5">Toko Asal</span>
                                          <span className="text-[9px] text-slate-400">Barang Diterima</span>
                                        </div>

                                        <div className="flex flex-col items-center">
                                          <div className={`w-7 h-7 rounded-full glass-badge-clear flex items-center justify-center text-xs font-extrabold tabular-nums transition-all ${
                                            isTransit ? 'text-emerald-700 border-emerald-400/70' : (isPurchased ? 'text-indigo-700 border-indigo-400/75 ring-2 ring-indigo-400/20 animate-pulse' : 'text-slate-500')
                                          }`}>
                                            {isTransit ? '✓' : '2'}
                                          </div>
                                          <span className="text-[10px] font-bold text-slate-800 mt-1.5">Gudang Logistik</span>
                                          <span className="text-[9px] text-slate-400">Siap Terbang</span>
                                        </div>

                                        <div className="flex flex-col items-center">
                                          <div className={`w-7 h-7 rounded-full glass-badge-clear flex items-center justify-center text-xs font-extrabold tabular-nums transition-all ${
                                            isCustoms ? 'text-emerald-700 border-emerald-400/70' : (isTransit ? 'text-indigo-700 border-indigo-400/75 ring-2 ring-indigo-400/20 animate-pulse' : 'text-slate-500')
                                          }`}>
                                            {isCustoms ? '✓' : '3'}
                                          </div>
                                          <span className="text-[10px] font-bold text-slate-800 mt-1.5">Bea Cukai</span>
                                          <span className="text-[9px] text-slate-400">Bandara Soetta</span>
                                        </div>

                                        <div className="flex flex-col items-center">
                                          <div className={`w-7 h-7 rounded-full glass-badge-clear flex items-center justify-center text-xs font-extrabold tabular-nums transition-all ${
                                            isCompleted ? 'text-emerald-700 border-emerald-400/70' : (isCustoms ? 'text-indigo-700 border-indigo-400/75 ring-2 ring-indigo-400/20 animate-pulse' : 'text-slate-500')
                                          }`}>
                                            {isCompleted ? '✓' : '4'}
                                          </div>
                                          <span className="text-[10px] font-bold text-slate-800 mt-1.5">Kurir Lokal</span>
                                          <span className="text-[9px] text-slate-400">Antar ke Rumah</span>
                                        </div>
                                      </div>

                                      {/* Progress Track Line */}
                                      <div className="w-full bg-slate-100 h-1.5 rounded-full mt-3 overflow-hidden">
                                        <div 
                                          className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                                          style={{
                                            width: isCompleted ? '100%' : (isCustoms ? '75%' : (isTransit ? '50%' : '25%'))
                                          }}
                                        />
                                      </div>
                                    </div>

                                    {/* Airway Bill & Details */}
                                    <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                                      <div className="flex items-center space-x-2 font-mono text-[11px] text-slate-700">
                                        <Truck className="w-3.5 h-3.5 text-slate-400" />
                                        <span>Ekspedisi: <strong>DHL / EMS Global</strong></span>
                                        <span>&bull;</span>
                                        <span>No. Resi: <strong className="text-indigo-600 select-all">{order.trackingNumber || `EMS-JP${order.id.slice(-6).toUpperCase()}`}</strong></span>
                                      </div>

                                      <button
                                        onClick={() => showToast(`Nomor resi ${order.trackingNumber || `EMS-JP${order.id.slice(-6).toUpperCase()}`} telah disalin.`)}
                                        className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline cursor-pointer"
                                      >
                                        Salin Nomor Resi
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ) : (
                        /* SELLER-ISOLATED LOGISTICS VIEW */
                        <div className="glass-surface rounded-3xl p-6 space-y-4">
                          {/* Filter by Customer for current Seller */}
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/60">
                            <div>
                              <p className="font-bold text-xs text-slate-800">Filter Berdasarkan Akun Pemesan:</p>
                              <p className="text-[11px] text-slate-500">Menampilkan paket khusus dari katalog toko {currentUser.fullName}.</p>
                            </div>
                            <AnimatedFilterSelect
                              value={adminUserFilter}
                              onChange={setAdminUserFilter}
                              ariaLabel="Filter Berdasarkan Pemesan"
                              icon={<User className="w-3.5 h-3.5" />}
                              minMenuWidth={230}
                              options={[
                                { value: 'ALL', label: `Semua Pemesan (${sellerScopedItems.length} Paket)` },
                                ...Array.from(new Set(sellerScopedItems.map((i) => i.customerName))).map((name) => ({
                                  value: name,
                                  label: `Pesanan: ${name}`,
                                })),
                              ]}
                            />
                          </div>

                          {sellerScopedItems.length === 0 ? (
                            <div className="py-10 text-center">
                              <p className="text-sm font-bold text-slate-800">Belum ada paket logistik di katalog Anda.</p>
                              <p className="text-xs text-slate-500 mt-1">Tambahkan barang jualan di tab Katalog untuk mulai mengelola pengiriman.</p>
                            </div>
                          ) : (
                            <motion.div
                              key={adminUserFilter}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                              className="divide-y divide-slate-200/60"
                            >
                              {sellerScopedItems
                                .filter(item => adminUserFilter === 'ALL' || item.customerName === adminUserFilter)
                                .map((item) => (
                                  <div key={item.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
                                    <div className="flex items-start space-x-3.5">
                                      <div className="w-12 h-12 rounded-xl bg-white/75 shrink-0 border border-white/80 flex items-center justify-center font-bold text-lg overflow-hidden">
                                        {item.imageUrl ? (
                                          <img src={item.imageUrl} alt={item.itemName} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                                        ) : (
                                          '📦'
                                        )}
                                      </div>
                                      <div>
                                        <div className="flex items-center space-x-2">
                                          <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 border border-slate-200/70 text-slate-700">
                                            {item.orderCode}
                                          </span>
                                          <span className="text-xs font-bold text-slate-900">{item.itemName}</span>
                                        </div>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                          Pemesan: <strong className="text-slate-800">{item.customerName}</strong> ({item.customerEmail || 'buyer@jastip.id'}) &bull; Asal: {item.country}
                                        </p>
                                        <p className="text-[11px] font-mono font-bold text-slate-700 mt-0.5">
                                          Resi: {item.trackingNumber || `EMS-JP${item.id.slice(-6).toUpperCase()}`}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center space-x-3 shrink-0">
                                      {item.status === 'COMPLETED' ? (
                                        <span
                                          title="Pesanan sudah selesai / diterima dan status terkunci"
                                          className="inline-flex items-center justify-center space-x-1.5 text-xs font-bold px-3.5 py-2 rounded-xl bg-emerald-50/95 text-emerald-800 border border-emerald-200/90 shadow-2xs select-none min-w-[185px]"
                                        >
                                          <Lock className="w-3.5 h-3.5 text-emerald-600" />
                                          <span>Selesai Diterima</span>
                                        </span>
                                      ) : (
                                        <AnimatedFilterSelect
                                          value={item.status}
                                          onChange={(val) => handleStatusChange(item.id, val as JastipStatus)}
                                          ariaLabel={`Ubah status logistik ${item.itemName}`}
                                          minMenuWidth={220}
                                          className="min-w-[185px] px-3.5 py-2 backdrop-blur-md"
                                          triggerClassName={
                                            LOGISTICS_STATUS_TRIGGER_STYLES[item.status] ||
                                            'glass-input hover:bg-white/90 text-slate-800'
                                          }
                                          options={LOGISTICS_STATUS_OPTIONS}
                                        />
                                      )}
                                    </div>
                                  </div>
                                ))}
                            </motion.div>
                          )}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>
          </main>
        </>
      )}

      {/* 5. Minimalist Frosted Glass Footer */}
      <footer
        className={`relative z-10 border-t border-white/80 bg-white/55 backdrop-blur-xl pt-6 text-xs text-slate-600 ${
          activeTab !== 'auth' && currentUser ? 'pb-28 md:pb-6' : 'pb-6'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="font-medium">
            &copy; 2026 <strong>JastipIn</strong> &bull; International Personal Shopper & Logistics Platform
          </p>
          <div className="flex items-center space-x-3 font-semibold text-slate-600">
            <span>Tema: {theme.name}</span>
            <span>&bull;</span>
            <button
              onClick={() => setIsBackendDocsOpen(true)}
              className="text-slate-900 hover:underline font-bold cursor-pointer"
            >
              Dokumentasi Go & Docker
            </button>
          </div>
        </div>
      </footer>

      {/* MODALS */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={() => setIsLoginModalOpen(false)}
        onSuccess={(user) => {
          setCurrentUser(user);
          showToast(`Berhasil masuk sebagai ${user.fullName} (${user.role === 'admin_jastiper' ? 'Admin' : 'Pengguna'})`);
        }}
      />

      <JastipModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditItem(null);
        }}
        onSave={handleSaveItem}
        editItem={editItem}
        currentTheme={currentTheme}
        currentUser={currentUser}
      />

      <DeleteConfirmModal
        isOpen={!!deleteItem}
        item={deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleConfirmDelete}
      />

      <QuickCalculatorModal
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
        onApplyToNew={handleApplyCalculator}
      />

      <BackendDocsModal
        isOpen={isBackendDocsOpen}
        onClose={() => setIsBackendDocsOpen(false)}
      />

      <EditProfileModal
        isOpen={isEditProfileOpen}
        onClose={() => setIsEditProfileOpen(false)}
        currentUser={currentUser}
        onUpdateProfile={handleUpdateProfile}
      />
    </div>
  );
}
