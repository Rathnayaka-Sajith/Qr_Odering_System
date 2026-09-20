"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail, Lock, User, CheckCircle2, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";
import { completeSetup } from "../../../../lib/demoAuthState";

export default function StaffAccountSetupPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // We intentionally allow the user to reach this page even if setup is complete
  // so they can test the admin#123 flow multiple times without bouncing back.

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.includes('@')) {
      setError("Please enter a valid email address.");
      return;
    }

    if (!username.trim()) {
      setError("Please enter a username.");
      return;
    }

    if (username.trim() === "admin#123") {
      setError("You cannot use the temporary username. Please choose a new one.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setIsLoading(true);

    try {
      // Simulate slight network delay
      await new Promise(r => setTimeout(r, 600));

      // DEMO ONLY: Save to local storage
      completeSetup(email, username, password);

      // Redirect to the dashboard
      router.push('/admin/dashboard');
    } catch (err: any) {
      setError(err.message || "An error occurred during setup.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#111111] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-[#eec777]/5 rounded-full blur-[100px] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#1a1a1a] border border-[#333] rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-xl">
            <CheckCircle2 className="w-8 h-8 text-[#eec777]" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">First-Time Account Setup</h1>
          <p className="text-gray-400">Please complete your staff account profile to continue.</p>
        </div>

        <div className="bg-[#1a1a1a] border border-[#333] rounded-3xl p-8 shadow-2xl">
          <form onSubmit={handleSetup} className="space-y-5">

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Gmail / Email Address</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  autoComplete="email"
                  className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">New Username</label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Choose a username"
                  autoComplete="username"
                  className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-4 text-white outline-none transition-colors"
                  disabled={isLoading}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">New Password</label>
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
              <p className="text-xs text-gray-500 mt-2">Minimum 8 characters.</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder=""
                  autoComplete="new-password"
                  className="w-full bg-[#111111] border border-[#333] focus:border-[#eec777]/50 rounded-xl py-3.5 pl-12 pr-12 text-white outline-none transition-colors"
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
              className="w-full bg-[#eec777] hover:bg-[#d5b062] active:scale-95 disabled:opacity-70 disabled:active:scale-100 text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all mt-6"
            >
              {isLoading ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  Complete Setup
                </>
              )}
            </button>
          </form>
        </div>
        
        {/* Helper Note for the DEMO */}
        <div className="mt-8 text-center text-xs text-gray-600">
          <p>DEMO ONLY: Account details are stored locally.</p>
        </div>
      </div>
    </div>
  );
}
