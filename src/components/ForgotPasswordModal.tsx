import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Mail, 
  KeyRound, 
  Lock, 
  CheckCircle2, 
  AlertCircle, 
  ArrowRight, 
  RotateCw, 
  ShieldCheck, 
  Sparkles,
  Eye,
  EyeOff
} from 'lucide-react';
import { getRegisteredUsers, updateUserPassword } from '../utils/userAccounts';

interface ForgotPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialEmail?: string;
  onPasswordResetSuccess: (email: string, message: string) => void;
}

export const ForgotPasswordModal: React.FC<ForgotPasswordModalProps> = ({
  isOpen,
  onClose,
  initialEmail = '',
  onPasswordResetSuccess,
}) => {
  const [step, setStep] = useState<'email' | 'otp' | 'new_password'>('email');
  const [email, setEmail] = useState('');
  const [otpCode, setOtpCode] = useState(['', '', '', '', '', '']);
  const [generatedOtp, setGeneratedOtp] = useState<string>('');
  const [simulatedEmailNotification, setSimulatedEmailNotification] = useState<string | null>(null);
  const [timer, setTimer] = useState<number>(60);
  const [canResend, setCanResend] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const otpInputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (isOpen) {
      setStep('email');
      setEmail(initialEmail);
      setOtpCode(['', '', '', '', '', '']);
      setGeneratedOtp('');
      setSimulatedEmailNotification(null);
      setNewPassword('');
      setConfirmPassword('');
      setErrorMessage(null);
      setIsLoading(false);
      setTimer(60);
      setCanResend(false);
    }
  }, [isOpen, initialEmail]);

  // Resend Countdown Timer
  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (step === 'otp' && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [step, timer]);

  if (!isOpen) return null;

  // Step 1: Send OTP to Email
  const handleSendOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMessage('Harap masukkan alamat email Anda.');
      return;
    }

    const users = getRegisteredUsers();
    const existing = users.find(u => u.email.trim().toLowerCase() === cleanEmail);
    if (!existing) {
      setErrorMessage('Alamat email belum terdaftar di sistem. Periksa kembali atau buat akun baru.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      // Generate a secure 6-digit random OTP
      const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(randomCode);
      setSimulatedEmailNotification(randomCode);
      setStep('otp');
      setTimer(60);
      setCanResend(false);
      setOtpCode(['', '', '', '', '', '']);
    }, 500);
  };

  // Step 2: Handle OTP Digit Inputs
  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newOtp = [...otpCode];
    newOtp[index] = value.slice(-1);
    setOtpCode(newOtp);

    // Auto-advance to next input
    if (value && index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpCode[index] && index > 0) {
      otpInputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const enteredOtp = otpCode.join('');
    if (enteredOtp.length < 6) {
      setErrorMessage('Harap masukkan seluruh 6 digit kode OTP verifikasi.');
      return;
    }

    if (enteredOtp !== generatedOtp) {
      setErrorMessage('Kode OTP salah atau telah kadaluarsa. Silakan periksa kembali email Anda.');
      return;
    }

    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setStep('new_password');
    }, 400);
  };

  const handleResendOtp = () => {
    if (!canResend) return;
    setErrorMessage(null);
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      const randomCode = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(randomCode);
      setSimulatedEmailNotification(randomCode);
      setTimer(60);
      setCanResend(false);
      setOtpCode(['', '', '', '', '', '']);
    }, 400);
  };

  // Step 3: Save New Password
  const handleSaveNewPassword = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (newPassword.length < 6) {
      setErrorMessage('Kata sandi baru minimal harus 6 karakter.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok. Harap periksa kembali.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      const success = updateUserPassword(email.trim().toLowerCase(), newPassword);
      if (success) {
        onPasswordResetSuccess(
          email.trim().toLowerCase(),
          'Kata sandi Anda berhasil diperbarui! Silakan masuk dengan kata sandi baru Anda.'
        );
        onClose();
      } else {
        setErrorMessage('Gagal memperbarui kata sandi. Silakan coba kembali.');
      }
    }, 500);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-md glass-modal rounded-3xl overflow-hidden transition-all">
        <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-white/85 to-transparent pointer-events-none z-10" />
        {/* Header Bar */}
        <div className="p-6 pb-4 bg-gradient-to-r from-slate-900/95 via-indigo-950/95 to-slate-900/95 text-white relative">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2.5">
              <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center">
                <KeyRound className="w-4 h-4 text-indigo-300" />
              </div>
              <div>
                <h3 className="text-base font-black tracking-tight text-white">Reset Kata Sandi</h3>
                <p className="text-[11px] text-slate-300">Verifikasi Email & Kode OTP</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Step Progress Indicators */}
          <div className="flex items-center space-x-2 mt-4 pt-3 border-t border-white/10 text-[11px] font-bold">
            <div className={`flex items-center space-x-1.5 ${step === 'email' ? 'text-amber-300' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full glass-badge-clear-dark flex items-center justify-center text-[10px] tabular-nums ${step === 'email' ? 'text-amber-300 border-amber-300/60 font-black' : 'text-white/80'}`}>1</span>
              <span>Email</span>
            </div>
            <span className="text-white/20">&rarr;</span>
            <div className={`flex items-center space-x-1.5 ${step === 'otp' ? 'text-amber-300' : (step === 'new_password' ? 'text-emerald-300' : 'text-slate-400')}`}>
              <span className={`w-5 h-5 rounded-full glass-badge-clear-dark flex items-center justify-center text-[10px] tabular-nums ${step === 'otp' ? 'text-amber-300 border-amber-300/60 font-black' : (step === 'new_password' ? 'text-emerald-300 border-emerald-300/60 font-black' : 'text-white/80')}`}>2</span>
              <span>Kode OTP</span>
            </div>
            <span className="text-white/20">&rarr;</span>
            <div className={`flex items-center space-x-1.5 ${step === 'new_password' ? 'text-amber-300' : 'text-slate-400'}`}>
              <span className={`w-5 h-5 rounded-full glass-badge-clear-dark flex items-center justify-center text-[10px] tabular-nums ${step === 'new_password' ? 'text-amber-300 border-amber-300/60 font-black' : 'text-white/80'}`}>3</span>
              <span>Sandi Baru</span>
            </div>
          </div>
        </div>

        {/* Simulated Email Inbound Toast (Educational & Testing Preview) */}
        {simulatedEmailNotification && step !== 'email' && (
          <div className="mx-6 mt-4 p-3 rounded-2xl glass-hint-indigo shadow-sm animate-in fade-in slide-in-from-top-2">
            <div className="flex items-start space-x-2.5">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                <Mail className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-wider text-indigo-900">
                    Notifikasi Simulasi Email Masuk
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">Baru saja</span>
                </div>
                <p className="text-[11px] text-slate-700 mt-0.5">
                  Kode OTP verifikasi Anda: <strong className="font-mono text-sm tracking-widest text-indigo-700 bg-white/85 px-2 py-0.5 rounded border border-indigo-200">{simulatedEmailNotification}</strong>
                </p>
                <p className="text-[10px] text-slate-500 mt-1">
                  Berlaku selama 5 menit. Jangan bagikan kode ini kepada pihak manapun.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Modal Body Content */}
        <div className="p-6 bg-white/40 backdrop-blur-xl">
          {errorMessage && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 backdrop-blur-md border border-rose-300/60 text-rose-800 text-xs font-semibold flex items-center space-x-2 animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />
              <span className="flex-1">{errorMessage}</span>
              <button onClick={() => setErrorMessage(null)} className="font-bold text-rose-500 hover:text-rose-800 cursor-pointer">&times;</button>
            </div>
          )}

          {/* STEP 1: Masukkan Email */}
          {step === 'email' && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Masukkan alamat email yang terdaftar pada akun Anda. Kami akan mengirimkan <strong>6 digit kode OTP</strong> untuk memverifikasi kepemilikan akun.
              </p>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Alamat Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    required
                    placeholder="nama@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-3.5 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-70 mt-2"
              >
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <span>Kirim Kode OTP ke Email</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 2: Masukkan Kode OTP */}
          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="text-center">
                <p className="text-xs text-slate-600 leading-relaxed">
                  Kode verifikasi 6 digit telah dikirimkan ke alamat email:
                </p>
                <p className="text-xs font-bold text-slate-900 font-mono mt-0.5">
                  {email}
                </p>
              </div>

              {/* 6-Digit OTP Box Grid */}
              <div className="flex justify-center space-x-2.5 sm:space-x-3 my-4">
                {otpCode.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      otpInputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleOtpChange(idx, e.target.value)}
                    onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                    className="w-10 h-12 text-center text-lg font-black text-slate-900 glass-input border-2 rounded-xl focus:outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 transition-all font-mono shadow-xs"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="text-slate-500 hover:text-slate-800 font-medium cursor-pointer"
                >
                  &larr; Ganti Email
                </button>

                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={!canResend || isLoading}
                  className={`flex items-center space-x-1 font-bold ${
                    canResend 
                      ? 'text-indigo-600 hover:text-indigo-800 cursor-pointer' 
                      : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <RotateCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                  <span>{canResend ? 'Kirim Ulang Kode' : `Kirim Ulang (${timer}s)`}</span>
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading || otpCode.join('').length < 6}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] transition-all flex items-center justify-center space-x-2 shadow-lg shadow-indigo-600/20 cursor-pointer disabled:opacity-50 mt-3"
              >
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Verifikasi Kode OTP</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* STEP 3: Buat Kata Sandi Baru */}
          {step === 'new_password' && (
            <form onSubmit={handleSaveNewPassword} className="space-y-3.5">
              <div className="p-3 rounded-xl glass-hint-emerald text-emerald-900 text-xs flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold">Kode OTP terverifikasi! Silakan tentukan kata sandi baru Anda.</span>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Kata Sandi Baru <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Minimal 6 karakter"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Konfirmasi Kata Sandi Baru <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 glass-input rounded-xl focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/15 font-medium text-slate-900 transition-all text-xs"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3 px-4 rounded-xl text-xs font-bold text-white bg-slate-900/95 hover:bg-slate-800 border border-white/15 active:scale-[0.98] transition-all flex items-center justify-center space-x-2 shadow-lg shadow-slate-900/20 cursor-pointer disabled:opacity-70 mt-2"
              >
                {isLoading ? (
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <KeyRound className="w-4 h-4" />
                    <span>Simpan Kata Sandi & Selesai</span>
                  </>
                )}
              </button>
            </form>
          )}

          {/* RPL Architecture Explanation Box for Tugas Akhir Sidang */}
          <div className="mt-5 pt-3.5 border-t border-white/60 text-[10px] text-slate-500 leading-relaxed">
            <span className="font-bold text-slate-700">Alur PHP / MySQL (Tugas Akhir):</span> Sistem menghasilkan token OTP 6-digit & simpan ke tabel <code className="bg-white/70 px-1 py-0.5 rounded text-indigo-700">password_resets</code> dengan batas kedaluwarsa 5 menit, lalu dikirim via <code className="bg-white/70 px-1 py-0.5 rounded text-indigo-700">PHPMailer</code>.
          </div>
        </div>

      </div>
    </div>
  );
};
