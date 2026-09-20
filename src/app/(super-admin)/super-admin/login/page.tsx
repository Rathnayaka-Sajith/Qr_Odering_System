"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Utensils, ShieldCheck, Sparkles } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  
  // State for Super Admin
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPassword, setAdminPassword] = useState("");
  const [adminError, setAdminError] = useState("");
  const [isAdminLoading, setIsAdminLoading] = useState(false);

  // State for Restaurant
  const [restEmail, setRestEmail] = useState("");
  const [restPassword, setRestPassword] = useState("");
  const [restError, setRestError] = useState("");
  const [isRestLoading, setIsRestLoading] = useState(false);

  const handleAdminSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdminLoading(true);
    setAdminError("");

    try {
      const res = await signIn("credentials", {
        email: adminEmail,
        password: adminPassword,
        redirect: false,
      });

      if (res?.error) {
        setAdminError(res.error);
        return;
      }

      router.push("/super-admin");
      router.refresh();
    } catch (error) {
      setAdminError("An unexpected error occurred");
    } finally {
      setIsAdminLoading(false);
    }
  };

  const handleRestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsRestLoading(true);
    setRestError("");

    try {
      const res = await signIn("credentials", {
        email: restEmail,
        password: restPassword,
        redirect: false,
      });

      if (res?.error) {
        setRestError(res.error);
        return;
      }

      router.push("/admin"); // Assuming restaurant dashboard is at /admin
      router.refresh();
    } catch (error) {
      setRestError("An unexpected error occurred");
    } finally {
      setIsRestLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans overflow-hidden bg-slate-50 dark:bg-[#0b1120] transition-colors duration-500">
      
      {/* Futuristic Background Elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full bg-gradient-to-br from-blue-400/20 to-purple-500/20 blur-[100px] mix-blend-normal dark:mix-blend-screen" />
        <div className="absolute top-[20%] -right-[10%] w-[40%] h-[60%] rounded-full bg-gradient-to-bl from-orange-400/20 to-amber-600/20 blur-[120px] mix-blend-normal dark:mix-blend-screen" />
        <div className="absolute -bottom-[20%] left-[20%] w-[60%] h-[50%] rounded-full bg-gradient-to-tr from-teal-400/20 to-blue-600/20 blur-[120px] mix-blend-normal dark:mix-blend-screen" />
      </div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-5xl">
        <div className="flex justify-center mb-10">
          <div className="relative group cursor-default">
            <div className="absolute -inset-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-[2rem] blur opacity-75 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative w-20 h-20 bg-slate-900/80 backdrop-blur-xl border border-white/20 rounded-[2rem] flex items-center justify-center shadow-2xl">
              <span className="text-transparent bg-clip-text bg-gradient-to-br from-blue-400 to-purple-400 font-black text-4xl flex items-center gap-1">
                Q
                <Sparkles className="w-5 h-5 text-blue-400" />
              </span>
            </div>
          </div>
        </div>
        
        <div className="max-w-md mx-auto">
          {/* Super Admin Login Box (Glassmorphic) */}
          <div className="relative group rounded-3xl transition-all duration-500 hover:-translate-y-2">
            <div className="absolute -inset-0.5 bg-gradient-to-br from-blue-500/30 to-purple-600/30 rounded-3xl blur opacity-0 group-hover:opacity-100 transition duration-500"></div>
            <div className="relative h-full bg-white/40 dark:bg-slate-900/50 backdrop-blur-2xl py-10 px-6 sm:px-10 border border-white/40 dark:border-white/10 shadow-[0_8px_32px_0_rgba(0,0,0,0.1)] dark:shadow-[0_8px_32px_0_rgba(0,0,0,0.4)] rounded-3xl flex flex-col">
              <div className="text-center mb-8">
                <div className="mx-auto w-14 h-14 bg-gradient-to-br from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mb-6 shadow-lg shadow-blue-500/30 border border-white/20">
                  <ShieldCheck className="w-7 h-7 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
                  Welcome Super Admin
                </h2>
                <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 font-medium">
                  Sign in to the platform administration
                </p>
              </div>

              <form className="space-y-6 flex-1 flex flex-col" onSubmit={handleAdminSubmit}>
                {adminError && (
                  <div className="bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 px-4 py-3 rounded-xl text-sm backdrop-blur-md flex items-center">
                    <span className="flex-1">{adminError}</span>
                  </div>
                )}
                
                <div className="space-y-5 flex-1">
                  <div>
                    <label htmlFor="admin-email" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Email address
                    </label>
                    <input
                      id="admin-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      className="block w-full px-5 py-3.5 bg-white/50 dark:bg-black/20 border border-slate-200/50 dark:border-white/10 rounded-xl shadow-inner placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all backdrop-blur-md sm:text-sm font-medium"
                      placeholder="admin@example.com"
                    />
                  </div>

                  <div>
                    <label htmlFor="admin-password" className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">
                      Password
                    </label>
                    <input
                      id="admin-password"
                      name="password"
                      type="password"
                      autoComplete="current-password"
                      required
                      value={adminPassword}
                      onChange={(e) => setAdminPassword(e.target.value)}
                      className="block w-full px-5 py-3.5 bg-white/50 dark:bg-black/20 border border-slate-200/50 dark:border-white/10 rounded-xl shadow-inner placeholder-slate-400 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all backdrop-blur-md sm:text-sm font-medium"
                      placeholder="••••••••"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <button
                    type="submit"
                    disabled={isAdminLoading}
                    className="w-full flex justify-center py-3.5 px-4 rounded-xl shadow-[0_0_20px_rgba(59,130,246,0.3)] text-sm font-bold text-white bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 transform hover:scale-[1.02] border border-white/20"
                  >
                    {isAdminLoading ? "Signing in..." : "Sign in as Admin"}
                  </button>
                </div>
              </form>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
