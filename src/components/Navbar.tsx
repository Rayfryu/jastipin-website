import React, { useState, useEffect, useRef } from 'react';
import {
  ShoppingBag,
  Calculator,
  User,
  LogOut,
  ChevronDown,
  Truck,
  Package,
  Edit3,
  History,
  CreditCard,
  ArrowRight
} from 'lucide-react';
import { ThemeType, UserAuth } from '../types/jastip';

interface NavbarProps {
  currentTheme: ThemeType;
  onSelectTheme: (theme: ThemeType) => void;
  currentUser: UserAuth | null;
  onOpenLoginModal: () => void;
  onLogout: () => void;
  onOpenNewModal: () => void;
  onExportExcel: () => void;
  onOpenCalculator: () => void;
  onOpenEditProfile?: () => void;
  activeTab: 'orders' | 'history' | 'payment' | 'tracking' | 'auth';
  setActiveTab: (tab: 'orders' | 'history' | 'payment' | 'tracking' | 'auth') => void;
  userOrderCount?: number;
  orderHistoryCount?: number;
  paymentPendingCount?: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  onLogout,
  onOpenCalculator,
  onOpenEditProfile,
  activeTab,
  setActiveTab,
  userOrderCount = 0,
  orderHistoryCount = 0,
  paymentPendingCount = 0,
}) => {
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  const isAdmin = currentUser?.role === 'admin_jastiper';

  // Detect scroll position to apply iOS frosted glass elevation without shifting h-16 height
  useEffect(() => {
    const handleScroll = () => {
      const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(scrollTop > 12);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close user menu on outside click
  useEffect(() => {
    if (!isUserMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isUserMenuOpen]);

  return (
    <>
      <header
        className={`sticky top-0 z-40 transition-all duration-300 ease-out ${
          isScrolled
            ? 'bg-slate-950/45 backdrop-blur-2xl backdrop-saturate-180 shadow-[0_12px_34px_-10px_rgba(15,23,42,0.42)]'
            : 'bg-slate-950/85 backdrop-blur-xl shadow-none'
        }`}
      >
        {/* Clipped background layers matching original dark indigo glass palette */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className={`absolute -top-10 left-1/4 w-80 h-20 bg-indigo-500/15 rounded-full blur-2xl transition-opacity duration-300 ${
              isScrolled ? 'opacity-65' : 'opacity-75'
            }`}
          />
          <div
            className={`absolute -top-10 right-1/4 w-80 h-20 bg-teal-500/15 rounded-full blur-2xl transition-opacity duration-300 ${
              isScrolled ? 'opacity-65' : 'opacity-75'
            }`}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-r from-slate-950/90 via-indigo-950/85 to-slate-900/90 transition-opacity duration-300 ease-out ${
              isScrolled ? 'opacity-0' : 'opacity-100'
            }`}
          />
          <div
            className={`absolute inset-0 bg-gradient-to-b from-white/[0.1] via-indigo-400/[0.04] to-transparent transition-opacity duration-300 ease-out ${
              isScrolled ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </div>

        {/* Header Content (Fixed h-16 height) */}
        <div className="relative z-10 w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3 h-16">
            {/* 1. Left: Apple-style App Squircle & Original Brand Colors */}
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className="flex items-center gap-2.5 sm:gap-3 shrink-0 cursor-pointer group text-left"
            >
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[13px] bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 p-[1.5px] shadow-lg shadow-indigo-500/30 group-hover:shadow-indigo-500/50 group-hover:scale-[1.04] transition-all duration-200 shrink-0">
                <div className="w-full h-full bg-slate-950/75 backdrop-blur-xl rounded-[11.5px] flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-white" />
                </div>
              </div>
              <div>
                <div className="flex items-center">
                  <span className="font-extrabold text-[17px] sm:text-[19px] tracking-tight text-white leading-none">
                    Jastip
                    <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-300 bg-clip-text text-transparent ml-0.5">
                      In
                    </span>
                  </span>
                </div>
                <span className="text-[10px] text-slate-300 font-medium tracking-tight mt-0.5 hidden sm:block">
                  Personal Shopper
                </span>
              </div>
            </button>

            {/* 2. Center: iPhone Dynamic-Island Style Floating Dock in Original Dark Glass Colors */}
            {activeTab !== 'auth' && currentUser && (
              <nav
                aria-label="Navigasi Utama"
                className="hidden md:flex items-center gap-0.5 bg-slate-950/60 backdrop-blur-2xl backdrop-saturate-180 p-1 rounded-full border border-white/15 shadow-[0_10px_28px_-8px_rgba(15,23,42,0.45),inset_0_1px_0_rgba(255,255,255,0.2)]"
              >
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                    activeTab === 'orders'
                      ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Katalog</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                    activeTab === 'history'
                      ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                  }`}
                >
                  <History className="w-3.5 h-3.5 text-purple-300" />
                  <span>Riwayat</span>
                  {orderHistoryCount > 0 && (
                    <span className="min-w-[19px] h-[19px] px-1.5 rounded-full text-[10px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                      {orderHistoryCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('payment')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                    activeTab === 'payment'
                      ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                  }`}
                >
                  <CreditCard className="w-3.5 h-3.5 text-sky-300" />
                  <span>Pembayaran</span>
                  {paymentPendingCount > 0 && (
                    <span className="min-w-[19px] h-[19px] px-1.5 rounded-full text-[10px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                      {paymentPendingCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('tracking')}
                  className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold tracking-tight transition-all duration-200 cursor-pointer whitespace-nowrap border ${
                    activeTab === 'tracking'
                      ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                      : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                  }`}
                >
                  {isAdmin ? (
                    <>
                      <Truck className="w-3.5 h-3.5 text-amber-300" />
                      <span>Logistik</span>
                    </>
                  ) : (
                    <>
                      <Package className="w-3.5 h-3.5 text-emerald-300" />
                      <span>Estimasi</span>
                      {userOrderCount > 0 && (
                        <span className="min-w-[19px] h-[19px] px-1.5 rounded-full text-[10px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                          {userOrderCount}
                        </span>
                      )}
                    </>
                  )}
                </button>
              </nav>
            )}

            {/* 3. Right: Sleek Pill Actions & Account Chip in Original Dark Glass Colors */}
            {activeTab !== 'auth' ? (
              <div className="flex items-center gap-2">
                {currentUser && isAdmin && (
                  <button
                    type="button"
                    onClick={onOpenCalculator}
                    title="Kalkulator Kurs & Fee Titipan"
                    className="h-9 px-2.5 lg:px-3.5 rounded-full bg-white/[0.08] hover:bg-white/[0.15] text-slate-200 hover:text-white border border-white/20 hover:border-white/30 backdrop-blur-xl active:scale-[0.97] text-xs font-semibold tracking-tight transition-all duration-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Calculator className="w-3.5 h-3.5 text-indigo-300" />
                    <span className="hidden lg:inline">Kurs & Fee</span>
                  </button>
                )}

                {currentUser ? (
                  <div className="relative" ref={userMenuRef}>
                    <button
                      type="button"
                      onClick={() => setIsUserMenuOpen(!isUserMenuOpen)}
                      className="h-9 flex items-center gap-2 pl-1.5 pr-2.5 sm:pr-3 rounded-full bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 hover:border-white/30 text-white shadow-[0_8px_28px_rgba(15,23,42,0.28),inset_0_1px_0_rgba(255,255,255,0.28)] backdrop-blur-xl active:scale-[0.98] transition-all duration-200 cursor-pointer"
                    >
                      <div className="w-6 h-6 sm:w-7 sm:h-7 rounded-full flex items-center justify-center font-bold text-xs text-white bg-gradient-to-tr from-white/15 via-white/25 to-white/10 border border-white/30 shadow-[inset_0_1px_1px_rgba(255,255,255,0.35)] shrink-0">
                        {currentUser.fullName.charAt(0).toUpperCase()}
                      </div>
                      <div className="text-left hidden sm:block">
                        <p
                          className="text-xs font-bold text-white leading-none truncate max-w-[110px]"
                          title={currentUser.fullName}
                        >
                          {currentUser.fullName}
                        </p>
                        <p className="text-[10px] text-indigo-200/90 font-medium leading-none mt-0.5">
                          {isAdmin ? 'Penjual' : 'Pembeli'}
                        </p>
                      </div>
                      <ChevronDown
                        className={`w-3.5 h-3.5 text-slate-300 transition-transform duration-200 ${
                          isUserMenuOpen ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    </button>

                    {/* iOS-proportioned Popover Dropdown in Original Dark Glass Palette */}
                    {isUserMenuOpen && (
                      <div
                        className="absolute right-0 mt-2.5 w-64 rounded-3xl p-2 z-50 bg-slate-950/88 backdrop-blur-3xl border border-white/20 shadow-[0_25px_60px_rgba(0,0,0,0.5),inset_0_1.5px_1px_rgba(255,255,255,0.3)] text-white animate-in fade-in zoom-in-95 duration-150"
                        onMouseLeave={() => setIsUserMenuOpen(false)}
                      >
                        <div className="p-3 rounded-2xl bg-white/[0.08] border border-white/15 backdrop-blur-xl mb-1.5 shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]">
                          <div className="flex items-center justify-between mb-1.5">
                            <span
                              className={`text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                                isAdmin
                                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/35'
                                  : 'bg-indigo-500/25 text-indigo-200 border-indigo-400/35'
                              }`}
                            >
                              {isAdmin ? 'Admin Jastiper' : 'Akun Pengguna'}
                            </span>
                          </div>
                          <p className="font-bold text-white text-xs truncate">
                            {currentUser.fullName}
                          </p>
                          <p className="text-[11px] text-slate-300/80 font-mono truncate mt-0.5">
                            {currentUser.email}
                          </p>
                        </div>

                        <div className="space-y-0.5 text-xs font-semibold">
                          {onOpenEditProfile && (
                            <button
                              type="button"
                              onClick={() => {
                                onOpenEditProfile();
                                setIsUserMenuOpen(false);
                              }}
                              className="w-full text-left px-3 py-2 rounded-2xl text-slate-200 hover:text-white hover:bg-white/[0.12] flex items-center gap-2.5 transition-colors cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5 text-emerald-400" />
                              <span>Edit Profil Akun</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              setActiveTab('auth');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-2xl text-slate-200 hover:text-white hover:bg-white/[0.12] flex items-center gap-2.5 transition-colors cursor-pointer"
                          >
                            <User className="w-3.5 h-3.5 text-indigo-300" />
                            <span>Ganti Akun / Login</span>
                          </button>

                          <div className="my-1 border-t border-white/10" />

                          <button
                            type="button"
                            onClick={() => {
                              onLogout();
                              setActiveTab('auth');
                              setIsUserMenuOpen(false);
                            }}
                            className="w-full text-left px-3 py-2 rounded-2xl text-rose-300 hover:text-rose-100 bg-rose-500/10 hover:bg-rose-500/25 flex items-center gap-2.5 transition-colors font-semibold cursor-pointer"
                          >
                            <LogOut className="w-3.5 h-3.5 text-rose-400" />
                            <span>Keluar (Logout)</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('auth')}
                    className="group p-[1.5px] rounded-full bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/50 active:scale-[0.97] transition-all duration-200 cursor-pointer shrink-0"
                    title="Masuk ke Akun atau Buat Akun Baru"
                  >
                    <div className="h-8 px-3.5 rounded-full bg-slate-950/75 hover:bg-slate-950/55 backdrop-blur-xl flex items-center gap-1.5 transition-colors">
                      <User className="w-3.5 h-3.5 text-indigo-300 group-hover:text-white transition-colors" />
                      <span className="text-xs font-bold text-white tracking-tight">Masuk Akun</span>
                    </div>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="group p-[1.5px] rounded-full bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 shadow-lg shadow-indigo-500/25 hover:shadow-indigo-500/50 active:scale-[0.97] transition-all duration-200 cursor-pointer shrink-0"
                >
                  <div className="h-8 px-3.5 rounded-full bg-slate-950/75 hover:bg-slate-950/55 backdrop-blur-xl flex items-center gap-1.5 transition-colors">
                    <ShoppingBag className="w-3.5 h-3.5 text-indigo-300 group-hover:text-white transition-colors" />
                    <span className="text-xs font-bold text-white tracking-tight">Lihat Katalog</span>
                    <ArrowRight className="w-3.5 h-3.5 text-indigo-300 group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Floating iOS Blur-Glass Bottom Dock in Dark Indigo Palette */}
      {activeTab !== 'auth' && currentUser && (
        <div className="md:hidden fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-40 pointer-events-none flex justify-center">
          <nav
            aria-label="Navigasi Mobile"
            className="pointer-events-auto w-full max-w-md bg-slate-950/82 backdrop-blur-2xl backdrop-saturate-180 border border-white/20 rounded-[26px] p-1.5 shadow-[0_18px_42px_-10px_rgba(15,23,42,0.58),inset_0_1px_0_rgba(255,255,255,0.24)]"
          >
            <div className="grid grid-cols-4 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('orders')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-[20px] text-[10px] font-semibold tracking-tight transition-all duration-200 cursor-pointer border active:scale-[0.96] ${
                  activeTab === 'orders'
                    ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                }`}
              >
                <span className="relative inline-flex items-center justify-center mb-0.5">
                  <ShoppingBag
                    className={`w-[18px] h-[18px] ${
                      activeTab === 'orders' ? 'text-indigo-300' : 'text-slate-300'
                    }`}
                  />
                </span>
                <span className="truncate max-w-full leading-tight">Katalog</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('history')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-[20px] text-[10px] font-semibold tracking-tight transition-all duration-200 cursor-pointer border active:scale-[0.96] ${
                  activeTab === 'history'
                    ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                }`}
              >
                <span className="relative inline-flex items-center justify-center mb-0.5">
                  <History
                    className={`w-[18px] h-[18px] ${
                      activeTab === 'history' ? 'text-purple-300' : 'text-slate-300'
                    }`}
                  />
                  {orderHistoryCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                      {orderHistoryCount > 99 ? '99+' : orderHistoryCount}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full leading-tight">Riwayat</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('payment')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-[20px] text-[10px] font-semibold tracking-tight transition-all duration-200 cursor-pointer border active:scale-[0.96] ${
                  activeTab === 'payment'
                    ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                }`}
              >
                <span className="relative inline-flex items-center justify-center mb-0.5">
                  <CreditCard
                    className={`w-[18px] h-[18px] ${
                      activeTab === 'payment' ? 'text-sky-300' : 'text-slate-300'
                    }`}
                  />
                  {paymentPendingCount > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                      {paymentPendingCount > 99 ? '99+' : paymentPendingCount}
                    </span>
                  )}
                </span>
                <span className="truncate max-w-full leading-tight">Bayar</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('tracking')}
                className={`flex flex-col items-center justify-center py-2 px-1 rounded-[20px] text-[10px] font-semibold tracking-tight transition-all duration-200 cursor-pointer border active:scale-[0.96] ${
                  activeTab === 'tracking'
                    ? 'bg-white/[0.18] text-white border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                    : 'text-slate-300 hover:text-white hover:bg-white/[0.08] border-transparent'
                }`}
              >
                {isAdmin ? (
                  <>
                    <span className="relative inline-flex items-center justify-center mb-0.5">
                      <Truck
                        className={`w-[18px] h-[18px] ${
                          activeTab === 'tracking' ? 'text-amber-300' : 'text-slate-300'
                        }`}
                      />
                    </span>
                    <span className="truncate max-w-full leading-tight">Logistik</span>
                  </>
                ) : (
                  <>
                    <span className="relative inline-flex items-center justify-center mb-0.5">
                      <Package
                        className={`w-[18px] h-[18px] ${
                          activeTab === 'tracking' ? 'text-emerald-300' : 'text-slate-300'
                        }`}
                      />
                      {userOrderCount > 0 && (
                        <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full text-[9px] font-bold glass-badge-clear-dark text-white flex items-center justify-center tabular-nums">
                          {userOrderCount > 99 ? '99+' : userOrderCount}
                        </span>
                      )}
                    </span>
                    <span className="truncate max-w-full leading-tight">Estimasi</span>
                  </>
                )}
              </button>
            </div>
          </nav>
        </div>
      )}
    </>
  );
};

