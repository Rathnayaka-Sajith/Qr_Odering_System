'use client';

import { AdminSkeleton } from '@/components/admin/AdminSkeleton';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Lock, Mail, Save, AlertCircle } from 'lucide-react';

export default function ProfilePage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'info' | 'password'>('info');
  
  // User info state loaded from Supabase RestaurantAdmin
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  
  // Password change state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  const [loadState, setLoadState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isSaved, setIsSaved] = useState(false);
  const [saveError, setSaveError] = useState('');

  useEffect(() => {
    let active = true;
    fetch('/api/admin/profile')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!data?.profile) throw new Error('Profile unavailable');
        if (active) {
          setLoadState('ready');
          setName(data.profile.name || '');
          setEmail(data.profile.email || '');
        }
      })
      .catch(() => { if (active) setLoadState('error'); });
    return () => {
      active = false;
    };
  }, []);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setIsSaved(false);
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Failed to update profile.');
        return;
      }
      router.refresh();
      setIsSaved(true);
      setTimeout(() => setIsSaved(false), 3000);
    } catch {
      setSaveError('Network error while updating profile.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError('');
    setIsSaved(false);
    if (newPassword !== confirmPassword) {
      setSaveError("Passwords don't match!");
      return;
    }
    try {
      const res = await fetch('/api/admin/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveError(data.error || 'Failed to update password.');
        return;
      }
      setIsSaved(true);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setIsSaved(false), 3000);
    } catch {
      setSaveError('Network error while updating password.');
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 space-y-6 animate-fadeIn">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Account Settings</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-2">Manage your account information and security.</p>
      </div>

      <div className="glass-card rounded-3xl border border-white/20 dark:border-white/10 shadow-xl overflow-hidden flex flex-col md:flex-row min-h-[500px]">
        {/* Sidebar */}
        <div className="w-full md:w-64 bg-white/20 dark:bg-white/5 backdrop-blur-sm p-6 border-b md:border-b-0 md:border-r border-white/20 dark:border-white/10">
          <nav className="flex flex-row md:flex-col gap-2">
            <button
              onClick={() => { setActiveTab('info'); setSaveError(''); }}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-300 ${
                activeTab === 'info' 
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25 hover:scale-[1.02]' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-white/40 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <User size={18} />
              Profile Info
            </button>
            <button
              onClick={() => { setActiveTab('password'); setSaveError(''); }}
              className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all duration-300 ${
                activeTab === 'password' 
                  ? 'bg-orange-500 text-white shadow-lg shadow-orange-500/25 hover:scale-[1.02]' 
                  : 'text-gray-600 dark:text-gray-400 hover:bg-white/40 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-white'
              }`}
            >
              <Lock size={18} />
              Security
            </button>
          </nav>
        </div>

        {/* Content Area */}
        <div className="flex-1 p-8">
          {saveError && (
            <p role="alert" className="mb-4 rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-2.5 text-sm text-red-600 dark:text-red-400">
              {saveError}
            </p>
          )}
          {activeTab === 'info' && loadState === 'loading' && <AdminSkeleton view="profile" />}
          {activeTab === 'info' && loadState === 'error' && <p role="alert">Could not load your profile. Refresh to try again.</p>}
          {activeTab === 'info' && loadState === 'ready' && (
            <div className="animate-slideUp">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Profile Information</h2>
              <form onSubmit={handleUpdateInfo} className="space-y-6 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Full Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                      placeholder="Your Name"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 rounded-2xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                      placeholder="admin@example.com"
                    />
                  </div>
                  <p className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1">
                    <AlertCircle size={12} />
                    Used for login and notifications
                  </p>
                </div>

                <div className="pt-4 flex items-center gap-4">
                  <button type="submit" className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-6 py-3 rounded-2xl font-medium transition-all duration-300 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98]">
                    <Save size={18} />
                    Save Changes
                  </button>
                  {isSaved && <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium animate-pulse">Changes saved successfully!</span>}
                </div>
              </form>
            </div>
          )}

          {activeTab === 'password' && (
            <div className="animate-slideUp">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6">Change Password</h2>
              <form onSubmit={handleChangePassword} className="space-y-6 max-w-md">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Current Password</label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-2xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                  />
                </div>

                <div className="h-px bg-white/20 dark:bg-white/10 my-4" />

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">New Password</label>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    minLength={8}
                    className="w-full px-4 py-3 rounded-2xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Confirm New Password</label>
                  <input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    minLength={8}
                    className="w-full px-4 py-3 rounded-2xl glass-input border border-white/20 dark:border-white/10 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all duration-300"
                  />
                </div>

                <div className="pt-4 flex items-center gap-4">
                  <button type="submit" className="flex items-center gap-2 bg-gray-900 hover:bg-black dark:bg-white dark:hover:bg-gray-100 dark:text-gray-900 text-white px-6 py-3 rounded-2xl font-medium transition-all duration-300 shadow-md hover:scale-[1.02] active:scale-[0.98]">
                    <Lock size={18} />
                    Update Password
                  </button>
                  {isSaved && <span className="text-sm text-emerald-600 dark:text-emerald-400 font-medium animate-pulse">Password updated!</span>}
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
