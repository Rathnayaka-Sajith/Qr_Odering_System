"use client";

import React, { useState } from "react";
import { Check, Loader2, ArrowRight } from "lucide-react";
import { useRouter } from 'next/navigation';
import CustomSelect from '@/components/CustomSelect';
import { CheckCircle2, ChevronRight, Store, User, Palette, MapPin, CreditCard, ClipboardCheck } from "lucide-react";
import { createRestaurant } from "./actions";
import { BrandingStep } from "./BrandingStep";

export default function RegisterRestaurantPage() {
  const router = useRouter();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [successData, setSuccessData] = useState<any>(null);

  // Form State
  const [formData, setFormData] = useState({
    restaurant: {
      name: "",
      slug: "",
      businessRegistrationNumber: "",
      email: "",
      phone: "",
      website: "",
      description: "",
      status: "ACTIVE",
    },
    admin: {
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      username: "",
      password: "",
      confirmPassword: "",
    },
    branding: {
      logoUrl: "", // Mocked for now
      customerPrimaryColor: "#2563EB",
      customerSecondaryColor: "#0F172A",
      customerAccentColor: "#22C55E",
      customerBackgroundColor: "#F8FAFC",
      customerTextColor: "#111827",
      adminPrimaryColor: "#1E3A8A",
      adminSecondaryColor: "#1E40AF",
      adminAccentColor: "#3B82F6",
    },
    branch: {
      name: "",
      address: "",
      city: "",
      district: "",
      postalCode: "",
      phone: "",
      email: "",
      status: "ACTIVE",
    },
    pos: {
      configureNow: false,
      type: "MOCK_POS",
      apiUrl: "",
      externalPosId: "",
      apiCredentials: "",
      connectionTimeout: "5000",
    }
  });

  const updateFormData = (section: keyof typeof formData, field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: value
      }
    }));
  };

  const generateSlug = (name: string) => {
    return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const name = e.target.value;
    setFormData(prev => ({
      ...prev,
      restaurant: {
        ...prev.restaurant,
        name,
        slug: prev.restaurant.slug === "" || prev.restaurant.slug === generateSlug(prev.restaurant.name) 
          ? generateSlug(name) 
          : prev.restaurant.slug
      }
    }));
  };

  const steps = [
    { id: 1, title: "Restaurant", icon: <Store className="w-5 h-5" /> },
    { id: 2, title: "Admin", icon: <User className="w-5 h-5" /> },
    { id: 3, title: "Branding", icon: <Palette className="w-5 h-5" /> },
    { id: 4, title: "Branch", icon: <MapPin className="w-5 h-5" /> },
    { id: 5, title: "POS", icon: <CreditCard className="w-5 h-5" /> },
    { id: 6, title: "Review", icon: <ClipboardCheck className="w-5 h-5" /> },
  ];

  const validateStep = (step: number) => {
    // Basic validation. In a real app, use Zod or similar.
    if (step === 1) {
      if (!formData.restaurant.name || !formData.restaurant.slug) return "Name and Slug are required.";
    }
    if (step === 2) {
      if (!formData.admin.email || !formData.admin.username || !formData.admin.password) return "Admin email, username, and password are required.";
      if (formData.admin.password !== formData.admin.confirmPassword) return "Passwords do not match.";
    }
    if (step === 4) {
      if (!formData.branch.name || !formData.branch.city) return "Branch name and city are required.";
    }
    return null;
  };

  const handleNext = () => {
    // Demo mode: Bypass validation so the user can click through the wizard easily
    // const err = validateStep(currentStep);
    // if (err) {
    //   setError(err);
    //   return;
    // }
    setError("");
    setCurrentStep(prev => prev + 1);
  };

  const handleBack = () => {
    setError("");
    setCurrentStep(prev => prev - 1);
  };
  const handleSubmit = async () => {
    setIsLoading(true);
    setError("");
    try {
      // FRONTEND DEMO MODE: Bypass backend and go straight to superadmin restaurants page
      await new Promise(resolve => setTimeout(resolve, 800)); // fake loading delay
      router.push("/super-admin/restaurants");
    } catch (e: any) {
      setError("Failed to submit form: " + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-8 bg-slate-900/40 backdrop-blur-xl border border-cyan-500/30 rounded-xl shadow-[0_0_40px_rgba(6,182,212,0.15)] text-center relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-cyan-500/20 rounded-full blur-[100px] -z-10 pointer-events-none" />
        
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full" />
            <CheckCircle2 className="w-16 h-16 text-emerald-400 relative z-10 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2 drop-shadow-md">Restaurant Registered Successfully!</h2>
        <p className="text-cyan-100/70 mb-8">The restaurant and initial branch have been configured.</p>
        
        <div className="bg-slate-950/50 border border-slate-700/50 p-6 rounded-lg text-left space-y-4 mb-8 shadow-[inset_0_2px_10px_rgba(0,0,0,0.3)]">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-400">Restaurant Name</p>
              <p className="font-semibold text-slate-200">{formData.restaurant.name}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Restaurant ID</p>
              <p className="font-semibold text-cyan-400">{successData.restaurantCode}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Admin</p>
              <p className="font-semibold text-slate-200">{formData.admin.firstName} {formData.admin.lastName}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Username</p>
              <p className="font-semibold text-slate-200">{formData.admin.username}</p>
            </div>
          </div>
        </div>

        <div className="flex gap-4 justify-center">
          <button 
            onClick={() => router.push(`/super-admin/restaurants/${successData.restaurantId}`)}
            className="px-6 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.8)] border border-cyan-300/50"
          >
            View Restaurant
          </button>
          <button 
            onClick={() => {
              setSuccessData(null);
              setCurrentStep(1);
            }}
            className="px-6 py-2 bg-slate-800/50 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors border border-slate-600/50 shadow-[0_4px_12px_rgba(0,0,0,0.1)]"
          >
            Register Another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white drop-shadow-md">Register the Restaurant</h2>
        <p className="text-slate-400">Create a restaurant account, configure its branding, and connect its platform settings.</p>
      </div>

      {/* Stepper */}
      <div className="flex items-center justify-between mb-8 overflow-x-auto pb-4 custom-scrollbar">
        {steps.map((step, index) => (
          <React.Fragment key={step.id}>
            <button 
              onClick={() => setCurrentStep(step.id)}
              className={`flex flex-col items-center gap-2 min-w-[80px] cursor-pointer hover:opacity-80 transition-opacity ${currentStep >= step.id ? 'text-cyan-400 drop-shadow-[0_0_5px_rgba(6,182,212,0.5)]' : 'text-slate-500'}`}
            >
              <div className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${currentStep >= step.id ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.4)]' : 'border-slate-700 bg-slate-900/50 shadow-inner'}`}>
                {step.icon}
              </div>
              <span className="text-xs font-medium">{step.title}</span>
            </button>
            {index < steps.length - 1 && (
              <div className={`flex-1 h-0.5 mx-2 transition-colors duration-300 ${currentStep > step.id ? 'bg-cyan-500/50 shadow-[0_0_10px_rgba(6,182,212,0.5)]' : 'bg-slate-700/50'}`} />
            )}
          </React.Fragment>
        ))}
      </div>

      {error && (
        <div className="bg-red-500/10 text-red-400 p-4 rounded-lg border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] backdrop-blur-sm">
          {error}
        </div>
      )}

      {/* Form Content */}
      <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
        {currentStep === 1 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700/50 pb-2 mb-4">Restaurant Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Restaurant Name *</label>
                <input type="text" value={formData.restaurant.name} onChange={handleNameChange} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Slug *</label>
                <input type="text" value={formData.restaurant.slug} onChange={(e) => updateFormData('restaurant', 'slug', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.restaurant.phone} onChange={(e) => updateFormData('restaurant', 'phone', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
                <input type="email" value={formData.restaurant.email} onChange={(e) => updateFormData('restaurant', 'email', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Website</label>
                <input type="text" value={formData.restaurant.website} onChange={(e) => updateFormData('restaurant', 'website', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                <textarea value={formData.restaurant.description} onChange={(e) => updateFormData('restaurant', 'description', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" rows={3} />
              </div>
            </div>
          </div>
        )}

        {currentStep === 2 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700/50 pb-2 mb-4">Restaurant Admin Account</h3>
            <p className="text-sm text-cyan-200/50 mb-4">This will create the primary RESTAURANT_MANAGER account. They will be forced to change this password on first login.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">First Name</label>
                <input type="text" value={formData.admin.firstName} onChange={(e) => updateFormData('admin', 'firstName', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Last Name</label>
                <input type="text" value={formData.admin.lastName} onChange={(e) => updateFormData('admin', 'lastName', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email *</label>
                <input type="email" value={formData.admin.email} onChange={(e) => updateFormData('admin', 'email', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.admin.phone} onChange={(e) => updateFormData('admin', 'phone', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Username *</label>
                <input type="text" value={formData.admin.username} onChange={(e) => updateFormData('admin', 'username', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="hidden md:block"></div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Initial Password *</label>
                <input type="password" value={formData.admin.password} onChange={(e) => updateFormData('admin', 'password', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Confirm Password *</label>
                <input type="password" value={formData.admin.confirmPassword} onChange={(e) => updateFormData('admin', 'confirmPassword', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
            </div>
          </div>
        )}

        {currentStep === 3 && (
          <div className="animate-in fade-in duration-300">
            <BrandingStep formData={formData} updateFormData={updateFormData} />
          </div>
        )}

        {currentStep === 4 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700/50 pb-2 mb-4">Initial Branch</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Branch Name *</label>
                <input type="text" value={formData.branch.name} onChange={(e) => updateFormData('branch', 'name', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.branch.phone} onChange={(e) => updateFormData('branch', 'phone', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-300 mb-1">Address</label>
                <input type="text" value={formData.branch.address} onChange={(e) => updateFormData('branch', 'address', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">City *</label>
                <input type="text" value={formData.branch.city} onChange={(e) => updateFormData('branch', 'city', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">District</label>
                <input type="text" value={formData.branch.district} onChange={(e) => updateFormData('branch', 'district', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Postal Code</label>
                <input type="text" value={formData.branch.postalCode} onChange={(e) => updateFormData('branch', 'postalCode', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-1">Email</label>
                <input type="email" value={formData.branch.email} onChange={(e) => updateFormData('branch', 'email', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
            </div>
          </div>
        )}

        {currentStep === 5 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700/50 pb-2 mb-4">POS Integration</h3>
            
            <div className="flex gap-4 mb-6">
              <button 
                onClick={() => updateFormData('pos', 'configureNow', false)}
                className={`flex-1 py-3 border rounded-lg font-medium transition-colors ${!formData.pos.configureNow ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'border-slate-700/50 hover:bg-slate-800/50 text-slate-400'}`}
              >
                Skip for now
              </button>
              <button 
                onClick={() => updateFormData('pos', 'configureNow', true)}
                className={`flex-1 py-3 border rounded-lg font-medium transition-colors ${formData.pos.configureNow ? 'border-cyan-500/50 bg-cyan-500/10 text-cyan-400 shadow-[0_0_15px_rgba(6,182,212,0.2)]' : 'border-slate-700/50 hover:bg-slate-800/50 text-slate-400'}`}
              >
                Configure Now
              </button>
            </div>

            {formData.pos.configureNow && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">POS Type</label>
                  <CustomSelect 
                    value={formData.pos.type} 
                    onChange={(val) => updateFormData('pos', 'type', val)} 
                    options={[
                      { value: "MOCK_POS", label: "Mock POS" },
                      { value: "CLOUD_POS", label: "Cloud POS" },
                      { value: "LEGACY_POS", label: "Legacy POS" },
                    ]}
                    className="w-full"
                  />
                </div>
                
                {formData.pos.type !== "MOCK_POS" && (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">API Base URL</label>
                      <input type="text" value={formData.pos.apiUrl} onChange={(e) => updateFormData('pos', 'apiUrl', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">External POS ID</label>
                        <input type="text" value={formData.pos.externalPosId} onChange={(e) => updateFormData('pos', 'externalPosId', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-300 mb-1">Timeout (ms)</label>
                        <input type="text" value={formData.pos.connectionTimeout} onChange={(e) => updateFormData('pos', 'connectionTimeout', e.target.value)} className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-300 mb-1">API Credentials (Secret)</label>
                      <input type="password" value={formData.pos.apiCredentials} onChange={(e) => updateFormData('pos', 'apiCredentials', e.target.value)} placeholder="••••••••••" className="w-full px-3 py-2 bg-slate-950/50 border border-slate-700/50 rounded-lg text-slate-200 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-400 shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-white border-b border-slate-700/50 pb-2">Review & Create</h3>
            
            <div className="space-y-6 text-sm">
              <div className="bg-slate-950/30 p-4 rounded-lg border border-slate-800/50">
                <h4 className="font-semibold text-cyan-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(6,182,212,0.4)]">Restaurant</h4>
                <div className="grid grid-cols-2 gap-3 text-slate-300">
                  <div><span className="font-medium text-slate-500">Name:</span> {formData.restaurant.name}</div>
                  <div><span className="font-medium text-slate-500">Slug:</span> {formData.restaurant.slug}</div>
                  <div><span className="font-medium text-slate-500">Email:</span> {formData.restaurant.email}</div>
                  <div><span className="font-medium text-slate-500">Phone:</span> {formData.restaurant.phone}</div>
                </div>
              </div>

              <div className="bg-slate-950/30 p-4 rounded-lg border border-slate-800/50">
                <h4 className="font-semibold text-cyan-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(6,182,212,0.4)]">Restaurant Admin</h4>
                <div className="grid grid-cols-2 gap-3 text-slate-300">
                  <div><span className="font-medium text-slate-500">Name:</span> {formData.admin.firstName} {formData.admin.lastName}</div>
                  <div><span className="font-medium text-slate-500">Username:</span> {formData.admin.username}</div>
                  <div><span className="font-medium text-slate-500">Email:</span> {formData.admin.email}</div>
                  <div><span className="font-medium text-slate-500">Role:</span> Restaurant Manager</div>
                </div>
              </div>

              <div className="bg-slate-950/30 p-4 rounded-lg border border-slate-800/50">
                <h4 className="font-semibold text-cyan-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(6,182,212,0.4)]">Branch</h4>
                <div className="grid grid-cols-2 gap-3 text-slate-300">
                  <div><span className="font-medium text-slate-500">Name:</span> {formData.branch.name}</div>
                  <div><span className="font-medium text-slate-500">City:</span> {formData.branch.city}</div>
                </div>
              </div>
              
              <div className="bg-slate-950/30 p-4 rounded-lg border border-slate-800/50">
                <h4 className="font-semibold text-cyan-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(6,182,212,0.4)]">Branding & POS</h4>
                <div className="grid grid-cols-2 gap-3 text-slate-300">
                  <div><span className="font-medium text-slate-500">Branding:</span> Configured <span className="text-emerald-400">✓</span></div>
                  <div><span className="font-medium text-slate-500">POS:</span> {formData.pos.configureNow ? <span className="text-cyan-400">{formData.pos.type}</span> : "Not Configured"}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center pt-4">
        <button 
          onClick={handleBack} 
          disabled={currentStep === 1 || isLoading}
          className="px-6 py-2 text-slate-300 font-medium hover:text-white hover:bg-slate-800/50 border border-slate-700/50 rounded-lg transition-colors disabled:opacity-50"
        >
          Back
        </button>
        
        {currentStep < 6 ? (
          <button 
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.8)] border border-cyan-300/50"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button 
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold transition-all disabled:opacity-70 shadow-[0_0_15px_rgba(16,185,129,0.4)] hover:shadow-[0_0_25px_rgba(16,185,129,0.8)] border border-emerald-300/50"
          >
            {isLoading ? (
              <span className="flex items-center gap-2">
                <div className="w-4 h-4 border-2 border-slate-950/30 border-t-slate-950 rounded-full animate-spin" />
                Creating...
              </span>
            ) : "Create Restaurant"}
          </button>
        )}
      </div>
    </div>
  );
}
