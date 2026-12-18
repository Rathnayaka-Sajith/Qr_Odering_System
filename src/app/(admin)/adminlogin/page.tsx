'use client';

import { SkeletonBlock } from '@/components/admin/AdminSkeleton';

import { useState, useEffect } from 'react';
<<<<<<< HEAD
import { Mail, Lock, Eye, EyeOff, UtensilsCrossed, AlertCircle } from 'lucide-react';

=======
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, UtensilsCrossed, Loader2, AlertCircle } from 'lucide-react';
import { signIn, getSession } from 'next-auth/react';
>>>>>>> 81a4ccf (change resurant registation information)

export default function AdminLoginPage() {

  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [firstLogin, setFirstLogin] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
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

    if (!email.trim() || !password) {
      setError('Please enter both username/email and password.');
      setLoading(false);
      return;
    }

    try {
<<<<<<< HEAD
      const id = email.trim();
      if (firstLogin && (!newPassword || newPassword !== confirmation)) {
        setError('Enter and confirm your new password.');
        setLoading(false);
        return;
      }
      const res = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: id, password, newPassword: firstLogin ? newPassword : undefined }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || 'Invalid email or password.');
=======
      const result = await signIn('credentials', {
        redirect: false,
        email: email.trim(),
        password,
      });

      if (result?.error) {
        setError(result.error);
>>>>>>> 81a4ccf (change resurant registation information)
        setLoading(false);
        return;
      }

<<<<<<< HEAD
      const data = await res.json();
      if (data.mustChangePassword) {
        setFirstLogin(true);
        setLoading(false);
        return;
      }
      window.location.replace('/dashboard');
    } catch (err) {
=======
      const session = await getSession();
      if (session?.user?.mustChangePassword) {
        router.push('/restaurant/change-password');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch {
>>>>>>> 81a4ccf (change resurant registation information)
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-orange-50/40 to-orange-100/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 overflow-hidden relative p-4">
      {/* Animated Background Blobs - Unified Orange Brand Color */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-500/20 dark:bg-orange-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-orange-400/20 dark:bg-orange-600/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-orange-500/15 dark:bg-orange-700/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />

      <div className="glass-modal rounded-3xl p-8 max-w-md w-full relative z-10 animate-scaleIn border border-white/20 dark:border-white/10 shadow-2xl">
        
        <div className="flex flex-col items-center mb-8 mt-2">
          <div className="w-16 h-16 bg-orange-600 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-orange-600/30 transition-transform duration-300 hover:scale-105">
            <UtensilsCrossed className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Admin Portal</h1>
          <p className="text-gray-600 dark:text-gray-300 text-center">{firstLogin ? 'Choose your own password to finish signing in.' : 'Sign in to manage your restaurant'}</p>
        </div>

        {error && (
          <div className="mb-6 p-3.5 bg-red-500/10 border border-red-500/20 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn flex items-center gap-2.5">
            <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            <span className="text-gray-800 dark:text-gray-200 font-medium">{error}</span>
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5" htmlFor="email">
              Username or Email
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Mail className="h-5 w-5 text-gray-400 dark:text-gray-300" />
              </div>
              <input
                readOnly={firstLogin}
                id="email"
                type="text"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                className="glass-input block w-full pl-11 pr-3.5 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                placeholder="Username or email"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-200 mb-1.5" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                <Lock className="h-5 w-5 text-gray-400 dark:text-gray-300" />
              </div>
              <input
                readOnly={firstLogin}
                id="password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                className="glass-input block w-full pl-11 pr-11 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:hover:text-white transition-colors"
              >
                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {firstLogin && (
            <>
              <label className="block">New password
                <input className="glass-input block w-full rounded-xl p-3" type="password" autoComplete="new-password" minLength={8} required value={newPassword} onChange={e => setNewPassword(e.target.value)} />
              </label>
              <label className="block">Confirm new password
                <input className="glass-input block w-full rounded-xl p-3" type="password" autoComplete="new-password" required value={confirmation} onChange={e => setConfirmation(e.target.value)} />
              </label>
            </>
          )}
          <button
            type="submit"
            disabled={loading}
            aria-busy={loading}
            className="w-full flex justify-center items-center bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-xl py-3 px-4 shadow-lg shadow-orange-600/30 hover:shadow-orange-600/40 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-600 disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:scale-100 disabled:text-gray-100 mt-2"
          >
            {loading ? (
              <>
                <span role="status" className="sr-only">Signing in</span>
                <SkeletonBlock className="h-6 w-24 !bg-white/30" />
              </>
            ) : (
              firstLogin ? 'Save password and sign in' : 'Sign In'
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
