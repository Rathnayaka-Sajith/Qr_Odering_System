'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, UtensilsCrossed, Loader2, User, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { verifyLogin } from '../../../lib/demoAuthState';

type AuthView = 'login' | 'register' | 'forgot';

export default function AdminLoginPage() {
  const router = useRouter();
  const [view, setView] = useState<AuthView>('login');
  
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Mock registration logic
    setTimeout(() => {
      setSuccess('Registration successful! Redirecting to dashboard...');
      setTimeout(() => {
        router.push('/dashboard');
      }, 1000);
    }, 1000);
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Mock forgot password logic
    setTimeout(() => {
      setSuccess('Reset link sent to your email.');
      setLoading(false);
      setTimeout(() => {
        setView('login');
        setSuccess('');
      }, 2000);
    }, 500);
  };

  const renderHeader = () => {
    if (view === 'login') return { title: 'Admin Portal', subtitle: 'Sign in to manage your restaurant' };
    if (view === 'register') return { title: 'Create Account', subtitle: 'Register as a new administrator' };
    return { title: 'Reset Password', subtitle: "Enter your email and we'll send a link" };
  };

  const { title, subtitle } = renderHeader();

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-100 via-orange-50/50 to-amber-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 overflow-hidden relative p-4">
      {/* Animated Background Blobs */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-orange-500/20 dark:bg-orange-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-96 h-96 bg-amber-500/20 dark:bg-amber-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-96 h-96 bg-orange-400/15 dark:bg-orange-600/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />

      <div className="glass-modal rounded-3xl p-8 max-w-md w-full relative z-10 animate-scaleIn border border-white/20 dark:border-white/10 shadow-2xl">
        {view !== 'login' && (
          <button 
            onClick={() => { setView('login'); setError(''); setSuccess(''); }}
            className="absolute top-6 left-6 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-2 rounded-xl hover:bg-white/20 dark:hover:bg-white/5"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
        )}
        
        <div className="flex flex-col items-center mb-8 mt-2">
          <div className="w-16 h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-4 shadow-lg shadow-orange-500/30 transition-transform duration-300 hover:scale-105">
            <UtensilsCrossed className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{title}</h1>
          <p className="text-gray-500 dark:text-gray-400 text-center">{subtitle}</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {error}
          </div>
        )}
        
        {success && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-700 dark:text-emerald-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {success}
          </div>
        )}

        <form onSubmit={view === 'login' ? handleLogin : view === 'register' ? handleRegister : handleForgot} className="space-y-5">
          {view === 'register' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="name">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="glass-input block w-full pl-10 pr-3 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="John Doe"
                />
              </div>
            </div>
          )}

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
                className="glass-input block w-full pl-10 pr-3 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                placeholder="admin@restaurant.com or admin#123"
              />
            </div>
          </div>

          {view !== 'forgot' && (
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
          )}

          {view === 'login' && (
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
                <button type="button" onClick={() => { setView('forgot'); setError(''); setSuccess(''); }} className="font-medium text-orange-500 hover:text-orange-600 dark:hover:text-orange-400">
                  Forgot password?
                </button>
              </div>
            </div>
          )}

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
            ) : view === 'login' ? (
              'Sign In'
            ) : view === 'register' ? (
              'Create Account'
            ) : (
              'Send Reset Link'
            )}
          </button>
          
          {view === 'login' && (
            <div className="mt-6 text-center text-sm">
              <span className="text-gray-500 dark:text-gray-400">Don't have an account? </span>
              <button 
                type="button" 
                onClick={() => { setView('register'); setError(''); setSuccess(''); }} 
                className="font-medium text-orange-500 hover:text-orange-600 dark:hover:text-orange-400"
              >
                Register now
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
