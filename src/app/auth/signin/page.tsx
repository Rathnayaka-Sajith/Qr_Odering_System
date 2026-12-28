"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Lock, LogIn, Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";
import { DEFAULT_RESTAURANT_ID } from "@/lib/customer-config";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        email,
        password,
        redirect: false,
      });

      if (res?.error) {
        setError("Invalid email or password");
      } else {
        const searchParams = new URLSearchParams(window.location.search);
        const restaurantId =
          searchParams.get("restaurantId")?.trim() || DEFAULT_RESTAURANT_ID;
        router.push(`/${encodeURIComponent(restaurantId)}/menu`);
        router.refresh();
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
          <button onClick={() => router.back()} className="glass-btn-icon w-10 h-10 rounded-full flex items-center justify-center mr-4">
            <ArrowLeft className="w-5 h-5 text-current" />
          </button>
          <span className="font-bold text-xl">Sign In</span>
        </div>

        <div className="px-8 py-6 flex-grow flex flex-col justify-center">
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-bold text-[#eec777] mb-2">Welcome Back!</h1>
            <p className="text-gray-400 text-sm">Sign in to earn rewards, save your favorite meals, and checkout faster.</p>
          </div>

          {error && (
            <div className="bg-red-500/10 border border-red-500/50 text-red-500 text-sm p-3 rounded-xl mb-6 text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500 transition-colors" 
                  placeholder="••••••••" 
                />
              </div>
              <div className="flex justify-end mt-2">
                <Link href="/auth/forgot-password" className="text-sm font-medium text-[#eec777] hover:underline">Forgot password?</Link>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="glass-btn-primary w-full font-bold py-3.5 rounded-full flex items-center justify-center gap-2 transition-all mt-8 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><LogIn className="w-5 h-5 text-current" /> Sign In</>}
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-400">
            Don&apos;t have an account?{" "}
            <Link href="/auth/register" className="font-bold text-[#eec777] hover:underline">Register here</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
