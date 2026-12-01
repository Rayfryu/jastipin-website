import React, { useState } from 'react';
import { 
  ShoppingBag, 
  User, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Phone, 
  ArrowRight, 
  KeyRound, 
  CheckCircle2, 
  Eye, 
  EyeOff, 
  Sparkles,
  Plane,
  Database,
  Coins,
  Store
} from 'lucide-react';
import { UserAuth, ThemeType } from '../types/jastip';
import { generateMockJWT } from '../utils/security';
import { verifyCredentials, saveRegisteredUser } from '../utils/userAccounts';
import { ForgotPasswordModal } from './ForgotPasswordModal';
import { THEMES } from '../utils/themeConfig';

interface AuthViewProps {
  currentTheme: ThemeType;
  onLoginSuccess: (user: UserAuth) => void;
  onContinueAsGuest: () => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  currentTheme,
  onLoginSuccess,
  onContinueAsGuest,
}) => {
  const theme = THEMES[currentTheme];
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<'buyer' | 'admin_jastiper'>('buyer');
  
  // Form states
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoNotice, setInfoNotice] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  // Quick preset helper
  const handleQuickPreset = (role: 'buyer' | 'admin_jastiper') => {
    setSelectedRole(role);
    setAuthMode('login');
    setErrorMsg(null);
    if (role === 'admin_jastiper') {
      setEmail('admin.jastiper@jastipgo.id');
      setPassword('AdminJastip2026!');
    } else {
      setEmail('siti.rahmawati@gmail.com');
      setPassword('BuyerSecret2026!');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Harap lengkapi alamat email dan kata sandi.');
      return;
    }

    if (authMode === 'register') {
      if (!fullName.trim()) {
        setErrorMsg('Harap isi nama lengkap Anda.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Kata sandi harus minimal 6 karakter demi keamanan akun.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Konfirmasi kata sandi tidak cocok. Harap periksa kembali.');
        return;
      }

      setIsLoading(true);

      setTimeout(() => {
        setIsLoading(false);
        const registeredName = fullName.trim();
        const cleanEmail = email.trim().toLowerCase();

        // Simpan data registrasi termasuk password ke database local storage
        const regResult = saveRegisteredUser({
          email: cleanEmail,
          fullName: registeredName,
          role: selectedRole,
          password: password,
          phone: phone.trim(),
        });

        if (!regResult.success) {
          setErrorMsg(regResult.error || 'Gagal mendaftarkan akun.');
          return;
        }

        // Arahkan kembali ke tab awal login "Masuk"
        setAuthMode('login');
        setPassword('');
        setConfirmPassword('');
        setInfoNotice(`Akun "${registeredName}" berhasil didaftarkan! Silakan masuk dengan kata sandi yang baru Anda buat.`);
      }, 400);
      return;
    }

    // Mode Login dengan Validasi Kata Sandi Ketat
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      const cleanEmail = email.trim().toLowerCase();

      // Verifikasi kredensial: email, password, dan kesesuaian peran
      const authResult = verifyCredentials(cleanEmail, password, selectedRole);

      if (!authResult.success || !authResult.user) {
        setErrorMsg(authResult.error || 'Autentikasi gagal. Silakan periksa kembali data Anda.');
        return;
      }

      const verifiedUser = authResult.user;
      const userId = verifiedUser.id;
      const token = generateMockJWT(userId, cleanEmail, verifiedUser.fullName, verifiedUser.role);

      onLoginSuccess({
        id: userId,
        username: cleanEmail.split('@')[0],
        fullName: verifiedUser.fullName,
        role: verifiedUser.role,
        email: cleanEmail,
        phoneNumber: verifiedUser.phone,
        jwtToken: token,
        tokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
      });
    }, 350);
  };

  return (
    <div className="relative min-h-[88vh] flex items-center justify-center py-10 px-4 sm:px-6 lg:px-8 overflow-hidden">
      {/* Floating Hint Glass Card with Multi-Layer Ambient Elevation Shadow */}
      <div className="relative z-10 max-w-4xl w-full glass-modal rounded-[32px] overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-all duration-300">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent z-20 pointer-events-none" />
        
        {/* Left Col: Brand & System Features (45% on Desktop) */}
        <div className="lg:col-span-5 bg-gradient-to-br from-slate-950 via-[#0a0e1c] to-indigo-950 text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden border-r border-indigo-900/30">
          {/* Subtle Ambient Lighting and Mesh Grid */}
          <div className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:20px_20px] pointer-events-none opacity-40" />
          <div className="absolute -top-28 -left-28 w-72 h-72 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-28 -right-28 w-72 h-72 bg-purple-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10">
            {/* Logo & Brand Prestige */}
            <div className="flex items-center space-x-3.5 mb-7">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-purple-600 p-[1.5px] shadow-xl shadow-indigo-500/25">
                <div className="w-full h-full bg-slate-950/60 backdrop-blur-xl rounded-[14px] flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6 text-white" />
                </div>
              </div>
              <div>
                <span className="font-black text-2xl tracking-tight text-white flex items-center">
                  Jastip<span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-300 bg-clip-text text-transparent font-black ml-0.5">In</span>
                </span>
                <span className="text-[10px] text-slate-400 block font-medium tracking-tight">
                  Global Personal Shopper Concierge
                </span>
              </div>
            </div>

            {/* Headline with Luminous Gradient Accent */}
            <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md mb-3 text-[11px] font-semibold text-indigo-200 shadow-inner">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Premier Worldwide Jastip Network</span>
            </div>

            <h2 className="text-2xl sm:text-[27px] font-black leading-tight tracking-tight text-white">
              Belanja Lintas Benua, <br />
              <span className="relative inline-block mt-1">
                <span className="text-effect-shimmer font-black tracking-tight inline-block select-none drop-shadow-[0_0_18px_rgba(167,139,250,0.65)]">
                  Transparan & Terlindungi.
                </span>
                {/* Glowing Curvature Accent Underline (SVG swoosh effect) */}
                <svg
                  className="w-full h-3 text-indigo-400 absolute -bottom-3.5 left-0 overflow-visible animate-swoosh pointer-events-none"
                  viewBox="0 0 240 10"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M3 7C55 2.5 145 2 237 8"
                    stroke="url(#shimmer-swoosh-gradient)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="shimmer-swoosh-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                      <stop offset="0%" stopColor="#818cf8" stopOpacity="0.8" />
                      <stop offset="50%" stopColor="#f472b6" stopOpacity="1" />
                      <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.8" />
                    </linearGradient>
                  </defs>
                </svg>
              </span>
            </h2>
            <p className="text-xs text-slate-300/90 mt-4 leading-relaxed font-normal">
              Akses ribuan brand eksklusif langsung dari Tokyo, Seoul, London, dan New York dengan jaminan keaslian 100%.
            </p>

            {/* Clean Frosted Glass Value Highlights with Smooth Color Shifts */}
            <div className="mt-7 space-y-2.5">
              {/* Item 1 */}
              <div className="group flex items-center space-x-3.5 p-3 rounded-2xl bg-white/[0.03] hover:bg-gradient-to-r hover:from-amber-500/15 hover:via-white/[0.05] hover:to-transparent border border-white/5 hover:border-amber-400/30 backdrop-blur-xl transition-all duration-300">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 group-hover:border-amber-400/40 group-hover:bg-amber-400/10 flex items-center justify-center shrink-0 transition-colors duration-300">
                  <Coins className="w-4.5 h-4.5 text-slate-300 group-hover:text-amber-300 transition-colors duration-300" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-white text-xs group-hover:text-amber-100 transition-colors duration-300">
                    Kurs Valas Real-Time & Bea Masuk
                  </h4>
                  <p className="text-slate-400 text-[11px] truncate">
                    Konversi transparan (JPY, KRW, USD, SGD) tanpa biaya tersembunyi
                  </p>
                </div>
              </div>

              {/* Item 2 */}
              <div className="group flex items-center space-x-3.5 p-3 rounded-2xl bg-white/[0.03] hover:bg-gradient-to-r hover:from-emerald-500/15 hover:via-white/[0.05] hover:to-transparent border border-white/5 hover:border-emerald-400/30 backdrop-blur-xl transition-all duration-300">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 group-hover:border-emerald-400/40 group-hover:bg-emerald-400/10 flex items-center justify-center shrink-0 transition-colors duration-300">
                  <ShieldCheck className="w-4.5 h-4.5 text-slate-300 group-hover:text-emerald-300 transition-colors duration-300" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-white text-xs group-hover:text-emerald-100 transition-colors duration-300">
                    Garansi 100% Produk Original
                  </h4>
                  <p className="text-slate-400 text-[11px] truncate">
                    Disertai struk fisik toko resmi dan garansi keaslian barang
                  </p>
                </div>
              </div>

              {/* Item 3 */}
              <div className="group flex items-center space-x-3.5 p-3 rounded-2xl bg-white/[0.03] hover:bg-gradient-to-r hover:from-indigo-500/15 hover:via-white/[0.05] hover:to-transparent border border-white/5 hover:border-indigo-400/30 backdrop-blur-xl transition-all duration-300">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 group-hover:border-indigo-400/40 group-hover:bg-indigo-400/10 flex items-center justify-center shrink-0 transition-colors duration-300">
                  <Plane className="w-4.5 h-4.5 text-slate-300 group-hover:text-indigo-300 transition-colors duration-300" />
                </div>
                <div className="min-w-0">
                  <h4 className="font-bold text-white text-xs group-hover:text-indigo-100 transition-colors duration-300">
                    Pelacakan Kargo Udara Terpadu
                  </h4>
                  <p className="text-slate-400 text-[11px] truncate">
                    Pantau posisi paket langsung dari bandara asal hingga tiba
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Prestige Trust Footer */}
          <div className="mt-8 pt-5 border-t border-white/10 relative z-10 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2">
              <div className="flex text-amber-400 text-[11px] tracking-widest">★★★★★</div>
              <span className="text-[11px] text-slate-300 font-semibold">4.9/5 TrustScore</span>
            </div>
            <button
              onClick={onContinueAsGuest}
              className="text-indigo-300 hover:text-white font-bold text-xs flex items-center space-x-1 transition-colors cursor-pointer group"
            >
              <span>Lihat Katalog Dulu</span>
              <span className="group-hover:translate-x-1 transition-transform">&rarr;</span>
            </button>
          </div>
        </div>

        {/* Right Col: Interactive Login & Register Card (55% on Desktop) */}
        <div className="lg:col-span-7 p-7 sm:p-10 flex flex-col justify-center bg-white/55 backdrop-blur-xl">
          
          {/* Clean Heading for Login / Register Mode */}
          <div className="mb-5">
            <h3 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
              {authMode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Akun Baru'}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5 font-medium">
              {authMode === 'login'
                ? 'Silakan masuk sebagai Pembeli atau Penjual untuk melanjutkan.'
                : 'Lengkapi data di bawah ini untuk membuat akun JastipIn baru.'}
            </p>
          </div>

          {/* Error Message */}
          {errorMsg && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 backdrop-blur-md border border-rose-300/60 text-rose-800 text-xs font-semibold flex items-center justify-between">
              <span>{errorMsg}</span>
              <button onClick={() => setErrorMsg(null)} className="font-bold ml-2 text-rose-500 hover:text-rose-800 cursor-pointer">&times;</button>
            </div>
          )}

          {/* Info Notice */}
          {infoNotice && (
            <div className="mb-4 p-3 rounded-xl glass-hint-emerald text-emerald-950 text-xs font-semibold flex items-center justify-between shadow-xs animate-in fade-in slide-in-from-top-1">
              <div className="flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{infoNotice}</span>
              </div>
              <button 
                type="button"
                onClick={() => setInfoNotice(null)} 
                className="font-bold ml-2 text-emerald-600 hover:text-emerald-900 text-sm cursor-pointer"
              >
                &times;
              </button>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            
            {/* Full Name & Phone (Register Mode) */}
            {authMode === 'register' && (
              <>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Nama Lengkap <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      placeholder="Masukkan nama lengkap Anda"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    Nomor WhatsApp / HP
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="0812-xxxx-xxxx"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-mono text-slate-900 transition-all text-xs"
                    />
                  </div>
                </div>
              </>
            )}

            {/* Email */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Alamat Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Kata Sandi <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Confirm Password (Register Mode) */}
            {authMode === 'register' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">
                  Ulangi Kata Sandi <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Ulangi kata sandi"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                  />
                </div>
              </div>
            )}

            {/* Remember Me */}
            {authMode === 'login' && (
              <div className="flex items-center justify-between text-xs pt-0.5">
                <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer"
                  />
                  <span className="text-[11px] font-medium">Ingat Saya</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(true)}
                  className="text-slate-500 hover:text-indigo-600 text-[11px] font-semibold hover:underline cursor-pointer"
                >
                  Lupa sandi?
                </button>
              </div>
            )}

            {/* Pilihan Peran: Pembeli vs Penjual - Liquid Glass Effect */}
            <div className="pt-2 border-t border-slate-100">
              <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                {authMode === 'login' ? 'Masuk Sebagai:' : 'Daftar Sebagai:'}
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                {/* Button 1: Pembeli */}
                <button
                  type="button"
                  onClick={() => setSelectedRole('buyer')}
                  className={`group relative overflow-hidden py-2.5 px-3.5 rounded-2xl text-xs font-black transition-all duration-300 flex items-center justify-center space-x-2 border cursor-pointer ${
                    selectedRole === 'buyer'
                      ? 'bg-gradient-to-r from-indigo-500/20 via-purple-500/15 to-indigo-500/25 text-indigo-950 border-indigo-400/50 shadow-[0_8px_20px_-4px_rgba(99,102,241,0.25),inset_0_1.5px_1.5px_rgba(255,255,255,0.9)] backdrop-blur-2xl ring-1 ring-indigo-400/30'
                      : 'bg-white/60 hover:bg-white/90 text-slate-600 hover:text-slate-900 border-slate-200/80 hover:border-slate-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.7)] backdrop-blur-xl'
                  }`}
                >
                  {/* Liquid top specular sheen when active */}
                  {selectedRole === 'buyer' && (
                    <span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/90 to-transparent pointer-events-none" />
                  )}
                  <ShoppingBag className={`w-4 h-4 transition-colors ${selectedRole === 'buyer' ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <span className="tracking-tight">Pembeli</span>
                </button>

                {/* Button 2: Penjual */}
                <button
                  type="button"
                  onClick={() => setSelectedRole('admin_jastiper')}
                  className={`group relative overflow-hidden py-2.5 px-3.5 rounded-2xl text-xs font-black transition-all duration-300 flex items-center justify-center space-x-2 border cursor-pointer ${
                    selectedRole === 'admin_jastiper'
                      ? 'bg-gradient-to-r from-slate-900/90 via-indigo-950/85 to-slate-900/95 text-white border-white/20 shadow-[0_8px_25px_-5px_rgba(15,23,42,0.4),inset_0_1.5px_1px_rgba(255,255,255,0.35)] backdrop-blur-2xl ring-1 ring-slate-700/50'
                      : 'bg-white/60 hover:bg-white/90 text-slate-600 hover:text-slate-900 border-slate-200/80 hover:border-slate-300 shadow-[inset_0_1px_1px_rgba(255,255,255,0.7)] backdrop-blur-xl'
                  }`}
                >
                  {/* Liquid top specular sheen when active */}
                  {selectedRole === 'admin_jastiper' && (
                    <span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none" />
                  )}
                  <Store className={`w-4 h-4 transition-colors ${selectedRole === 'admin_jastiper' ? 'text-emerald-400' : 'text-slate-400'}`} />
                  <span className="tracking-tight">Penjual</span>
                </button>
              </div>

              <p className="text-[10px] text-slate-400 mt-1.5 font-medium">
                {selectedRole === 'buyer' 
                  ? 'Akses belanja titipan impor, estimasi kedatangan personal, dan pantau status barang.' 
                  : 'Katalog jualan terisolasi khusus akun penjual ini (penjual lain tidak dapat mengakses barang Anda).'}
              </p>
            </div>

            {/* Submit Button (Liquid Glass Stylized) */}
            <button
              type="submit"
              disabled={isLoading}
              className="group relative overflow-hidden w-full py-3.5 px-5 rounded-2xl text-xs font-black tracking-wide text-white bg-gradient-to-r from-slate-950/90 via-indigo-950/90 to-slate-950/95 hover:from-slate-900 hover:via-indigo-900 hover:to-slate-900 active:scale-[0.98] border border-white/25 hover:border-white/40 shadow-[0_12px_32px_-6px_rgba(15,23,42,0.35),0_0_20px_rgba(99,102,241,0.2),inset_0_1.5px_1.5px_rgba(255,255,255,0.4)] backdrop-blur-2xl transition-all duration-300 flex items-center justify-center space-x-2 mt-4 cursor-pointer disabled:opacity-70"
            >
              {/* Top specular liquid light refraction */}
              <span className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none" />
              
              {/* Dynamic transparent shimmer sweep on hover */}
              <span className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none" />

              {isLoading ? (
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin relative z-10"></span>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-indigo-300 relative z-10" />
                  <span className="relative z-10">
                    {authMode === 'login'
                      ? `Masuk sebagai ${selectedRole === 'admin_jastiper' ? 'Penjual' : 'Pembeli'}`
                      : `Daftar sebagai ${selectedRole === 'admin_jastiper' ? 'Penjual' : 'Pembeli'}`}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-indigo-300 group-hover:translate-x-1 transition-transform relative z-10" />
                </>
              )}
            </button>
          </form>

          {/* Daftar Baru / Masuk Akun Toggle (Placed right below the submit button) */}
          <div className="mt-4 pt-3.5 border-t border-slate-200/70 text-center space-y-2.5">
            {authMode === 'login' ? (
              <p className="text-xs text-slate-600 font-medium">
                Belum punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setErrorMsg(null);
                    setInfoNotice(null);
                  }}
                  className="font-extrabold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                >
                  Daftar Baru
                </button>
              </p>
            ) : (
              <p className="text-xs text-slate-600 font-medium">
                Sudah punya akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setErrorMsg(null);
                    setInfoNotice(null);
                  }}
                  className="font-extrabold text-indigo-700 hover:text-indigo-900 hover:underline cursor-pointer"
                >
                  Masuk Akun
                </button>
              </p>
            )}

            {/* Guest / Back to Catalog Option */}
            <div>
              <button
                type="button"
                onClick={onContinueAsGuest}
                className="text-xs font-semibold text-slate-400 hover:text-slate-800 hover:underline cursor-pointer transition-colors"
              >
                Lewati login &amp; Masuk ke Beranda &rarr;
              </button>
            </div>
          </div>
        </div>

      </div>

      {/* Forgot Password OTP Verification Modal */}
      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        initialEmail={email}
        onPasswordResetSuccess={(resetEmail, message) => {
          setEmail(resetEmail);
          setPassword('');
          setInfoNotice(message);
          setAuthMode('login');
        }}
      />
    </div>
  );
};
