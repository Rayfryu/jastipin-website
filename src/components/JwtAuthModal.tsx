import React, { useState } from 'react';
import { 
  X, 
  Key, 
  ShieldCheck, 
  Lock, 
  Copy, 
  Check, 
  LogOut, 
  UserCheck, 
  Code2, 
  Fingerprint,
  Info
} from 'lucide-react';
import { UserAuth } from '../types/jastip';
import { generateMockJWT, decodeJWT } from '../utils/security';

interface JwtAuthModalProps {
  isOpen: boolean;
  currentUser: UserAuth | null;
  onClose: () => void;
  onLogin: (user: UserAuth) => void;
  onLogout: () => void;
}

export const JwtAuthModal: React.FC<JwtAuthModalProps> = ({
  isOpen,
  currentUser,
  onClose,
  onLogin,
  onLogout,
}) => {
  const [copied, setCopied] = useState(false);
  const [role, setRole] = useState<'admin_jastiper' | 'buyer'>('admin_jastiper');
  const [email, setEmail] = useState('admin.jastiper@jastipgo.id');
  const [name, setName] = useState('Arya Pratama (Lead Traveler)');

  if (!isOpen) return null;

  const handleQuickLogin = (selectedRole: 'admin_jastiper' | 'buyer') => {
    const userRole = selectedRole;
    const userEmail = selectedRole === 'admin_jastiper' ? 'admin.jastiper@jastipgo.id' : 'customer.buyer@gmail.com';
    const userName = selectedRole === 'admin_jastiper' ? 'Arya Pratama (Lead Traveler)' : 'Siti Rahmawati (Buyer)';
    const userId = selectedRole === 'admin_jastiper' ? 'usr-admin-01' : 'usr-buyer-88';

    const token = generateMockJWT(userId, userEmail, userName, userRole);
    const expiresAt = new Date(Date.now() + 24 * 3600 * 1000).toISOString();

    onLogin({
      id: userId,
      username: userEmail.split('@')[0],
      fullName: userName,
      role: userRole,
      email: userEmail,
      jwtToken: token,
      tokenExpiresAt: expiresAt,
    });
  };

  const currentDecoded = currentUser ? decodeJWT(currentUser.jwtToken) : null;

  const copyToken = () => {
    if (currentUser?.jwtToken) {
      navigator.clipboard.writeText(currentUser.jwtToken);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/60 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative glass-modal rounded-3xl max-w-2xl w-full overflow-hidden my-6">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/95 to-transparent pointer-events-none z-10" />
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/60 flex items-center justify-between bg-white/45 backdrop-blur-xl">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl glass-hint-indigo text-indigo-600 flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">Autentikasi JWT (JSON Web Token)</h3>
              <p className="text-xs text-slate-600">Standar keamanan stateless token untuk REST API Golang & PostgreSQL</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-500 hover:text-slate-800 bg-white/55 hover:bg-white/85 border border-white/75 rounded-xl cursor-pointer transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-5 text-xs sm:text-sm bg-white/35 backdrop-blur-xl">
          {currentUser ? (
            /* Logged in state */
            <div className="space-y-4">
              <div className="p-4 rounded-2xl glass-hint-emerald flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-emerald-800 flex items-center justify-center font-bold">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center space-x-2">
                      <h4 className="font-bold text-slate-900">{currentUser.fullName}</h4>
                      <span className="text-[10px] uppercase font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-900 border border-emerald-400/30">
                        {currentUser.role}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{currentUser.email}</p>
                  </div>
                </div>

                <button
                  onClick={onLogout}
                  className="px-3 py-1.5 text-xs font-semibold text-rose-700 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl border border-rose-300/60 flex items-center space-x-1.5 transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Logout</span>
                </button>
              </div>

              {/* JWT Token Inspector */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-700 flex items-center space-x-1.5 text-xs">
                    <Fingerprint className="w-4 h-4 text-indigo-600" />
                    <span>Bearer JWT Token String</span>
                  </span>
                  <button
                    onClick={copyToken}
                    className="text-xs text-indigo-600 hover:underline flex items-center space-x-1 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Tersalin' : 'Salin Token'}</span>
                  </button>
                </div>
                <div className="p-3 bg-slate-950/95 text-indigo-300 font-mono text-[11px] rounded-xl overflow-x-auto break-all border border-slate-800 select-all">
                  Bearer {currentUser.jwtToken}
                </div>
              </div>

              {/* Decoded Claims */}
              {currentDecoded && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-white/55 border border-white/75">
                    <span className="font-bold text-slate-700 block mb-1 text-[11px]">Header (Algoritma)</span>
                    <pre className="font-mono text-[11px] text-slate-800 bg-white/80 p-2 rounded border border-white/80">
                      {JSON.stringify(currentDecoded.header, null, 2)}
                    </pre>
                  </div>

                  <div className="p-3 rounded-xl bg-white/55 border border-white/75">
                    <span className="font-bold text-slate-700 block mb-1 text-[11px]">Payload Claims (Identitas & Hak Akses)</span>
                    <pre className="font-mono text-[11px] text-slate-800 bg-white/80 p-2 rounded border border-white/80">
                      {JSON.stringify(currentDecoded.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              )}

              {/* Role Switcher */}
              <div className="pt-2 flex items-center justify-between text-xs text-slate-600">
                <span>Ganti Akun Demo:</span>
                <div className="space-x-2">
                  <button
                    onClick={() => handleQuickLogin('admin_jastiper')}
                    className="px-2.5 py-1 rounded-lg bg-white/65 hover:bg-white border border-white/80 font-medium text-slate-700 cursor-pointer"
                  >
                    Login sbg Admin Jastiper
                  </button>
                  <button
                    onClick={() => handleQuickLogin('buyer')}
                    className="px-2.5 py-1 rounded-lg bg-white/65 hover:bg-white border border-white/80 font-medium text-slate-700 cursor-pointer"
                  >
                    Login sbg Pembeli
                  </button>
                </div>
              </div>
            </div>
          ) : (
            /* Login Simulation Form */
            <div className="space-y-4">
              <div className="p-3 rounded-xl glass-hint-indigo flex items-start space-x-2.5 text-xs text-indigo-900">
                <Info className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                <p>
                  Pilih role untuk mensimulasikan otentikasi JWT. Admin Jastiper memiliki hak akses penuh (CRUD titipan & melihat data sensitif yang terenkripsi), sedangkan role Buyer hanya memiliki hak baca.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleQuickLogin('admin_jastiper')}
                  className="p-4 rounded-2xl border border-indigo-300/60 bg-white/60 hover:border-indigo-500 hover:bg-indigo-500/10 text-left transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg glass-hint-indigo text-indigo-700 flex items-center justify-center mb-2 font-bold">
                    👑
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-indigo-700">
                    Admin Jastiper
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Akses CRUD penuh, ubah status resi, dekripsi nomor HP & alamat pembeli, serta export laporan Excel.
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleQuickLogin('buyer')}
                  className="p-4 rounded-2xl border border-white/80 bg-white/60 hover:border-indigo-500 hover:bg-indigo-500/10 text-left transition-all group cursor-pointer"
                >
                  <div className="w-8 h-8 rounded-lg bg-white/80 text-slate-700 flex items-center justify-center mb-2 font-bold border border-white">
                    🛍️
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm group-hover:text-indigo-700">
                    Buyer / Pelanggan
                  </h4>
                  <p className="text-xs text-slate-600 mt-1">
                    Melihat daftar katalog titipan luar negeri dan status pengiriman tanpa akses data rahasia traveler.
                  </p>
                </button>
              </div>
            </div>
          )}

          {/* Security Deep Dive Note */}
          <div className="p-3.5 rounded-2xl bg-slate-950/90 backdrop-blur-xl border border-white/15 text-slate-300 text-xs font-mono space-y-1">
            <div className="text-emerald-400 font-bold flex items-center space-x-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Backend Security Architecture:</span>
            </div>
            <p className="text-slate-400">
              1. <strong>JWT Stateless:</strong> Token diverifikasi via middleware Golang tanpa query database berulang.
            </p>
            <p className="text-slate-400">
              2. <strong>Prepared Statement (Anti SQL Injection):</strong> Parameter query `$1, $2` pada database/sqlx.
            </p>
            <p className="text-slate-400">
              3. <strong>Port 5432 & SSL:</strong> Koneksi PostgreSQL NeonDB dienkripsi TLS/SSL (sslmode=require).
            </p>
          </div>
        </div>

        <div className="px-6 py-3 border-t border-white/60 flex justify-end bg-white/45 backdrop-blur-md">
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white/65 hover:bg-white border border-white/80 rounded-xl cursor-pointer transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
