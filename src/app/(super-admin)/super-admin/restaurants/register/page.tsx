"use client";

import React, { useState } from "react";
import { useRouter } from 'next/navigation';
import CustomSelect from '@/components/CustomSelect';
import { 
  CheckCircle2, 
  ChevronRight, 
  Store, 
  User, 
  Palette, 
  MapPin, 
  CreditCard, 
  ClipboardCheck,
  Sparkles,
  BarChart3,
  MessageSquare,
  Globe,
  Sliders,
  Check,
  X,
  Layers
} from "lucide-react";
import { createRestaurant } from "./actions";
import { BrandingStep } from "./BrandingStep";

export default function RegisterRestaurantPage() {
  const router = useRouter();
  const [operatorEmail, setOperatorEmail] = useState("");
  const [operatorPassword, setOperatorPassword] = useState("");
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
    },
    features: {
      cardPayment: true,
      aiMenuParsing: true,
      advancedAnalytics: true,
      customerFeedback: true,
      multiLanguageMenu: false,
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

  const toggleFeature = (featureKey: keyof typeof formData.features) => {
    setFormData(prev => ({
      ...prev,
      features: {
        ...prev.features,
        [featureKey]: !prev.features[featureKey]
      }
    }));
  };

  const setFeaturePreset = (preset: "all" | "recommended" | "minimal") => {
    if (preset === "all") {
      setFormData(prev => ({
        ...prev,
        features: {
          cardPayment: true,
          aiMenuParsing: true,
          advancedAnalytics: true,
          customerFeedback: true,
          multiLanguageMenu: true,
        }
      }));
    } else if (preset === "recommended") {
      setFormData(prev => ({
        ...prev,
        features: {
          cardPayment: true,
          aiMenuParsing: true,
          advancedAnalytics: true,
          customerFeedback: true,
          multiLanguageMenu: false,
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        features: {
          cardPayment: false,
          aiMenuParsing: false,
          advancedAnalytics: false,
          customerFeedback: false,
          multiLanguageMenu: false,
        }
      }));
    }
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
    { id: 6, title: "Features", icon: <Sparkles className="w-5 h-5" /> },
    { id: 7, title: "Review", icon: <ClipboardCheck className="w-5 h-5" /> },
  ];

  const handleNext = () => {
    setError("");
    if (currentStep === 1 && !formData.restaurant.name.trim()) {
      setError("Please enter the restaurant name before continuing.");
      return;
    }
    if (currentStep === 2) {
      if (!formData.admin.email.trim()) {
        setError("Please enter the admin email address before continuing.");
        return;
      }
      if (!formData.admin.password) {
        setError("Please enter an initial admin password before continuing.");
        return;
      }
      if (
        formData.admin.confirmPassword &&
        formData.admin.password !== formData.admin.confirmPassword
      ) {
        setError("Admin passwords do not match.");
        return;
      }
    }
    setCurrentStep(prev => prev + 1);
  };

  const handleBack = () => {
    setError("");
    setCurrentStep(prev => prev - 1);
  };

  const handleSubmit = async () => {
    setIsLoading(true);
    setError("");

    if (!formData.restaurant.name.trim()) {
      setError("Restaurant name is required.");
      setIsLoading(false);
      return;
    }

    if (!formData.admin.email.trim() || !formData.admin.password) {
      setError("Admin email and password are required.");
      setIsLoading(false);
      return;
    }

    if (
      formData.admin.confirmPassword &&
      formData.admin.password !== formData.admin.confirmPassword
    ) {
      setError("Admin passwords do not match.");
      setIsLoading(false);
      return;
    }

    try {
      if (formData.admin.password !== formData.admin.confirmPassword) {
        setError("The initial passwords do not match.");
        return;
      }
      const result = await createRestaurant({
        name: formData.restaurant.name, slug: formData.restaurant.slug,
        address: formData.branch.address, city: formData.branch.city, phone: formData.restaurant.phone,
        adminName: [formData.admin.firstName, formData.admin.lastName].join(" ").trim(),
        username: formData.admin.username, email: formData.admin.email, password: formData.admin.password,
      }, operatorEmail, operatorPassword);
      if (!result.restaurantId) {
        setError(result.error || "Account creation failed.");
        return;
      }
      setOperatorPassword("");
      try {
        const generatedId = result.restaurantId;
        const newRestaurantData = {
          id: generatedId,
          name: formData.restaurant.name || "New Restaurant",
          restaurantCode: `RS-${Math.floor(1000 + Math.random() * 9000)}`,
          slug: formData.restaurant.slug || "new-restaurant",
          email: formData.restaurant.email || "",
          phone: formData.restaurant.phone || "",
          status: "ACTIVE",
          posConnection: {
            type: formData.pos.configureNow ? formData.pos.type : "MOCK_POS",
            status: "CONNECTED",
            apiUrl: formData.pos.apiUrl || ""
          },
          admin: {
            firstName: formData.admin.firstName || "Admin",
            lastName: formData.admin.lastName || "User",
            username: formData.admin.username || "admin",
            email: formData.admin.email || "",
            mustChangePassword: true
          },
          branch: {
            name: formData.branch.name || "Main Branch",
            city: formData.branch.city || "New York",
            address: formData.branch.address || "123 Main St"
          },
          features: formData.features,
          settings: {
            onlineOrdering: true,
            tableQrOrdering: true,
            cardPayment: formData.features.cardPayment,
            aiMenuParsing: formData.features.aiMenuParsing,
            autoAcceptOrders: true,
            menuAutoSync: false,
            maintenanceMode: false
          }
        };

        localStorage.setItem(`restaurant_details_${generatedId}`, JSON.stringify(newRestaurantData));
      } catch {
        // Account creation already succeeded even if browser storage is unavailable.
      }
      setFormData(prev => ({ ...prev, admin: { ...prev.admin, password: "", confirmPassword: "" } }));
      setSuccessData({ restaurantId: result.restaurantId, restaurantCode: result.restaurantId });
    } catch (e: any) {
      setError("Failed to submit form: " + e.message);
      const res = await fetch("/api/restaurants", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const result = await res.json();
      if (!res.ok || !result.success) {
        setError(result.error || "Failed to create restaurant.");
        return;
      }

      setSuccessData({
        restaurantId: result.restaurantId,
        restaurantCode: result.restaurantCode,
      });
      router.refresh();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Unknown error";
      setError("Failed to submit form: " + msg);
    } finally {
      setIsLoading(false);
    }
  };

  if (successData) {
    return (
      <div className="max-w-2xl mx-auto mt-10 p-8 bg-slate-900/60 backdrop-blur-xl border border-emerald-500/30 rounded-xl shadow-[0_0_40px_rgba(16,185,129,0.15)] text-center relative overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-emerald-500/10 rounded-full blur-[100px] -z-10 pointer-events-none" />
        
        <div className="flex justify-center mb-6">
          <div className="relative">
            <div className="absolute inset-0 bg-emerald-500/20 blur-xl rounded-full" />
            <CheckCircle2 className="w-16 h-16 text-emerald-400 relative z-10 drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]" />
          </div>
        </div>
        <h2 className="text-3xl font-bold text-white mb-2 drop-shadow-md">Restaurant Registered Successfully!</h2>
        <p className="text-slate-300 mb-8">Give the admin their username and initial password privately. They will choose a new password at /adminlogin.</p>
        
        <div className="bg-slate-950/60 border border-slate-700 p-6 rounded-lg text-left space-y-4 mb-8 shadow-[inset_0_2px_10px_rgba(0,0,0,0.3)]">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-slate-400">Restaurant Name</p>
              <p className="font-semibold text-slate-200">{formData.restaurant.name}</p>
            </div>
            <div>
              <p className="text-sm text-slate-400">Restaurant ID</p>
              <p className="font-semibold text-emerald-400">{successData.restaurantCode}</p>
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

        <div className="flex flex-wrap gap-4 justify-center">
          <button 
            onClick={() => {
              router.push("/super-admin/restaurants");
              router.refresh();
            }}
            className="px-6 py-2 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:shadow-[0_0_25px_rgba(249,115,22,0.8)] border border-orange-400/50 cursor-pointer"
          >
            View All Restaurants
          </button>
          <button 
            onClick={() => router.push(`/super-admin/restaurants/${successData.restaurantId}`)}
            className="px-6 py-2 bg-slate-800/60 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors border border-slate-600 shadow-[0_4px_12px_rgba(0,0,0,0.1)] cursor-pointer"
          >
            View Details
          </button>
          <button 
            onClick={() => {
              setSuccessData(null);
              setCurrentStep(1);
            }}
            className="px-6 py-2 bg-slate-800/60 hover:bg-slate-700 text-slate-200 rounded-lg font-medium transition-colors border border-slate-600 shadow-[0_4px_12px_rgba(0,0,0,0.1)] cursor-pointer"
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
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white drop-shadow-md">Register the Restaurant</h2>
        <p className="text-slate-600 dark:text-slate-300">Create a restaurant account, configure its branding, and grant platform features.</p>
      </div>

      {/* Mobile Step Status Pill (Visible on small screens) */}
      <div className="block sm:hidden bg-white/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/60 rounded-xl p-3 shadow-sm">
        <div className="flex items-center justify-between text-xs mb-2">
          <span className="text-orange-500 dark:text-orange-400 font-bold uppercase tracking-wider">Step {currentStep} of {steps.length}</span>
          <span className="text-slate-900 dark:text-white font-semibold">{steps[currentStep - 1]?.title}</span>
        </div>
        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden">
          <div 
            className="bg-orange-500 h-1.5 rounded-full transition-all duration-300 shadow-[0_0_8px_rgba(249,115,22,0.8)]"
            style={{ width: `${(currentStep / steps.length) * 100}%` }}
          />
        </div>
      </div>

      {/* Stepper (Scrollable on small screens, fully spaced on desktop) */}
      <div className="w-full overflow-x-auto pb-3 custom-scrollbar">
        <div className="flex items-center justify-between min-w-[620px] sm:min-w-0">
          {steps.map((step, index) => (
            <React.Fragment key={step.id}>
              <button 
                type="button"
                onClick={() => setCurrentStep(step.id)}
                className={`flex flex-col items-center gap-1.5 min-w-[70px] sm:min-w-[80px] cursor-pointer hover:opacity-80 transition-opacity ${currentStep >= step.id ? 'text-orange-500 dark:text-orange-400 drop-shadow-[0_0_5px_rgba(249,115,22,0.5)]' : 'text-slate-500 dark:text-slate-400'}`}
              >
                <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center border transition-all duration-300 ${currentStep >= step.id ? 'border-orange-500 dark:border-orange-400 bg-orange-500/10 dark:bg-orange-500/20 shadow-sm dark:shadow-[0_0_15px_rgba(249,115,22,0.4)]' : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900/50 shadow-inner'}`}>
                  {step.icon}
                </div>
                <span className="text-[11px] sm:text-xs font-medium">{step.title}</span>
              </button>
              {index < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-1 sm:mx-2 min-w-[16px] transition-colors duration-300 ${currentStep > step.id ? 'bg-orange-500/50 shadow-[0_0_10px_rgba(249,115,22,0.5)]' : 'bg-slate-200 dark:bg-slate-700/50'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-500/10 p-3.5 sm:p-4 rounded-xl border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] backdrop-blur-sm flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />
          <span className="text-red-600 dark:text-slate-200 text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Form Content */}
      <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] transition-colors">
        {/* STEP 1: Restaurant Info */}
        {currentStep === 1 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-4">Restaurant Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Restaurant Name *</label>
                <input type="text" value={formData.restaurant.name} onChange={handleNameChange} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Slug *</label>
                <input type="text" value={formData.restaurant.slug} onChange={(e) => updateFormData('restaurant', 'slug', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.restaurant.phone} onChange={(e) => updateFormData('restaurant', 'phone', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input type="email" value={formData.restaurant.email} onChange={(e) => updateFormData('restaurant', 'email', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Website</label>
                <input type="text" value={formData.restaurant.website} onChange={(e) => updateFormData('restaurant', 'website', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Description</label>
                <textarea value={formData.restaurant.description} onChange={(e) => updateFormData('restaurant', 'description', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" rows={3} />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2: Admin Info */}
        {currentStep === 2 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-4">Restaurant Admin Account</h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 mb-4">This will create the primary RESTAURANT_MANAGER account. They will be forced to change this password on first login.</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">First Name</label>
                <input type="text" value={formData.admin.firstName} onChange={(e) => updateFormData('admin', 'firstName', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Last Name</label>
                <input type="text" value={formData.admin.lastName} onChange={(e) => updateFormData('admin', 'lastName', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email *</label>
                <input type="email" value={formData.admin.email} onChange={(e) => updateFormData('admin', 'email', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.admin.phone} onChange={(e) => updateFormData('admin', 'phone', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Username *</label>
                <input type="text" value={formData.admin.username} onChange={(e) => updateFormData('admin', 'username', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="hidden md:block"></div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Initial Password *</label>
                <input type="password" value={formData.admin.password} onChange={(e) => updateFormData('admin', 'password', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Confirm Password *</label>
                <input type="password" value={formData.admin.confirmPassword} onChange={(e) => updateFormData('admin', 'confirmPassword', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Branding */}
        {currentStep === 3 && (
          <div className="animate-in fade-in duration-300">
            <BrandingStep formData={formData} updateFormData={updateFormData} />
          </div>
        )}

        {/* STEP 4: Initial Branch */}
        {currentStep === 4 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-4">Initial Branch</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Branch Name *</label>
                <input type="text" value={formData.branch.name} onChange={(e) => updateFormData('branch', 'name', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Phone</label>
                <input type="text" value={formData.branch.phone} onChange={(e) => updateFormData('branch', 'phone', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Address</label>
                <input type="text" value={formData.branch.address} onChange={(e) => updateFormData('branch', 'address', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">City *</label>
                <input type="text" value={formData.branch.city} onChange={(e) => updateFormData('branch', 'city', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">District</label>
                <input type="text" value={formData.branch.district} onChange={(e) => updateFormData('branch', 'district', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Postal Code</label>
                <input type="text" value={formData.branch.postalCode} onChange={(e) => updateFormData('branch', 'postalCode', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Email</label>
                <input type="email" value={formData.branch.email} onChange={(e) => updateFormData('branch', 'email', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: POS Integration */}
        {currentStep === 5 && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700/50 pb-2 mb-4">POS Integration</h3>
            
            <div className="flex gap-4 mb-6">
              <button 
                onClick={() => updateFormData('pos', 'configureNow', false)}
                className={`flex-1 py-3 border rounded-lg font-medium transition-colors cursor-pointer ${!formData.pos.configureNow ? 'border-orange-500/50 bg-orange-500/10 text-orange-500 dark:text-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 'border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'}`}
              >
                Skip for now
              </button>
              <button 
                onClick={() => updateFormData('pos', 'configureNow', true)}
                className={`flex-1 py-3 border rounded-lg font-medium transition-colors cursor-pointer ${formData.pos.configureNow ? 'border-orange-500/50 bg-orange-500/10 text-orange-500 dark:text-orange-400 shadow-[0_0_15px_rgba(249,115,22,0.2)]' : 'border-slate-300 dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800/50 text-slate-600 dark:text-slate-400'}`}
              >
                Configure Now
              </button>
            </div>

            {formData.pos.configureNow && (
              <div className="space-y-4 animate-in fade-in slide-in-from-top-4 duration-300">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">POS Type</label>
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
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Base URL</label>
                      <input type="text" value={formData.pos.apiUrl} onChange={(e) => updateFormData('pos', 'apiUrl', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">External POS ID</label>
                        <input type="text" value={formData.pos.externalPosId} onChange={(e) => updateFormData('pos', 'externalPosId', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Timeout (ms)</label>
                        <input type="text" value={formData.pos.connectionTimeout} onChange={(e) => updateFormData('pos', 'connectionTimeout', e.target.value)} className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">API Credentials (Secret)</label>
                      <input type="password" value={formData.pos.apiCredentials} onChange={(e) => updateFormData('pos', 'apiCredentials', e.target.value)} placeholder="••••••••••" className="w-full px-3 py-2 bg-white dark:bg-slate-950/60 border border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500 rounded-lg text-slate-900 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 shadow-sm dark:shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)] transition-all placeholder:text-slate-400" />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 6: Features Management (NEW) */}
        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700/50 pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">Features Management</h3>
                </div>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Grant or restrict platform access, AI processing tools, and payment features for this restaurant.
                </p>
              </div>

              {/* Preset Selector */}
              <div className="flex items-center gap-1.5 bg-slate-100 dark:bg-slate-950/60 p-1 rounded-lg border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setFeaturePreset("all")}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  All Access
                </button>
                <button
                  type="button"
                  onClick={() => setFeaturePreset("recommended")}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md bg-orange-500 text-slate-950 shadow-sm transition-colors cursor-pointer"
                >
                  Recommended
                </button>
                <button
                  type="button"
                  onClick={() => setFeaturePreset("minimal")}
                  className="px-2.5 py-1 text-xs font-semibold rounded-md hover:bg-white dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Minimal
                </button>
              </div>
            </div>

            {/* Feature Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. Card Payment */}
              <div 
                onClick={() => toggleFeature('cardPayment')}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                  formData.features.cardPayment
                    ? 'bg-orange-500/5 dark:bg-orange-500/10 border-orange-500/40 shadow-[0_0_15px_rgba(249,115,22,0.15)]'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      formData.features.cardPayment
                        ? 'bg-orange-500 text-slate-950 shadow-[0_0_12px_rgba(249,115,22,0.4)]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Card Payment Gateway</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          PAYMENTS
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Grant online credit/debit card checkout, Stripe integration, and mobile wallets.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors flex-shrink-0 duration-200 ${
                    formData.features.cardPayment ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}>
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.features.cardPayment ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Super Admin Grant</span>
                  <span className={`font-semibold ${formData.features.cardPayment ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                    {formData.features.cardPayment ? '✓ Access Granted' : '✕ Restricted'}
                  </span>
                </div>
              </div>

              {/* 2. AI Menu Parsing */}
              <div 
                onClick={() => toggleFeature('aiMenuParsing')}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                  formData.features.aiMenuParsing
                    ? 'bg-purple-500/5 dark:bg-purple-500/10 border-purple-500/40 shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      formData.features.aiMenuParsing
                        ? 'bg-purple-500 text-white shadow-[0_0_12px_rgba(168,85,247,0.4)]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">AI Menu Parsing</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                          AI POWERED
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Extract PDF/photo menus automatically, extract prices, categories & dietary tags with AI.
                      </p>
                    </div>
                  </div>

                  {/* Toggle Switch */}
                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors flex-shrink-0 duration-200 ${
                    formData.features.aiMenuParsing ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}>
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.features.aiMenuParsing ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Super Admin Grant</span>
                  <span className={`font-semibold ${formData.features.aiMenuParsing ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400'}`}>
                    {formData.features.aiMenuParsing ? '✓ Access Granted' : '✕ Restricted'}
                  </span>
                </div>
              </div>

              {/* 3. Advanced Analytics & Export */}
              <div 
                onClick={() => toggleFeature('advancedAnalytics')}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                  formData.features.advancedAnalytics
                    ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500/40 shadow-[0_0_15px_rgba(99,102,241,0.15)]'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      formData.features.advancedAnalytics
                        ? 'bg-indigo-500 text-white shadow-[0_0_12px_rgba(99,102,241,0.4)]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <BarChart3 className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Advanced Sales Analytics</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
                          INSIGHTS
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Deep sales trends, popular dishes, peak hourly graphs, and CSV/Excel exports.
                      </p>
                    </div>
                  </div>

                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors flex-shrink-0 duration-200 ${
                    formData.features.advancedAnalytics ? 'bg-indigo-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}>
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.features.advancedAnalytics ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Super Admin Grant</span>
                  <span className={`font-semibold ${formData.features.advancedAnalytics ? 'text-indigo-600 dark:text-indigo-400' : 'text-slate-400'}`}>
                    {formData.features.advancedAnalytics ? '✓ Access Granted' : '✕ Restricted'}
                  </span>
                </div>
              </div>

              {/* 7. Customer Reviews & Feedback */}
              <div 
                onClick={() => toggleFeature('customerFeedback')}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                  formData.features.customerFeedback
                    ? 'bg-rose-500/5 dark:bg-rose-500/10 border-rose-500/40 shadow-[0_0_15px_rgba(244,63,94,0.15)]'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      formData.features.customerFeedback
                        ? 'bg-rose-500 text-white shadow-[0_0_12px_rgba(244,63,94,0.4)]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Customer Feedback Engine</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/20">
                          ENGAGE
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Gather ratings, dish feedback, and customer suggestions directly upon ordering.
                      </p>
                    </div>
                  </div>

                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors flex-shrink-0 duration-200 ${
                    formData.features.customerFeedback ? 'bg-rose-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}>
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.features.customerFeedback ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Super Admin Grant</span>
                  <span className={`font-semibold ${formData.features.customerFeedback ? 'text-rose-600 dark:text-rose-400' : 'text-slate-400'}`}>
                    {formData.features.customerFeedback ? '✓ Access Granted' : '✕ Restricted'}
                  </span>
                </div>
              </div>

              {/* 8. Multi-Language Menu */}
              <div 
                onClick={() => toggleFeature('multiLanguageMenu')}
                className={`p-4 rounded-xl border transition-all cursor-pointer relative overflow-hidden group select-none ${
                  formData.features.multiLanguageMenu
                    ? 'bg-emerald-500/5 dark:bg-emerald-500/10 border-emerald-500/40 shadow-[0_0_15px_rgba(16,185,129,0.15)]'
                    : 'bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 opacity-75 hover:opacity-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                      formData.features.multiLanguageMenu
                        ? 'bg-emerald-500 text-slate-950 shadow-[0_0_12px_rgba(16,185,129,0.4)]'
                        : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                    }`}>
                      <Globe className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-slate-900 dark:text-white">Multi-Language Menu</h4>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          GLOBAL
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                        Automatic multi-lingual translation for menus, modifiers, and guest ordering flows.
                      </p>
                    </div>
                  </div>

                  <div className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors flex-shrink-0 duration-200 ${
                    formData.features.multiLanguageMenu ? 'bg-emerald-500' : 'bg-slate-300 dark:bg-slate-700'
                  }`}>
                    <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                      formData.features.multiLanguageMenu ? 'translate-x-5' : 'translate-x-0'
                    }`} />
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between text-[11px]">
                  <span className="text-slate-500 dark:text-slate-400">Super Admin Grant</span>
                  <span className={`font-semibold ${formData.features.multiLanguageMenu ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                    {formData.features.multiLanguageMenu ? '✓ Access Granted' : '✕ Restricted'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 7: Review & Create */}
        {currentStep === 7 && (
          <div className="space-y-6 animate-in fade-in duration-300">
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white border-b border-slate-200 dark:border-slate-700/50 pb-2">Review & Create</h3>
            
            <div className="space-y-4 sm:space-y-6 text-sm">
              <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                <h4 className="font-semibold text-orange-500 dark:text-orange-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(249,115,22,0.4)]">Restaurant</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-slate-700 dark:text-slate-300">
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Name:</span> {formData.restaurant.name || "-"}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Slug:</span> {formData.restaurant.slug || "-"}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Email:</span> {formData.restaurant.email || "-"}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Phone:</span> {formData.restaurant.phone || "-"}</div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                <h4 className="font-semibold text-orange-500 dark:text-orange-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(249,115,22,0.4)]">Restaurant Admin</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-slate-700 dark:text-slate-300">
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Name:</span> {formData.admin.firstName} {formData.admin.lastName}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Username:</span> {formData.admin.username}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Email:</span> {formData.admin.email}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Role:</span> Restaurant Manager</div>
                </div>
              </div>

              <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                <h4 className="font-semibold text-orange-500 dark:text-orange-400 mb-3 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(249,115,22,0.4)]">Branch & POS</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 text-slate-700 dark:text-slate-300">
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Branch Name:</span> {formData.branch.name || "-"}</div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">City:</span> {formData.branch.city || "-"}</div>
                  <div>
                    <span className="font-medium text-slate-400 dark:text-slate-500">POS Integration:</span> {formData.pos.configureNow ? (
                      <span className="inline-flex items-center px-2 py-0.5 ml-1.5 rounded text-[11px] font-semibold bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30">
                        {formData.pos.type}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400 ml-1.5">Not Configured</span>
                    )}
                  </div>
                  <div><span className="font-medium text-slate-400 dark:text-slate-500">Branding:</span> Configured <span className="text-emerald-500 dark:text-emerald-400 font-bold">✓</span></div>
                </div>
              </div>

              {/* Features Management Summary */}
              <div className="bg-slate-50 dark:bg-slate-950/40 p-4 rounded-lg border border-slate-200 dark:border-slate-800">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-semibold text-orange-500 dark:text-orange-400 uppercase tracking-wider text-xs drop-shadow-[0_0_5px_rgba(249,115,22,0.4)] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Granted Features & Permissions</span>
                  </h4>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(6)}
                    className="text-xs text-orange-500 hover:underline cursor-pointer"
                  >
                    Edit Features
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${formData.features.cardPayment ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-300 dark:bg-slate-700 text-slate-500'}`}>
                      {formData.features.cardPayment ? '✓' : '✕'}
                    </span>
                    <span className={formData.features.cardPayment ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      Card Payment Gateway
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${formData.features.aiMenuParsing ? 'bg-purple-500 text-white font-bold' : 'bg-slate-300 dark:bg-slate-700 text-slate-500'}`}>
                      {formData.features.aiMenuParsing ? '✓' : '✕'}
                    </span>
                    <span className={formData.features.aiMenuParsing ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      AI Menu Parsing & OCR
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${formData.features.advancedAnalytics ? 'bg-indigo-500 text-white font-bold' : 'bg-slate-300 dark:bg-slate-700 text-slate-500'}`}>
                      {formData.features.advancedAnalytics ? '✓' : '✕'}
                    </span>
                    <span className={formData.features.advancedAnalytics ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      Advanced Sales Analytics
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${formData.features.customerFeedback ? 'bg-rose-500 text-white font-bold' : 'bg-slate-300 dark:bg-slate-700 text-slate-500'}`}>
                      {formData.features.customerFeedback ? '✓' : '✕'}
                    </span>
                    <span className={formData.features.customerFeedback ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      Customer Feedback Engine
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${formData.features.multiLanguageMenu ? 'bg-emerald-500 text-slate-950 font-bold' : 'bg-slate-300 dark:bg-slate-700 text-slate-500'}`}>
                      {formData.features.multiLanguageMenu ? '✓' : '✕'}
                    </span>
                    <span className={formData.features.multiLanguageMenu ? 'text-slate-800 dark:text-slate-200 font-medium' : 'text-slate-400'}>
                      Multi-Language Menu
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {currentStep === 7 && (
        <fieldset className="space-y-3 rounded-lg border p-4">
          <legend>Confirm your super-admin account</legend>
          <label className="block">Super-admin email
            <input type="email" autoComplete="username" className="glass-input block p-2" value={operatorEmail} onChange={e => setOperatorEmail(e.target.value)} />
          </label>
          <label className="block">Super-admin password
            <input type="password" autoComplete="current-password" className="glass-input block p-2" value={operatorPassword} onChange={e => setOperatorPassword(e.target.value)} />
          </label>
        </fieldset>
      )}
      {/* Bottom Error Banner (visible near Submit button) */}
      {error && (
        <div className="bg-red-500/10 p-3.5 sm:p-4 rounded-xl border border-red-500/30 shadow-[0_0_15px_rgba(239,68,68,0.1)] backdrop-blur-sm flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0" />
          <span className="text-red-600 dark:text-slate-200 text-sm font-medium">{error}</span>
        </div>
      )}

      {/* Navigation Buttons */}
      <div className="flex justify-between items-center pt-4">
        <button 
          onClick={handleBack} 
          disabled={currentStep === 1 || isLoading}
          className="px-6 py-2 text-slate-700 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60 border border-slate-300 dark:border-slate-600 rounded-lg transition-colors disabled:opacity-50 cursor-pointer"
        >
          Back
        </button>
        
        {currentStep < 7 ? (
          <button 
            onClick={handleNext}
            className="flex items-center gap-2 px-6 py-2 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg font-bold transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:shadow-[0_0_25px_rgba(249,115,22,0.8)] border border-orange-400/50 cursor-pointer"
          >
            Next <ChevronRight className="w-4 h-4" />
          </button>
        ) : (
          <button 
            onClick={handleSubmit}
            disabled={isLoading}
            className="flex items-center gap-2 px-6 py-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-lg font-bold transition-all disabled:opacity-70 shadow-[0_0_15px_rgba(16,185,129,0.4)] hover:shadow-[0_0_25px_rgba(16,185,129,0.8)] border border-emerald-300/50 cursor-pointer"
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
