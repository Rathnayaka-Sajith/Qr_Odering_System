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
    <div className="min-h-screen bg-gray-100 flex items-center justify-center">
      <div className="w-full h-full sm:h-[850px] sm:w-[400px] sm:rounded-[40px] shadow-2xl bg-white relative flex flex-col">
        {/* Header */}
        <div className="px-6 py-6 flex items-center">
          <button onClick={() => router.back()} className="mr-4">
            <ArrowLeft className="w-6 h-6 text-gray-800" />
          </button>
          <span className="font-bold text-xl">Sign In</span>
        </div>

        <div className="px-8 py-6 flex-grow flex flex-col justify-center">
          <div className="mb-10 text-center">
            <h1 className="text-3xl font-bold text-[#49278a] mb-2">Welcome Back!</h1>
            <p className="text-gray-500 text-sm">Sign in to earn rewards, save your favorite meals, and checkout faster.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                  type="email" 
                  required
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl focus:ring-[#49278a] focus:border-[#49278a] bg-gray-50" 
                  placeholder="you@example.com" 
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input 
                  type="password" 
                  required
                  className="block w-full pl-10 pr-3 py-3 border border-gray-200 rounded-xl focus:ring-[#49278a] focus:border-[#49278a] bg-gray-50" 
                  placeholder="••••••••" 
                />
              </div>
              <div className="flex justify-end mt-2">
                <a href="#" className="text-sm font-medium text-[#49278a] hover:underline">Forgot password?</a>
              </div>
            </div>

            <button 
              type="submit" 
              className="w-full bg-[#49278a] hover:bg-[#3d2073] text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-colors mt-8"
            >
              <LogIn className="w-5 h-5" /> Sign In
            </button>
          </form>

          <div className="mt-8 text-center text-sm text-gray-600">
            Don't have an account?{" "}
            <a href="#" className="font-bold text-[#49278a] hover:underline">Register here</a>
          </div>
        </div>
      </div>
    </div>
  );
}
