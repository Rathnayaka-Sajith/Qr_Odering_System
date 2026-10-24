"use client";

import React, { useState } from 'react';
import { 
  Building, 
  MapPin, 
  User, 
  Mail, 
  Phone, 
  Lock, 
  ChevronRight, 
  ChevronLeft, 
  CheckCircle2,
  Upload,
  Palette
} from 'lucide-react';
import Link from 'next/link';

export default function RegisterRestaurantPage() {
  const [step, setStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    restaurantName: '',
    location: '',
    themeColor: 'bg-cyan-500',
    adminName: '',
    adminEmail: '',
    adminPhone: '',
    password: '',
  });

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleNext = () => setStep((s) => Math.min(s + 1, 4));
  const handlePrev = () => setStep((s) => Math.max(s - 1, 1));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    // Simulate API call
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
    }, 1500);
  };

  if (isSuccess) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center">
        <div className="bg-slate-900/60 backdrop-blur-xl border border-emerald-500/30 p-10 rounded-3xl shadow-[0_0_50px_rgba(16,185,129,0.15)] text-center max-w-md w-full animate-in zoom-in-95 duration-500">
          <div className="w-20 h-20 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-6 shadow-[inset_0_0_20px_rgba(16,185,129,0.2)]">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 drop-shadow-[0_0_10px_rgba(52,211,153,0.8)]" />
          </div>
          <h2 className="text-2xl font-bold text-white mb-2">Restaurant Created!</h2>
          <p className="text-slate-400 mb-8">
            {formData.restaurantName} has been successfully registered and the admin account for {formData.adminName} is ready.
          </p>
          <Link 
            href="/super-admin"
            className="block w-full py-3 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-all shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)]"
          >
            Go to Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto w-full py-8">
      <div className="mb-10 text-center">
        <h2 className="text-3xl font-bold text-white drop-shadow-md mb-2">Register New Restaurant</h2>
        <p className="text-slate-400">Complete the steps below to onboard a new venue and its primary administrator.</p>
      </div>

      {/* Progress Indicator */}
      <div className="flex items-center justify-center mb-12">
        <div className="flex items-center gap-2 sm:gap-4 w-full max-w-2xl">
          {/* Step 1 Indicator */}
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
              step >= 1 ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)]' : 'bg-slate-800 text-slate-500 border border-slate-700'
            }`}>
              1
            </div>
            <span className={`text-xs mt-2 font-medium ${step >= 1 ? 'text-cyan-400' : 'text-slate-500'}`}>Venue</span>
          </div>
          
          <div className={`flex-1 h-1 rounded-full transition-all duration-500 ${step >= 2 ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]' : 'bg-slate-800'}`}></div>
          
          {/* Step 2 Indicator */}
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
              step >= 2 ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)]' : 'bg-slate-800 text-slate-500 border border-slate-700'
            }`}>
              2
            </div>
            <span className={`text-xs mt-2 font-medium ${step >= 2 ? 'text-cyan-400' : 'text-slate-500'}`}>Profile</span>
          </div>

          <div className={`flex-1 h-1 rounded-full transition-all duration-500 ${step >= 3 ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]' : 'bg-slate-800'}`}></div>
          
          {/* Step 3 Indicator */}
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
              step >= 3 ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)]' : 'bg-slate-800 text-slate-500 border border-slate-700'
            }`}>
              3
            </div>
            <span className={`text-xs mt-2 font-medium ${step >= 3 ? 'text-cyan-400' : 'text-slate-500'}`}>Admin Info</span>
          </div>

          <div className={`flex-1 h-1 rounded-full transition-all duration-500 ${step >= 4 ? 'bg-cyan-500 shadow-[0_0_10px_rgba(6,182,212,0.5)]' : 'bg-slate-800'}`}></div>
          
          {/* Step 4 Indicator */}
          <div className="flex flex-col items-center">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm transition-all duration-300 ${
              step >= 4 ? 'bg-cyan-500 text-slate-950 shadow-[0_0_15px_rgba(6,182,212,0.5)]' : 'bg-slate-800 text-slate-500 border border-slate-700'
            }`}>
              4
            </div>
            <span className={`text-xs mt-2 font-medium ${step >= 4 ? 'text-cyan-400' : 'text-slate-500'}`}>Security</span>
          </div>
        </div>
      </div>

      {/* Form Area */}
      <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-700/50 rounded-3xl p-8 md:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.3)] relative overflow-hidden">
        {/* Subtle decorative glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-cyan-500/5 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
        
        <form onSubmit={handleSubmit} className="relative z-10">
          
          {/* STEP 1: Venue Details */}
          <div className={`transition-all duration-500 ${step === 1 ? 'block animate-in slide-in-from-right-4' : 'hidden'}`}>
            <h3 className="text-xl font-bold text-white mb-6">Venue Details</h3>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Restaurant Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Building className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    name="restaurantName"
                    value={formData.restaurantName}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                    placeholder="e.g. The Rusty Spoon"
                    required
                  />
                </div>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Location</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <MapPin className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                    placeholder="e.g. New York, NY"
                    required
                  />
                </div>
              </div>
            </div>
          </div>

          {/* STEP 2: Profile & Theme */}
          <div className={`transition-all duration-500 ${step === 2 ? 'block animate-in slide-in-from-right-4' : 'hidden'}`}>
            <h3 className="text-xl font-bold text-white mb-6">Profile & Theme</h3>
            <div className="space-y-8">
              {/* Profile Logo Upload */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">Restaurant Logo</label>
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 rounded-full border border-dashed border-slate-600 bg-slate-900/50 flex flex-col items-center justify-center text-slate-500 hover:text-cyan-400 hover:border-cyan-500/50 transition-colors cursor-pointer relative overflow-hidden group">
                    <Upload className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                    <span className="text-[10px] font-medium">Upload</span>
                  </div>
                  <div className="text-sm text-slate-400 max-w-xs">
                    Upload a high-quality logo for the restaurant. Recommended size: 500x500px (PNG or JPG).
                  </div>
                </div>
              </div>

              {/* Theme Color Selection */}
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-3">Brand Theme Color</label>
                <p className="text-xs text-slate-500 mb-4">Select the primary accent color for the digital menu interface.</p>
                <div className="flex items-center gap-4">
                  {['bg-cyan-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500', 'bg-amber-500', 'bg-slate-200'].map((colorClass, idx) => (
                    <button 
                      key={idx}
                      type="button"
                      onClick={() => setFormData({ ...formData, themeColor: colorClass })}
                      className={`w-8 h-8 rounded-full ${colorClass} cursor-pointer transition-transform hover:scale-110 flex items-center justify-center ${formData.themeColor === colorClass ? 'ring-[3px] ring-slate-400 ring-offset-4 ring-offset-slate-900' : 'opacity-70 hover:opacity-100'}`} 
                    >
                      {formData.themeColor === colorClass && <div className="w-2.5 h-2.5 bg-slate-900 rounded-full"></div>}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* STEP 3: Admin Info */}
          <div className={`transition-all duration-500 ${step === 3 ? 'block animate-in slide-in-from-right-4' : 'hidden'}`}>
            <h3 className="text-xl font-bold text-white mb-6">Primary Admin Information</h3>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Full Name</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    type="text"
                    name="adminName"
                    value={formData.adminName}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                    placeholder="John Doe"
                    required
                  />
                </div>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Email Address</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Mail className="h-5 w-5 text-slate-500" />
                    </div>
                    <input
                      type="email"
                      name="adminEmail"
                      value={formData.adminEmail}
                      onChange={handleChange}
                      className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                      placeholder="john@example.com"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1.5">Phone Number</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Phone className="h-5 w-5 text-slate-500" />
                    </div>
                    <input
                      type="tel"
                      name="adminPhone"
                      value={formData.adminPhone}
                      onChange={handleChange}
                      className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                      placeholder="+1 (555) 000-0000"
                      required
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* STEP 4: Security & Credentials */}
          <div className={`transition-all duration-500 ${step === 4 ? 'block animate-in slide-in-from-right-4' : 'hidden'}`}>
            <h3 className="text-xl font-bold text-white mb-6">Security & Login</h3>
            <p className="text-sm text-slate-400 mb-6">Set a temporary password for the admin. They will be required to change it upon first login.</p>
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1.5">Temporary Password</label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-5 w-5 text-slate-500" />
                  </div>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    className="block w-full pl-11 pr-4 py-3 bg-slate-950/50 border border-slate-700 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-colors"
                    placeholder="••••••••"
                    required
                  />
                </div>
              </div>
              
              <div className="p-4 bg-slate-950/50 rounded-xl border border-slate-800">
                <h4 className="text-sm font-medium text-slate-300 mb-2">Summary:</h4>
                <ul className="text-sm text-slate-400 space-y-1">
                  <li><span className="text-slate-500">Restaurant:</span> {formData.restaurantName || '-'}</li>
                  <li><span className="text-slate-500">Admin Email:</span> {formData.adminEmail || '-'}</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-10 pt-6 border-t border-slate-800">
            {step > 1 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="flex items-center gap-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium rounded-xl transition-all"
              >
                <ChevronLeft className="w-5 h-5" />
                Back
              </button>
            ) : (
              <div></div> // Empty div for flex spacing
            )}
            
            {step < 4 ? (
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-2 px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all"
              >
                Next Step
                <ChevronRight className="w-5 h-5" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 px-8 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <span className="flex items-center gap-2">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-slate-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Creating...
                  </span>
                ) : (
                  <>
                    <CheckCircle2 className="w-5 h-5" />
                    Complete Registration
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
