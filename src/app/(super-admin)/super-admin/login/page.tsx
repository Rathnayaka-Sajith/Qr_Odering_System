'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, ShieldCheck, Loader2, User, Sun, Moon } from 'lucide-react';
import { useTheme } from 'next-themes';
import { verifyLogin } from '@/lib/demoAuthState';

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  
  const [isRegister, setIsRegister] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [activeTheme, setActiveTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    setMounted(true);
    const isDomDark = typeof document !== 'undefined' && document.documentElement.classList.contains('dark');
    const effective = (resolvedTheme === 'dark' || theme === 'dark' || isDomDark) ? 'dark' : 'light';
    setActiveTheme(effective);
  }, [resolvedTheme, theme]);

  const toggleTheme = () => {
    const isCurrentlyDark = activeTheme === 'dark' || (typeof document !== 'undefined' && document.documentElement.classList.contains('dark'));
    const nextTheme = isCurrentlyDark ? 'light' : 'dark';
    setActiveTheme(nextTheme);
    if (typeof document !== 'undefined') {
      if (nextTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
    setTheme(nextTheme);
    try {
      localStorage.setItem('theme', nextTheme);
    } catch {}
  };

  const isDark = mounted ? activeTheme === 'dark' : true;

  // Load remembered credentials or initialize
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedEmail = localStorage.getItem('super_admin_remember');
      if (savedEmail) {
        setEmail(savedEmail);
        setRememberMe(true);
      }
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      setTimeout(() => {
        const id = email.trim() || 'chatgptusets@gmail.com';

        if (rememberMe) {
          localStorage.setItem('super_admin_remember', id);
        } else {
          localStorage.removeItem('super_admin_remember');
        }
        
        sessionStorage.setItem('super_admin_auth', 'true');
        sessionStorage.setItem('super_admin_email', id);
        
        router.push('/super-admin/restaurants');
        router.refresh();
      }, 400);
    } catch (err) {
      setError('An error occurred. Please try again.');
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    if (password && confirmPassword && password !== confirmPassword) {
      setError('Passwords do not match.');
      setLoading(false);
      return;
    }

    try {
      setTimeout(() => {
        const registeredName = fullName.trim() || 'Super Admin';
        const registeredEmail = email.trim() || 'admin@qmenu.com';

        if (typeof window !== 'undefined') {
          // Store Super Admin profile in localStorage so it reflects across Settings and Layout
          localStorage.setItem('super_admin_name', registeredName);
          localStorage.setItem('super_admin_email', registeredEmail);
          if (password) {
            localStorage.setItem('super_admin_password', password);
          }
          if (rememberMe) {
            localStorage.setItem('super_admin_remember', registeredEmail);
          }

          // Set active session auth
          sessionStorage.setItem('super_admin_auth', 'true');
          sessionStorage.setItem('super_admin_name', registeredName);
          sessionStorage.setItem('super_admin_email', registeredEmail);
        }

        setSuccess('Super Admin account created successfully! Redirecting...');
        setTimeout(() => {
          router.push('/super-admin/restaurants');
          router.refresh();
        }, 500);
      }, 400);
    } catch (err) {
      setError('Registration failed. Please try again.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen min-h-[100dvh] flex items-center justify-center bg-gradient-to-br from-gray-100 via-orange-50/50 to-amber-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-gray-950 overflow-x-hidden overflow-y-auto relative p-3 sm:p-6 py-8 sm:py-12 font-sans">
      {/* Night / Light Mode Switch Button */}
      <div className="fixed top-4 right-4 z-50">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
          title={isDark ? "Switch to Light Mode" : "Switch to Night Mode"}
          className="flex items-center gap-2 px-3 py-2 sm:px-3.5 sm:py-2 rounded-xl backdrop-blur-xl bg-white/80 dark:bg-slate-900/80 border border-slate-300/80 dark:border-white/10 shadow-lg text-slate-700 dark:text-slate-200 hover:text-orange-500 dark:hover:text-orange-400 hover:border-orange-500/50 hover:scale-105 active:scale-95 transition-all duration-200 group cursor-pointer"
        >
          {isDark ? (
            <>
              <Sun className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-amber-400 group-hover:rotate-45 transition-transform duration-300 drop-shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
              <span className="text-xs font-semibold select-none">Light Mode</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 sm:w-4.5 sm:h-4.5 text-indigo-600 dark:text-indigo-400 group-hover:-rotate-12 transition-transform duration-300" />
              <span className="text-xs font-semibold select-none">Night Mode</span>
            </>
          )}
        </button>
      </div>

      {/* Animated Background Blobs */}
      <div className="absolute -top-32 -left-32 w-72 sm:w-96 h-72 sm:h-96 bg-orange-500/20 dark:bg-orange-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute top-1/2 -right-32 w-72 sm:w-96 h-72 sm:h-96 bg-amber-500/20 dark:bg-amber-500/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />
      <div className="absolute -bottom-32 left-1/3 w-72 sm:w-96 h-72 sm:h-96 bg-orange-400/15 dark:bg-orange-600/10 rounded-full blur-3xl animate-blobFloat pointer-events-none" />

      <div className="glass-modal rounded-2xl sm:rounded-3xl p-5 sm:p-8 max-w-md w-full relative z-10 animate-scaleIn border border-white/20 dark:border-white/10 shadow-2xl my-auto">
        
        {/* Brand Icon & Heading */}
        <div className="flex flex-col items-center mb-5 sm:mb-6 mt-1 sm:mt-2 text-center">
          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-orange-500 rounded-2xl flex items-center justify-center mb-3 sm:mb-4 shadow-lg shadow-orange-500/30 transition-transform duration-300 hover:scale-105">
            <ShieldCheck className="w-7 h-7 sm:w-8 sm:h-8 text-white" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-1.5">
            {isRegister ? 'Super Admin Register' : 'Super Admin Portal'}
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-center text-xs sm:text-sm max-w-xs">
            {isRegister 
              ? 'Register a new administrator profile for the platform' 
              : 'Sign in to manage the restaurant platform'}
          </p>
        </div>

        {/* Tab Switcher: Sign In vs Register */}
        <div className="flex bg-black/10 dark:bg-black/30 p-1 rounded-xl mb-6 border border-slate-300/40 dark:border-white/10">
          <button
            type="button"
            onClick={() => { setIsRegister(false); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              !isRegister 
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => { setIsRegister(true); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 text-sm font-semibold rounded-lg transition-all duration-200 ${
              isRegister 
                ? 'bg-orange-500 text-white shadow-md shadow-orange-500/20' 
                : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 rounded-2xl text-sm backdrop-blur-sm animate-fadeIn">
            {success}
          </div>
        )}

        {/* Form: Register Mode */}
        {isRegister ? (
          <form onSubmit={handleRegister} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="reg-fullname">
                Full Name
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <User className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="reg-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  autoComplete="name"
                  className="glass-input block w-full pl-10 pr-3 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="Super Admin"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="reg-email">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  className="glass-input block w-full pl-10 pr-3 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="admin@qmenu.com"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="reg-password">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="new-password"
                  className="glass-input block w-full pl-10 pr-10 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5" htmlFor="reg-confirm-password">
                Confirm Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>
                <input
                  id="reg-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  className="glass-input block w-full pl-10 pr-10 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  aria-label={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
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
                  Creating Super Admin...
                </>
              ) : (
                'Register as Super Admin'
              )}
            </button>
          </form>
        ) : (
          /* Form: Sign In Mode */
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
                  autoComplete="username"
                  className="glass-input block w-full pl-10 pr-3 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="chatgptusets@gmail.com"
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
                  autoComplete="current-password"
                  className="glass-input block w-full pl-10 pr-10 py-2.5 border border-slate-300 dark:border-white/30 hover:border-slate-400 dark:hover:border-white/45 rounded-xl text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 focus:border-orange-500 transition-all placeholder:text-gray-400 dark:placeholder:text-gray-500"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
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
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 dark:border-white/30 text-orange-500 focus:ring-orange-500 dark:bg-white/5 cursor-pointer"
                />
                <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 cursor-pointer select-none">
                  Remember me
                </label>
              </div>
              <div className="text-sm">
                <button 
                  type="button" 
                  onClick={() => router.push('/auth/staff/forgot-password')} 
                  className="font-medium text-orange-500 hover:text-orange-600 dark:hover:text-orange-400"
                >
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
        )}

        {/* Bottom Toggle Link */}
        <div className="mt-6 text-center">
          <button
            type="button"
            onClick={() => {
              setIsRegister(!isRegister);
              setError('');
              setSuccess('');
            }}
            className="text-xs text-orange-500 hover:text-orange-400 transition-colors font-medium"
          >
            {isRegister ? 'Already registered? Sign In instead' : 'Need a new Super Admin account? Register here'}
          </button>
        </div>

        {/* Developer Reset Button */}
        <div className="mt-4 text-center">
          <button 
            type="button" 
            onClick={() => {
              if (typeof window !== 'undefined') {
                sessionStorage.removeItem('super_admin_auth');
                sessionStorage.removeItem('super_admin_email');
                sessionStorage.removeItem('super_admin_name');
                localStorage.removeItem('super_admin_remember');
                localStorage.removeItem('super_admin_name');
                localStorage.removeItem('super_admin_email');
                localStorage.removeItem('super_admin_password');
                localStorage.removeItem('staffSetupCompleted');
                localStorage.removeItem('staffRegisteredUsername');
                localStorage.removeItem('staffRegisteredEmail');
                localStorage.removeItem('staffRegisteredPassword');
                localStorage.removeItem('qmenu_demo_staff_account');
                setEmail('');
                setPassword('');
                setFullName('');
                setConfirmPassword('');
                alert("Demo state has been reset! All Super Admin data is back to fresh state.");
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
