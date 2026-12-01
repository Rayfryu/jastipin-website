import React, { useState } from 'react';
import { 
  X, 
  User, 
  ShieldCheck, 
  Lock, 
  Mail, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  Sparkles, 
  CheckCircle2, 
  Phone,
  KeyRound,
  AlertCircle
} from 'lucide-react';
import { UserAuth } from '../types/jastip';
import { generateMockJWT } from '../utils/security';
import { verifyCredentials, saveRegisteredUser } from '../utils/userAccounts';
import { ForgotPasswordModal } from './ForgotPasswordModal';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: UserAuth) => void;
  initialRole?: 'admin_jastiper' | 'buyer';
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialRole = 'admin_jastiper',
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [selectedRole, setSelectedRole] = useState<'admin_jastiper' | 'buyer'>(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isForgotPasswordOpen, setIsForgotPasswordOpen] = useState(false);

  if (!isOpen) return null;

  // Quick Preset Handlers
  const handleSelectPreset = (preset: 'buyer' | 'seller1' | 'seller2') => {
    setErrorMessage(null);
    if (preset === 'seller1') {
      setSelectedRole('admin_jastiper');
      setEmail('admin.jastiper@jastipgo.id');
      setPassword('AdminJastip2026!');
    } else if (preset === 'seller2') {
      setSelectedRole('admin_jastiper');
      setEmail('hana.jastiper@jastipgo.id');
      setPassword('HanaJastip2026!');
    } else {
      setSelectedRole('buyer');
      setEmail('siti.rahmawati@gmail.com');
      setPassword('BuyerSecret2026!');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!email || !password) {
      setErrorMessage('Harap masukkan email dan kata sandi.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      const cleanEmail = email.trim().toLowerCase();

      if (activeTab === 'login') {
        const authResult = verifyCredentials(cleanEmail, password, selectedRole);
        if (!authResult.success || !authResult.user) {
          setErrorMessage(authResult.error || 'Kata sandi atau email salah.');
          return;
        }

        const verifiedUser = authResult.user;
        const userId = verifiedUser.id;
        const token = generateMockJWT(userId, cleanEmail, verifiedUser.fullName, verifiedUser.role);

        onSuccess({
          id: userId,
          username: cleanEmail.split('@')[0],
          fullName: verifiedUser.fullName,
          role: verifiedUser.role,
          email: cleanEmail,
          phoneNumber: verifiedUser.phone,
          jwtToken: token,
          tokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        onClose();
      } else {
        // Register flow
        if (!fullName.trim()) {
          setErrorMessage('Harap lengkapi nama Anda.');
          return;
        }
        if (password.length < 6) {
          setErrorMessage('Kata sandi harus minimal 6 karakter.');
          return;
        }

        const regResult = saveRegisteredUser({
          email: cleanEmail,
          fullName: fullName.trim(),
          role: selectedRole,
          password: password,
          phone: phone.trim(),
        });

        if (!regResult.success || !regResult.user) {
          setErrorMessage(regResult.error || 'Gagal mendaftarkan akun.');
          return;
        }

        const newUser = regResult.user;
        const token = generateMockJWT(newUser.id, cleanEmail, newUser.fullName, newUser.role);

        onSuccess({
          id: newUser.id,
          username: cleanEmail.split('@')[0],
          fullName: newUser.fullName,
          role: newUser.role,
          email: cleanEmail,
          phoneNumber: newUser.phone,
          jwtToken: token,
          tokenExpiresAt: new Date(Date.now() + 86400000).toISOString(),
        });
        onClose();
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative glass-modal rounded-3xl max-w-md w-full overflow-hidden my-6 transition-all">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/95 to-transparent pointer-events-none z-10" />
        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-center justify-between border-b border-white/60 bg-white/45 backdrop-blur-xl">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-600">
              Autentikasi Akun
            </span>
            <h3 className="font-extrabold text-lg text-slate-900 mt-0.5">
              {activeTab === 'login' ? 'Masuk ke JastipGo' : 'Daftar Akun Baru'}
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-500 hover:text-slate-800 bg-white/55 hover:bg-white/85 border border-white/75 rounded-xl transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Role Selector Tabs (Pengguna vs Admin) */}
        <div className="p-6 space-y-5 bg-white/35 backdrop-blur-xl">
          <div className="bg-slate-200/55 backdrop-blur-md p-1 rounded-2xl flex border border-white/75 shadow-inner">
            <button
              type="button"
              onClick={() => {
                setSelectedRole('buyer');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                selectedRole === 'buyer'
                  ? 'bg-white/90 text-slate-900 shadow-sm border border-white/90 backdrop-blur-md'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <User className="w-4 h-4 text-indigo-600" />
              <span>Pengguna / Pemesan</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSelectedRole('admin_jastiper');
                setErrorMessage(null);
              }}
              className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center space-x-2 cursor-pointer ${
                selectedRole === 'admin_jastiper'
                  ? 'bg-slate-900/95 text-white shadow-sm border border-white/15'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ShieldCheck className={`w-4 h-4 ${selectedRole === 'admin_jastiper' ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>Admin Jastiper</span>
            </button>
          </div>

          {/* Role Description Badge */}
          <div className={`p-3 rounded-xl border text-xs backdrop-blur-md ${
            selectedRole === 'admin_jastiper'
              ? 'bg-slate-900/90 text-white border-white/15'
              : 'glass-hint-indigo text-slate-700'
          }`}>
            <p className="font-semibold text-xs">
              {selectedRole === 'admin_jastiper'
                ? 'Hak Akses Admin: Tambah, edit, hapus titipan, kelola status, dan ekspor laporan keuangan.'
                : 'Hak Akses Pengguna: Lihat status titipan barang belanjaan, pelacakan ekspedisi, dan katalog PO.'}
            </p>
          </div>

          {/* Quick Demo Credentials */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 uppercase tracking-wider">
              <span>Akun Demo Cepat</span>
              <span className="text-[10px] text-emerald-700 font-semibold">1-Klik Terisi</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleSelectPreset('buyer')}
                className={`py-2 px-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer backdrop-blur-md ${
                  selectedRole === 'buyer' && email === 'siti.rahmawati@gmail.com'
                    ? 'border-indigo-400/70 bg-indigo-500/12 font-bold text-slate-900 shadow-xs'
                    : 'border-white/75 hover:border-white text-slate-600 bg-white/55 hover:bg-white/80'
                }`}
              >
                <span className="block font-bold text-slate-900 text-[11px] truncate">Siti Rahmawati</span>
                <span className="text-[10px] text-slate-500 truncate block">Pembeli</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('seller1')}
                className={`py-2 px-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer backdrop-blur-md ${
                  selectedRole === 'admin_jastiper' && email === 'admin.jastiper@jastipgo.id'
                    ? 'border-indigo-400/70 bg-indigo-500/12 font-bold text-slate-900 shadow-xs'
                    : 'border-white/75 hover:border-white text-slate-600 bg-white/55 hover:bg-white/80'
                }`}
              >
                <span className="block font-bold text-slate-900 text-[11px] truncate">Arya Pratama</span>
                <span className="text-[10px] text-slate-500 truncate block">Penjual 1</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectPreset('seller2')}
                className={`py-2 px-2.5 rounded-xl border text-left text-xs transition-all cursor-pointer backdrop-blur-md ${
                  selectedRole === 'admin_jastiper' && email === 'hana.jastiper@jastipgo.id'
                    ? 'border-indigo-400/70 bg-indigo-500/12 font-bold text-slate-900 shadow-xs'
                    : 'border-white/75 hover:border-white text-slate-600 bg-white/55 hover:bg-white/80'
                }`}
              >
                <span className="block font-bold text-slate-900 text-[11px] truncate">Hana Matsuda</span>
                <span className="text-[10px] text-slate-500 truncate block">Penjual 2</span>
              </button>
            </div>
          </div>

          {/* Error Banner */}
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-500/10 backdrop-blur-md border border-rose-300/60 text-rose-800 text-xs flex items-center space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Main Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {activeTab === 'register' && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    required
                    placeholder="Nama lengkap Anda"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Alamat Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  placeholder="email@contoh.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Kata Sandi
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-9 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900"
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

            {activeTab === 'login' && (
              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center space-x-2 text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span className="font-medium text-[11px]">Ingat Saya</span>
                </label>
                <button
                  type="button"
                  onClick={() => setIsForgotPasswordOpen(true)}
                  className="text-[11px] font-semibold text-slate-500 hover:text-indigo-700 underline cursor-pointer"
                >
                  Lupa sandi?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-slate-900/95 hover:bg-slate-800 border border-white/15 transition-all flex items-center justify-center space-x-2 shadow-md mt-2 disabled:opacity-70 cursor-pointer"
            >
              {isLoading ? (
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
              ) : (
                <>
                  <KeyRound className="w-4 h-4 text-indigo-300" />
                  <span>
                    {activeTab === 'login'
                      ? `Masuk sebagai ${selectedRole === 'admin_jastiper' ? 'Admin' : 'Pengguna'}`
                      : 'Buat Akun Sekarang'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-indigo-300" />
                </>
              )}
            </button>
          </form>

          {/* Toggle Login / Register */}
          <div className="text-center pt-2 border-t border-white/60 text-xs text-slate-600">
            {activeTab === 'login' ? (
              <p>
                Belum memiliki akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('register');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-indigo-700 hover:underline cursor-pointer"
                >
                  Daftar di sini
                </button>
              </p>
            ) : (
              <p>
                Sudah memiliki akun?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('login');
                    setErrorMessage(null);
                  }}
                  className="font-bold text-indigo-700 hover:underline cursor-pointer"
                >
                  Masuk di sini
                </button>
              </p>
            )}
          </div>
        </div>

        {/* Footer Security Badge */}
        <div className="px-6 py-3 bg-white/45 backdrop-blur-md border-t border-white/60 text-center text-[11px] text-slate-600 flex items-center justify-center space-x-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
          <span>Keamanan Terjamin &bull; JWT Stateless & PostgreSQL Port 5432</span>
        </div>
      </div>

      {/* Forgot Password OTP Modal */}
      <ForgotPasswordModal
        isOpen={isForgotPasswordOpen}
        onClose={() => setIsForgotPasswordOpen(false)}
        initialEmail={email}
        onPasswordResetSuccess={(resetEmail) => {
          setEmail(resetEmail);
          setPassword('');
          setActiveTab('login');
        }}
      />
    </div>
  );
};
