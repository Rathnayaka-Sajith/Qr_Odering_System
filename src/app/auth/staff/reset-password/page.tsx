"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { updatePassword } from "../../../../lib/demoAuthState";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }
    
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    
    setError("");
    setIsLoading(true);

    // TODO (Backend Integration):
    // 1. Call REST API /api/auth/staff/reset-password
    // 2. Pass `token` and `newPassword`
    
    try {
      const response = await fetch('/api/auth/staff/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password })
      });

      if (!response.ok) {
        throw new Error("Failed to reset password. The link might be expired or backend is not implemented.");
      }
      
      // DEMO ONLY: Update in-memory state
      updatePassword(password);
      
      setIsSuccess(true);
      
      // Auto redirect to login after 3 seconds
      setTimeout(() => {
        router.push('/auth/staff/login');
      }, 3000);
      
    } catch (err: any) {
      setError(err.message || "Failed to reset password. The link might be expired.");
    } finally {
      setIsLoading(false);
    }
  };

  if (!token) {
    return (
      <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl text-center">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Invalid Reset Link</h2>
        <p className="text-gray-400 mb-6">
          This password reset link is invalid or has expired. Please request a new one.
        </p>
        <Link 
          href="/auth/staff/forgot-password"
          className="block w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-3.5 rounded-xl transition-colors"
        >
          Request New Link
        </Link>
      </div>
    );
  }

  if (isSuccess) {
    return (
      <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl text-center">
        <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-8 h-8 text-emerald-500" />
        </div>
        <h2 className="text-2xl font-bold text-white mb-2">Password Reset!</h2>
        <p className="text-gray-400 mb-6">
          Your password has been successfully updated. You will be redirected to the login page momentarily.
        </p>
        <div className="flex justify-center">
          <Loader2 className="w-6 h-6 text-[#eec777] animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
      <form onSubmit={handleReset} className="space-y-5">
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">New Password</label>
          <div className="relative">
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
            <input 
              type="password" 
              value={password}
              onChange={(e) => setPassword(e.target.value)}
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
            <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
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
          {isLoading ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : (
            "Update Password"
          )}
        </button>
      </form>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />
      
      <div className="w-full max-w-md relative z-10">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-white mb-2">Create New Password</h1>
          <p className="text-gray-400">
            Please enter your new password below.
          </p>
        </div>

        <Suspense fallback={
          <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-[#eec777]" />
          </div>
        }>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
