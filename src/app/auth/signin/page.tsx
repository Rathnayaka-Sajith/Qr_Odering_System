"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Lock, LogIn } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SignInPage() {
  const router = useRouter();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    // Simulate login then go back
    router.back(); 
  };

  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-start sm:items-center justify-center text-white">
      <div className="w-full min-h-screen sm:min-h-0 sm:h-[850px] sm:w-[400px] sm:rounded-[40px] shadow-2xl bg-[#111111] border-0 sm:border border-[#222] relative flex flex-col">
        {/* Header */}
        <div className="px-6 py-6 flex items-center border-b border-[#222]">
          <button onClick={() => router.back()} className="p-3 -m-3 mr-4">
            <ArrowLeft className="w-6 h-6 text-gray-300" />
          </button>
          <span className="font-bold text-xl">Sign In</span>
        </div>

        <div className="px-8 py-6 flex-grow flex flex-col justify-center">
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-bold text-[#eec777] mb-2">Welcome Back!</h1>
            <p className="text-gray-400 text-sm">Sign in to earn rewards, save your favorite meals, and checkout faster.</p>
          </div>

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
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500" 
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
                  className="block w-full pl-10 pr-3 py-3 border border-[#333] rounded-xl focus:ring-[#eec777] focus:border-[#eec777] bg-[#1e1e1e] text-white placeholder-gray-500" 
                  placeholder="••••••••" 
                />
              </div>
              <div className="flex justify-end mt-2">
                <a href="#" className="text-sm font-medium text-[#eec777] hover:underline">Forgot password?</a>
              </div>
            </div>

            <button 
              type="submit" 
              className="w-full bg-[#eec777] hover:bg-[#d5b062] text-black font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8"
            >
              <LogIn className="w-5 h-5" /> Sign In
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-400">
            Don't have an account?{" "}
            <a href="#" className="font-bold text-[#eec777] hover:underline">Register here</a>
          </div>
        </div>
      </div>
    </div>
  );
}
