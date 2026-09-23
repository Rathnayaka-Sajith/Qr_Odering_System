'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, UtensilsCrossed, Loader2 } from 'lucide-react';
import { verifyLogin } from '../../../lib/demoAuthState';

export default function AdminLoginPage() {
  const router = useRouter();
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Force fields to be empty on mount/refresh
  useEffect(() => {
    setEmail('');
    setPassword('');
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Simulate network request
      setTimeout(() => {
        const id = email.trim();
        
        if (id === 'admin#123' && password === 'adminpass123') {
          router.push('/auth/staff/setup');
        } else if (id === 'adminportal@gmail.com' && password === 'admin123') {
          router.push('/dashboard');
        } else if (verifyLogin(id, password)) {
          router.push('/dashboard');
        } else {
          setError('Invalid username/email or password.');
          setLoading(false);
        }
      }, 500);
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-orange-50/50 to-amber-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 overflow-hidden relative p-4">
      {/* Animated Background Blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-500/20 dark:bg-orange-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-amber-500/20 dark:bg-amber-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-orange-400/15 dark:bg-orange-600/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />

      <div className="glass-modal rounded-3xl p-8 max-w-md w-full relative z-10 animate-scaleIn border border-white/20 dark:border-white/10 shadow-2xl">
        
        <div className="flex flex-col items-center mb-8 mt-2">
          <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-orange-500/30 transition-transform duration-300 hover:scale-105">
            <UtensilsCrossed className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Admin Portal</h1>
          <p className="text-gray-500 dark:text-gray-400 text-center">Sign in to manage your restaurant</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="email">
              Username or Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
                className="glass-input block w-full pl-10 pr-3 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                placeholder="Username or email"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400" />
              </div>
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                minLength={8}
                autoComplete="current-password"
                className="glass-input block w-full pl-10 pr-10 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                placeholder="••••••••"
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
          </div>

          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                id="remember-me"
                name="remember-me"
                type="checkbox"
                className="h-4 w-4 rounded border-white/30 dark:border-white/10 text-orange-500 focus:ring-orange-500 dark:bg-white/5"
              />
              <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                Remember me
              </label>
            </div>
            <div className="text-sm">
              <button type="button" onClick={() => router.push('/auth/staff/forgot-password')} className="font-medium text-orange-500 hover:text-orange-600 dark:hover:text-orange-400">
                Forgot password?
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex justify-center items-center bg-orange-500 hover:bg-orange-600 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-70 disabled:cursor-not-allowed disabled:hover:scale-100 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Please wait...
              </>
            ) : (
              'Sign In'
            )}
          </button>
        </form>
        {/* Developer Reset Button */}
        <div className="mt-8 text-center">
          <button 
            type="button" 
            onClick={() => {
              if (typeof window !== 'undefined') {
                localStorage.removeItem('staffSetupCompleted');
                localStorage.removeItem('staffRegisteredUsername');
                localStorage.removeItem('staffRegisteredEmail');
                localStorage.removeItem('staffRegisteredPassword');
                localStorage.removeItem('qmenu_demo_staff_account');
                alert("Demo state has been reset! You can now log in with admin#123 / adminpass123 to start fresh.");
                window.location.reload();
              }
            }}
            className="text-xs text-gray-400 hover:text-gray-300 underline transition-colors"
          >
            [Dev Only] Reset Demo State
          </button>
        </div>
      </div>
    </div>
  );
}
