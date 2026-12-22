"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Mail, ArrowLeft, Send, Loader2, CheckCircle2, Lock, KeyRound, RefreshCw, Eye, EyeOff } from "lucide-react";

type Step = 'email' | 'otp' | 'password' | 'success';

// Password recovery API (server is the authority for codes, expiry and attempts).
async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // OTP State
  const [otpFields, setOtpFields] = useState<string[]>(Array(6).fill(""));
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [timeLeft, setTimeLeft] = useState(60);
  // Set when the server says this code can no longer be used (expired, replaced, too many tries).
  const [codeDead, setCodeDead] = useState(false);

  // Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // --- TIMER LOGIC ---
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (step === 'otp' && timeLeft > 0) {
      timer = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [step, timeLeft]);

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Asks the server for a code. Used by the email step and by "New Code".
  const requestCode = async () => {
    const { ok, data } = await postJson('/api/admin/auth/forgot-password', { email: email.trim().toLowerCase() });
    if (!ok) throw new Error(data.error || "Could not send a code. Please try again.");
    setTimeLeft(typeof data.expiresInSeconds === 'number' ? data.expiresInSeconds : 60);
    setCodeDead(false);
    setOtpFields(Array(6).fill(""));
  };

  const requestNewCode = async () => {
    setError("");
    setIsLoading(true);
    try {
      await requestCode();
      setTimeout(() => {
        otpRefs.current[0]?.focus();
      }, 50);
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : "An error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const goBack = () => {
    if (step === 'email') router.push('/adminlogin');
    else if (step === 'otp') setStep('email');
    else if (step === 'password') setStep('otp');
    setError("");
  };

  // --- STEP 1: EMAIL ---
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !email.includes('@')) {
      setError("Please enter a valid email address.");
      return;
    }
    setError("");
    setIsLoading(true);

    try {
      await requestCode();
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : "An error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- STEP 2: OTP ---
  const handleOtpChange = (index: number, value: string) => {
    if (!/^[0-9]*$/.test(value)) return;

    const newFields = [...otpFields];
    newFields[index] = value;
    setOtpFields(newFields);

    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !otpFields[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (!pastedData) return;

    const newFields = [...otpFields];
    for (let i = 0; i < pastedData.length; i++) {
      newFields[i] = pastedData[i];
    }
    setOtpFields(newFields);

    const focusIndex = Math.min(pastedData.length, 5);
    otpRefs.current[focusIndex]?.focus();
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (timeLeft === 0) {
      setError("Reset code expired.");
      return;
    }

    const code = otpFields.join('');
    if (code.length < 6) {
      setError("Please enter the 6-digit code.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const { ok, data } = await postJson('/api/admin/auth/forgot-password/verify', { code });
      if (!ok) {
        if (['CODE_EXPIRED', 'CODE_INVALID', 'TOO_MANY_ATTEMPTS'].includes(data.code)) setCodeDead(true);
        setOtpFields(Array(6).fill(""));
        throw new Error(data.error || "Invalid reset code. Please try again.");
      }

      setStep('password');
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : "Invalid code.");
    } finally {
      setIsLoading(false);
    }
  };

  // --- STEP 3: NEW PASSWORD ---
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!/[A-Za-z]/.test(newPassword) || !/[0-9]/.test(newPassword)) {
      setError("Password must contain at least one letter and one number.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      const { ok, status, data } = await postJson('/api/admin/auth/reset-password', {
        password: newPassword,
        confirmPassword,
      });
      if (status === 401) {
        // Reset authorization missing or expired: start again from the email step.
        setStep('email');
        throw new Error(data.error || "Your reset session has expired. Request a new code.");
      }
      if (!ok) throw new Error(data.error || "Could not update your password.");

      setStep('success');
    } catch (err: unknown) {
      setError(err instanceof Error && err.message ? err.message : "An error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  const getHeaderInfo = () => {
    if (step === 'email') return { title: 'Reset Password', subtitle: "Enter your staff email address and we'll send you a 6-digit verification code." };
    if (step === 'otp') return { title: 'Enter Reset Code', subtitle: `We've sent a 6-digit code to ${email.replace(/(.{2})(.*)(?=@)/, "$1***")}` };
    if (step === 'password') return { title: 'Create New Password', subtitle: "Please enter your new secure password below." };
    return { title: 'Password Changed Successfully', subtitle: "Your password has been updated. You can now log in." };
  };

  const { title, subtitle } = getHeaderInfo();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-orange-50/50 to-amber-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 overflow-hidden relative p-4">
      {/* Animated Background Blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-500/20 dark:bg-orange-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-amber-500/20 dark:bg-amber-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-orange-400/15 dark:bg-orange-600/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />

      <div className="glass-modal rounded-3xl p-8 max-w-md w-full relative z-10 animate-scaleIn border border-white/20 dark:border-white/10 shadow-2xl">
        {step !== 'success' && (
          <button 
            onClick={goBack}
            className="glass-btn-icon w-9 h-9 rounded-full flex items-center justify-center absolute top-6 left-6"
          >
            <ArrowLeft className="w-5 h-5 text-current" />
          </button>
        )}
        
        <div className="flex flex-col items-center mb-8 mt-2">
          {step === 'success' ? (
            <div className="w-16 h-16 bg-emerald-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-emerald-500/30 transition-transform duration-300 hover:scale-105">
              <CheckCircle2 className="w-8 h-8 text-white" />
            </div>
          ) : (
            <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-orange-500/30 transition-transform duration-300 hover:scale-105">
              <Lock className="w-8 h-8 text-white" />
            </div>
          )}
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2 text-center">{title}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-center">{subtitle}</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {error}
          </div>
        )}

        {/* STEP 1: EMAIL */}
        {step === 'email' && (
          <form onSubmit={handleEmailSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="email">
                Gmail / Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="glass-input block w-full pl-10 pr-3 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="staff@restaurant.com"
                  disabled={isLoading}
                />
              </div>
            </div>
            
            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 mt-4"
            >
              {isLoading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : <>Send Reset Code <Send className="w-4 h-4 ml-2" /></>}
            </button>
          </form>
        )}

        {/* STEP 2: OTP */}
        {step === 'otp' && (
          <form onSubmit={handleOtpSubmit} className="space-y-6">
            <div className="flex justify-between gap-2">
              {otpFields.map((val, index) => (
                <input
                  key={index}
                  ref={(el) => { otpRefs.current[index] = el; }}
                  type="text"
                  maxLength={1}
                  value={val}
                  disabled={isLoading}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(index, e)}
                  onPaste={handleOtpPaste}
                  className="w-12 h-14 glass-input border border-white/20 dark:border-white/10 focus:border-orange-500 focus:ring-2 focus:ring-orange-500 rounded-xl text-center text-xl font-bold text-gray-900 dark:text-white outline-none transition-all disabled:opacity-50"
                />
              ))}
            </div>

            <div className="flex justify-between items-center text-sm px-1">
              <span className={`${timeLeft > 0 ? 'text-gray-500 dark:text-gray-400' : 'text-red-500 dark:text-red-400'}`}>
                Code expires in {formatTime(timeLeft)}
              </span>
              {(timeLeft === 0 || codeDead) && (
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={requestNewCode}
                  className="text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 font-medium flex items-center gap-1 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> New Code
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={isLoading || timeLeft === 0 || codeDead}
              className="w-full flex justify-center items-center bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {isLoading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : "Verify Code"}
            </button>
          </form>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {step === 'password' && (
          <form onSubmit={handlePasswordSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="password">
                New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="glass-input block w-full pl-10 pr-10 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="••••••••"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">At least 8 characters, with at least one letter and one number.</p>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="confirmPassword">
                Confirm New Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <KeyRound className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="glass-input block w-full pl-10 pr-10 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="••••••••"
                  disabled={isLoading}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full flex justify-center items-center bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 mt-4"
            >
              {isLoading ? <Loader2 className="w-5 h-5 mr-2 animate-spin" /> : "Update Password"}
            </button>
          </form>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 'success' && (
          <button
            onClick={() => router.push('/adminlogin')}
            className="w-full flex justify-center items-center bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 mt-4"
          >
            Go to Login
          </button>
        )}

      </div>
    </div>
  );
}
