"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail, Lock, LogIn, ArrowLeft, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { verifyLogin, isSetupComplete } from "../../../../lib/demoAuthState";

export default function StaffLoginPage() {
  const router = useRouter();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!identifier || !password) {
      setError("Please enter both username/email and password.");
      return;
    }

    setError("");
    setIsLoading(true);

    // TODO (Backend Integration):
    // 1. Call REST API /api/auth/staff/login
    // 2. Expect JWT token in response
    // 3. Store JWT in HttpOnly cookie or secure storage
    // 4. Redirect to Admin Dashboard (Member 3's task)

    try {
      // DEMO ONLY OVERRIDE
      // Since the backend doesn't exist, we use our local frontend storage for the demo.
      
      const normalizedId = identifier.trim();

      // 1. Check for temporary first-time setup credentials
      if (normalizedId === "admin#123" && password === "adminpass123") {
        router.push('/auth/staff/setup');
        return;
      }

      // 2. Check for the hardcoded normal demo staff login
      if (normalizedId === "adminportal@gmail.com" && password === "admin123") {
        router.push('/admin/dashboard');
        return;
      }

      // 3. Normal Login Check against registered accounts
      const isValid = verifyLogin(normalizedId, password);
      
      if (!isValid) {
        throw new Error("Invalid username/email or password.");
      }

      // On success (e.g. backend returns 200 with HttpOnly cookie)
      router.push('/admin/dashboard');
    } catch (err: any) {
      setError(err.message || "An error occurred during login.");
    } finally {
      setIsLoading(false);
    }
  };

  const resetDemoState = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('staffSetupCompleted');
      localStorage.removeItem('staffRegisteredUsername');
      localStorage.removeItem('staffRegisteredEmail');
      localStorage.removeItem('staffRegisteredPassword');
      // also clear the old key if it exists
      localStorage.removeItem('qmenu_demo_staff_account');
      setIdentifier("");
      setPassword("");
      setError("");
      alert("Demo state has been reset! You can now log in with admin#123 / adminpass123");
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-10">
          <div className="w-16 h-16 bg-[#1a1a1a] border border-[#333] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <span className="text-2xl font-bold text-[#eec777]">Q</span>
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">Staff Portal</h1>
          <p className="text-gray-400">Sign in to manage orders and restaurant settings.</p>
        </div>

        <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Username or Email</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder=""
                  autoComplete="off"
                  className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between items-center mb-2">
                <label className="block text-sm font-medium text-gray-400">Password</label>
                <Link
                  href="/auth/staff/forgot-password"
                  className="text-sm text-[#eec777] hover:text-[#d5b062] transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder=""
                  autoComplete="new-password"
                  className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-12 text-white outline-none transition-colors"
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300 transition-colors focus:outline-none"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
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
                <>
                  <LogIn className="w-5 h-5" />
                  Sign In
                </>
              )}
            </button>
          </form>
        </div>

        {/* Developer Reset Button */}
        <div className="mt-8 text-center">
          <button 
            type="button" 
            onClick={resetDemoState}
            className="text-xs text-gray-600 hover:text-gray-400 underline transition-colors"
          >
            [Dev Only] Reset Demo State
          </button>
        </div>
      </div>
    </div>
  );
}
