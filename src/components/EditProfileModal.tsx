import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  Mail, 
  Phone, 
  MapPin, 
  Lock, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles,
  Save,
  AtSign
} from 'lucide-react';
import { UserAuth } from '../types/jastip';

interface EditProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserAuth | null;
  onUpdateProfile: (updatedUser: UserAuth, newPassword?: string) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onUpdateProfile,
}) => {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [address, setAddress] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (currentUser) {
      setFullName(currentUser.fullName || '');
      setUsername(currentUser.username || '');
      setEmail(currentUser.email || '');
      setPhoneNumber(currentUser.phoneNumber || '0812-3456-7890');
      setAddress(currentUser.address || 'Jakarta Selatan, DKI Jakarta, Indonesia');
      setNewPassword('');
      setErrorMsg('');
    }
  }, [currentUser, isOpen]);

  if (!isOpen || !currentUser) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Nama lengkap tidak boleh kosong.');
      return;
    }

    if (!email.trim() || !email.includes('@')) {
      setErrorMsg('Masukkan format email yang valid.');
      return;
    }

    if (newPassword && newPassword.length < 6) {
      setErrorMsg('Kata sandi baru minimal 6 karakter.');
      return;
    }

    setIsSaving(true);

    setTimeout(() => {
      setIsSaving(false);
      const updatedUser: UserAuth = {
        ...currentUser,
        fullName: fullName.trim(),
        username: (username.trim() || email.split('@')[0]),
        email: email.trim().toLowerCase(),
        phoneNumber: phoneNumber.trim(),
        address: address.trim(),
      };

      onUpdateProfile(updatedUser, newPassword || undefined);
    }, 400);
  };

  const isAdmin = currentUser.role === 'admin_jastiper';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg glass-modal rounded-3xl overflow-hidden my-8">
        
        {/* Modal Header with Liquid Glass Gradient Banner */}
        <div className="relative p-6 sm:p-7 bg-gradient-to-r from-slate-900/95 via-indigo-950/95 to-slate-900/95 text-white overflow-hidden">
          {/* Ambient Lighting Orbs */}
          <div className="absolute -top-16 -left-16 w-48 h-48 bg-indigo-500/25 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 bg-teal-500/20 rounded-full blur-2xl pointer-events-none" />
          <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/80 to-transparent pointer-events-none" />

          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center space-x-3.5">
              {/* User Avatar Circle */}
              <div className="w-13 h-13 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 p-[2px] shadow-lg shadow-indigo-500/30 shrink-0">
                <div className="w-full h-full bg-slate-950/80 backdrop-blur-md rounded-[14px] flex items-center justify-center text-white font-black text-xl">
                  {fullName ? fullName.charAt(0).toUpperCase() : 'U'}
                </div>
              </div>

              <div>
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Edit Profil Akun
                </h3>
                <p className="text-xs text-slate-300 font-medium mt-0.5">
                  Perbarui identitas & kontak Anda di platform JastipGo
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 transition-colors cursor-pointer"
              title="Tutup"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 space-y-4.5 bg-white/45 backdrop-blur-xl">
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-500/10 backdrop-blur-md border border-rose-300/60 text-rose-700 text-xs font-semibold flex items-center space-x-2 animate-in fade-in duration-200">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0"></span>
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Nama Lengkap <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <User className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Nama Lengkap Anda"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
                />
              </div>
            </div>

            {/* Username */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Username / Panggilan
              </label>
              <div className="relative">
                <AtSign className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username_anda"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Alamat Email <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="email@example.com"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                No. WhatsApp / HP
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="0812-xxxx-xxxx"
                  className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Shipping Address */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Alamat Pengiriman Utama
            </label>
            <div className="relative">
              <MapPin className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Alamat lengkap tujuan pengiriman barang titipan..."
                className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
              />
            </div>
          </div>

          {/* Optional Password Update */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5 flex items-center justify-between">
              <span>Ganti Kata Sandi (Opsional)</span>
              <span className="text-[10px] text-slate-500 font-normal">Kosongkan jika tidak diubah</span>
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Masukkan kata sandi baru jika ingin mengganti..."
                className="w-full pl-9 pr-3.5 py-2.5 text-xs glass-input rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/15 focus:border-indigo-500 font-medium text-slate-900 transition-all"
              />
            </div>
          </div>

          {/* Modal Action Buttons */}
          <div className="pt-4 border-t border-white/60 flex items-center justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSaving}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 bg-white/55 hover:bg-white/85 border border-white/75 transition-colors cursor-pointer"
            >
              Batalkan
            </button>

            <button
              type="submit"
              disabled={isSaving}
              className="px-5 py-2.5 rounded-xl text-xs font-black text-white bg-slate-900/95 hover:bg-slate-800 border border-white/15 transition-all shadow-md shadow-slate-900/20 flex items-center space-x-2 cursor-pointer disabled:opacity-70 active:scale-[0.98]"
            >
              {isSaving ? (
                <>
                  <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></span>
                  <span>Menyimpan...</span>
                </>
              ) : (
                <>
                  <Save className="w-3.5 h-3.5 text-indigo-300" />
                  <span>Simpan Perubahan</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
