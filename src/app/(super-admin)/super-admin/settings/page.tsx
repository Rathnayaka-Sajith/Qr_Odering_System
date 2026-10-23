"use client";

import React, { useState, useEffect } from 'react';
import { 
  UserPlus,
  ShieldCheck,
  Eye,
  EyeOff,
  Check,
  Users,
  Shield
} from 'lucide-react';

interface SuperAdminUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
}

export default function SettingsPage() {
  // Register New Super Admin state
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [newAdminConfirmPassword, setNewAdminConfirmPassword] = useState('');
  const [newAdminRole, setNewAdminRole] = useState('Super Admin');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [regError, setRegError] = useState('');
  const [regSuccess, setRegSuccess] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  
  // List of registered Super Admins
  const [adminList, setAdminList] = useState<SuperAdminUser[]>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedName = localStorage.getItem('super_admin_name') || 'Super Admin';
      const savedEmail = localStorage.getItem('super_admin_email') || 'admin@qmenu.com';

      // Load registered super admins
      const storedAdmins = localStorage.getItem('super_admin_registered_users');
      if (storedAdmins) {
        try {
          const parsed = JSON.parse(storedAdmins);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setAdminList(parsed);
            return;
          }
        } catch {
          // fallback below
        }
      }

      // Initialize default list with current user
      const initial: SuperAdminUser[] = [
        {
          id: '1',
          name: savedName,
          email: savedEmail,
          role: 'Super Admin',
          createdAt: 'Primary Admin'
        }
      ];
      setAdminList(initial);
      localStorage.setItem('super_admin_registered_users', JSON.stringify(initial));
    }
  }, []);

  const handleRegisterSuperAdmin = (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');
    setRegSuccess('');

    if (!newAdminName.trim() || !newAdminEmail.trim() || !newAdminPassword.trim()) {
      setRegError('Please complete all required fields.');
      return;
    }

    if (newAdminPassword !== newAdminConfirmPassword) {
      setRegError('Passwords do not match.');
      return;
    }

    setIsRegistering(true);

    setTimeout(() => {
      const emailTrimmed = newAdminEmail.trim().toLowerCase();
      
      // Check for duplicate email
      if (adminList.some(a => a.email.toLowerCase() === emailTrimmed)) {
        setRegError('A Super Admin with this email is already registered.');
        setIsRegistering(false);
        return;
      }

      const newAdmin: SuperAdminUser = {
        id: Date.now().toString(),
        name: newAdminName.trim(),
        email: emailTrimmed,
        role: newAdminRole,
        createdAt: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };

      const updatedList = [...adminList, newAdmin];
      setAdminList(updatedList);

      if (typeof window !== 'undefined') {
        localStorage.setItem('super_admin_registered_users', JSON.stringify(updatedList));
        
        // Save credential so they can log in directly
        const existingCreds = JSON.parse(localStorage.getItem('super_admin_credentials') || '{}');
        existingCreds[emailTrimmed] = newAdminPassword;
        localStorage.setItem('super_admin_credentials', JSON.stringify(existingCreds));
      }

      setRegSuccess(`Super Admin "${newAdmin.name}" (${newAdmin.email}) registered successfully!`);
      setNewAdminName('');
      setNewAdminEmail('');
      setNewAdminPassword('');
      setNewAdminConfirmPassword('');
      setIsRegistering(false);
    }, 400);
  };

  return (
    <div className="space-y-6 max-w-4xl relative z-10">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white drop-shadow-md">Settings</h2>
        <p className="text-slate-600 dark:text-slate-400">Manage global platform configurations and preferences.</p>
      </div>

      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-xl rounded-2xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] overflow-hidden transition-colors">
        <div className="p-4 sm:p-6 border-b border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-800/20">
          <h3 className="text-lg sm:text-xl font-semibold text-slate-900 dark:text-white drop-shadow-sm">Register Super Admin</h3>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">Register the new super admin with his details and credentials.</p>
        </div>

        <div>
          {regError && (
            <div className="mx-4 sm:mx-6 mt-4 sm:mt-6 p-3.5 sm:p-4 bg-red-500/10 border border-red-500/30 text-red-600 dark:text-red-400 rounded-xl text-sm">
              {regError}
            </div>
          )}

          {regSuccess && (
            <div className="mx-4 sm:mx-6 mt-4 sm:mt-6 p-3.5 sm:p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-600 dark:text-emerald-400 rounded-xl text-sm flex items-center gap-2.5">
              <Check className="w-5 h-5 flex-shrink-0" />
              <span>{regSuccess}</span>
            </div>
          )}

          <form onSubmit={handleRegisterSuperAdmin} className="p-4 sm:p-6 space-y-4 sm:space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-1.5 sm:space-y-2">
                <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  Full Name <span className="text-orange-500 dark:text-orange-400">*</span>
                </label>
                <input 
                  type="text" 
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="e.g. John Doe"
                  className="w-full px-3.5 sm:px-4 py-2.5 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address <span className="text-orange-500 dark:text-orange-400">*</span>
                </label>
                <input 
                  type="email" 
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="e.g. newadmin@qmenu.com"
                  className="w-full px-3.5 sm:px-4 py-2.5 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-1.5 sm:space-y-2">
                <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  Password <span className="text-orange-500 dark:text-orange-400">*</span>
                </label>
                <div className="relative">
                  <input 
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 sm:pl-4 pr-10 py-2.5 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 sm:space-y-2">
                <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">
                  Confirm Password <span className="text-orange-500 dark:text-orange-400">*</span>
                </label>
                <div className="relative">
                  <input 
                    type={showConfirmPassword ? 'text' : 'password'}
                    required
                    value={newAdminConfirmPassword}
                    onChange={(e) => setNewAdminConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-3.5 sm:pl-4 pr-10 py-2.5 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-sm text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] placeholder:text-slate-400 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 sm:space-y-2">
              <label className="text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-300">Administrator Role</label>
              <div className="flex gap-4">
                <div className="flex items-center gap-2 px-4 py-2 rounded-lg border bg-orange-500/10 border-orange-500/40 text-orange-600 dark:text-orange-400 shadow-[0_0_10px_rgba(249,115,22,0.1)] text-xs sm:text-sm font-medium select-none">
                  <ShieldCheck className="w-4 h-4" />
                  <span>Super Admin</span>
                </div>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button 
                type="submit"
                disabled={isRegistering}
                className="flex items-center justify-center gap-2 px-6 py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:shadow-[0_0_25px_rgba(249,115,22,0.8)] border border-orange-400/50 disabled:opacity-60 cursor-pointer w-full sm:w-auto text-sm"
              >
                <UserPlus className="w-4 h-4" />
                {isRegistering ? 'Registering...' : 'Register Super Admin'}
              </button>
            </div>
          </form>

          {/* Directory of Super Admins */}
          <div className="border-t border-slate-200 dark:border-slate-700/50 p-4 sm:p-6 bg-slate-50/50 dark:bg-slate-950/20">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-orange-500 dark:text-orange-400" />
              <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider">
                Registered Super Administrators ({adminList.length})
              </h4>
            </div>

            {/* Mobile Cards for Admins (Visible on screens < 640px) */}
            <div className="block sm:hidden space-y-3">
              {adminList.map((admin) => (
                <div key={admin.id} className="p-3.5 bg-white dark:bg-slate-900/60 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs text-orange-500 dark:text-orange-400 font-bold flex-shrink-0">
                        {admin.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-slate-900 dark:text-slate-200 text-sm block truncate">{admin.name}</span>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono block truncate">{admin.email}</span>
                      </div>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex-shrink-0">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      Active
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-100 dark:border-slate-800/40">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                      <Shield className="w-3 h-3" />
                      {admin.role}
                    </span>
                    <span className="text-slate-500 dark:text-slate-400 text-[11px]">{admin.createdAt}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table for Admins (Visible on screens >= 640px) */}
            <div className="hidden sm:block overflow-x-auto custom-scrollbar">
              <table className="w-full text-left text-sm min-w-[500px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Email Address</th>
                    <th className="pb-3">Role</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3 text-right">Added</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {adminList.map((admin) => (
                    <tr key={admin.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 font-medium text-slate-800 dark:text-slate-200 flex items-center gap-2.5">
                        <div className="w-7 h-7 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-xs text-orange-500 dark:text-orange-400 font-bold flex-shrink-0">
                          {admin.name.charAt(0).toUpperCase()}
                        </div>
                        <span className="truncate">{admin.name}</span>
                      </td>
                      <td className="py-3 text-slate-500 dark:text-slate-400 font-mono text-xs truncate max-w-[200px]">{admin.email}</td>
                      <td className="py-3 text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
                          <Shield className="w-3 h-3" />
                          {admin.role}
                        </span>
                      </td>
                      <td className="py-3">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                          Active
                        </span>
                      </td>
                      <td className="py-3 text-slate-500 dark:text-slate-400 text-xs text-right">{admin.createdAt}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
