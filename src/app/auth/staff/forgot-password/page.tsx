"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, ArrowLeft, Send, AlertCircle, Loader2, CheckCircle2, Lock, KeyRound, RefreshCw } from "lucide-react";
import { verifyEmailForReset, updatePassword } from "../../../../lib/demoAuthState";

type Step = 'email' | 'otp' | 'password' | 'success';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // OTP State
  const [otpFields, setOtpFields] = useState<string[]>(Array(6).fill(""));
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [demoCode, setDemoCode] = useState("123456");
  const [timeLeft, setTimeLeft] = useState(60);

  // Password State
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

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

  const generateNewDemoCode = () => {
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    setDemoCode(code);
    setTimeLeft(60);
    setOtpFields(Array(6).fill(""));
    setError("");
    setTimeout(() => {
      otpRefs.current[0]?.focus();
    }, 50);
  };

  const goBack = () => {
    if (step === 'email') router.push('/auth/staff/login');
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

    // TODO (Backend Integration): POST /api/auth/staff/forgot-password { email }
    try {
      await new Promise(r => setTimeout(r, 800));

      const normalizedEmail = email.trim().toLowerCase();
      const isValid = verifyEmailForReset(normalizedEmail);
      
      if (!isValid) {
        throw new Error("No staff account found for this email address.");
      }

      setStep('otp');
      setTimeLeft(60);
      setDemoCode("123456");
      setOtpFields(Array(6).fill(""));
    } catch (err: any) {
      setError(err.message || "An error occurred.");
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

    // TODO (Backend Integration): POST /api/auth/staff/verify-code { email, code }
    try {
      await new Promise(r => setTimeout(r, 800));

      if (code !== demoCode) {
        throw new Error("Invalid reset code. Please try again.");
      }

      setStep('password');
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: any) {
      setError(err.message || "Invalid code.");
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
    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsLoading(true);

    // TODO (Backend Integration): POST /api/auth/staff/reset-password { email, code, newPassword }
    try {
      await new Promise(r => setTimeout(r, 800));

      // Update our demo state so the user can test the new login securely
      updatePassword(newPassword);

      setStep('success');
    } catch (err: any) {
      setError(err.message || "An error occurred.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        {step !== 'success' && (
          <button
            onClick={goBack}
            className="inline-flex items-center gap-2 text-gray-400 hover:text-white transition-colors mb-8 focus:outline-none"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </button>
        )}

        {/* STEP 1: EMAIL */}
        {step === 'email' && (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Reset Password</h1>
              <p className="text-gray-400">
                Enter your staff email address and we'll send you a 6-digit verification code.
              </p>
            </div>
            <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
              <form onSubmit={handleEmailSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Gmail / Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="staff@restaurant.com"
                      className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                      disabled={isLoading}
                    />
                  </div>
                </div>
                {error && (
                  <div className="flex items-start gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg border border-red-400/20">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 disabled:opacity-70 disabled:active:scale-100 text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all mt-4"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <>Send Reset Code <Send className="w-4 h-4" /></>}
                </button>
              </form>
            </div>
          </>
        )}

        {/* STEP 2: OTP */}
        {step === 'otp' && (
          <>
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold text-white mb-2">Enter Reset Code</h1>
              <p className="text-gray-400 text-sm">
                We've sent a 6-digit code to <span className="text-white font-medium">{email.replace(/(.{2})(.*)(?=@)/, "$1***")}</span>
              </p>
            </div>

            <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
              <form onSubmit={handleOtpSubmit} className="space-y-6">

                {/* DEMO DISPLAY - DO NOT USE IN PRODUCTION */}
                <div className="bg-[#2a2a2a] border border-[#444] rounded-lg p-3 text-center mb-6">
                  <p className="text-xs text-gray-400 font-mono uppercase tracking-widest mb-1">DEMO ONLY - NOT FOR PRODUCTION</p>
                  <p className="text-lg font-bold text-[#eec777] tracking-widest">{demoCode}</p>
                </div>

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
                      className="w-12 h-14 bg-[#111111] border border-[#333] focus:border-[#eec777]/50 focus:ring-1 focus:ring-[#eec777]/50 rounded-xl text-center text-xl font-bold text-white outline-none transition-all disabled:opacity-50"
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center text-sm px-1">
                  <span className={`${timeLeft > 0 ? 'text-gray-400' : 'text-red-400'}`}>
                    Code expires in {formatTime(timeLeft)}
                  </span>
                  {timeLeft === 0 && (
                    <button
                      type="button"
                      onClick={generateNewDemoCode}
                      className="text-[#eec777] hover:text-[#d5b062] font-medium flex items-center gap-1 transition-colors"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> New Code
                    </button>
                  )}
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg border border-red-400/20">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading || timeLeft === 0}
                  className="w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 disabled:opacity-70 disabled:active:scale-100 text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify Code"}
                </button>
              </form>
            </div>
          </>
        )}

        {/* STEP 3: NEW PASSWORD */}
        {step === 'password' && (
          <>
            <div className="mb-8">
              <h1 className="text-3xl font-bold text-white mb-2">Create New Password</h1>
              <p className="text-gray-400">
                Please enter your new secure password below.
              </p>
            </div>

            <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
              <form onSubmit={handlePasswordSubmit} className="space-y-5">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">New Password</label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                      disabled={isLoading}
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-2">Must be at least 8 characters long.</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-2">Confirm New Password</label>
                  <div className="relative">
                    <KeyRound className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                      disabled={isLoading}
                    />
                  </div>
                </div>

                {error && (
                  <div className="flex items-start gap-2 text-red-400 text-sm bg-red-400/10 p-3 rounded-lg border border-red-400/20">
                    <AlertCircle className="w-5 h-5 shrink-0" />
                    <p>{error}</p>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 disabled:opacity-70 disabled:active:scale-100 text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all mt-4"
                >
                  {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Update Password"}
                </button>
              </form>
            </div>
          </>
        )}

        {/* STEP 4: SUCCESS */}
        {step === 'success' && (
          <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl text-center">
            <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="w-8 h-8 text-emerald-500" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Password Changed Successfully</h2>
            <p className="text-gray-400 mb-8 leading-relaxed">
              Your password has been updated. You can now log in to the Staff Portal using your new password.
            </p>
            <Link
              href="/auth/staff/login"
              className="block w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 text-black font-bold py-3.5 rounded-xl transition-all"
            >
              Go to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
