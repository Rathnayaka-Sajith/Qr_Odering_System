"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Lock, UserPlus, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ANIMATION_TIMINGS_MS, safeParseJson } from "@/lib/customer-config";

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });

      const data = await safeParseJson<{ message?: string }>(res);

      if (!res.ok) {
        setError(
          res.status === 404
            ? "Account service is currently unavailable. Please try again later."
            : data?.message || "Registration failed"
        );
      } else {
        setSuccess(true);
        setTimeout(() => {
          router.push("/auth/signin");
        }, ANIMATION_TIMINGS_MS.AUTH_REDIRECT);
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-start sm:items-center justify-center text-white">
      <div className="w-full min-h-screen sm:min-h-0 sm:h-[850px] sm:w-[400px] sm:rounded-[40px] shadow-2xl bg-[#111111] border-0 sm:border border-[#222] relative flex flex-col">
        {/* Header */}
        <div className="px-6 py-6 flex items-center border-b border-[#222]">
          <Link href="/auth/signin" className="glass-btn-icon w-10 h-10 rounded-full flex items-center justify-center mr-4">
            <ArrowLeft className="w-5 h-5 text-current" />
          </Link>
          <span className="font-bold text-xl">Create Account</span>
        </div>

        <div className="px-8 py-6 flex-grow flex flex-col justify-center">
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-bold text-[#eec777] mb-2">Join Us!</h1>
            <p className="text-gray-400 text-sm">Create an account to start earning rewards and tracking your orders.</p>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-3 rounded-xl mb-6 text-center animate-in fade-in">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-emerald-500/10 border border-emerald-500/50 text-emerald-500 text-sm p-3 rounded-xl mb-6 text-center animate-in fade-in">
              Account created successfully! Redirecting to sign in...
            </div>
          )}

          <form onSubmit={handleRegister} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Full Name</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <UserPlus className="h-5 w-5 text-gray-500" />
                </div>
                <input 
                  type="text" 
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500 transition-colors" 
                  placeholder="John Doe" 
                  disabled={isLoading || success}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-500" />
                </div>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500 transition-colors" 
                  placeholder="you@example.com" 
                  disabled={isLoading || success}
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-500" />
                </div>
                <input 
                  type="password" 
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500 transition-colors" 
                  placeholder="Create a password" 
                  disabled={isLoading || success}
                />
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading || success}
              className="glass-btn-primary w-full font-bold py-3.5 rounded-full flex items-center justify-center gap-2 transition-all mt-8 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><UserPlus className="w-5 h-5 text-current" /> Register</>}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-400">
            Already have an account?{" "}
            <Link href="/auth/signin" className="font-bold text-[#eec777] hover:underline">Sign In</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
