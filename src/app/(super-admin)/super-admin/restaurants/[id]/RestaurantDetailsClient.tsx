"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { 
  ArrowLeft, 
  Store, 
  User, 
  Building, 
  CreditCard,
  CheckCircle2, 
  XCircle, 
  Clock, 
  Settings, 
  Edit,
  X,
  Save,
  Sliders,
  AlertTriangle,
  Power
} from "lucide-react";
import CustomSelect from "@/components/CustomSelect";

export type BranchItem = {
  id: string;
  name: string;
  city: string;
  address: string;
  tables: number;
  qrActive: boolean;
  terminalStatus: "ONLINE" | "OFFLINE" | "STANDBY";
  status: "ACTIVE" | "INACTIVE";
};

export type RestaurantDetails = {
  id: string;
  name: string;
  restaurantCode: string;
  slug: string;
  email: string;
  phone: string;
  status: "ACTIVE" | "INACTIVE" | "PENDING";
  posConnection: {
    type: string;
    status: string;
    apiUrl?: string;
  };
  admin: {
    firstName: string;
    lastName: string;
    username: string;
    email: string;
    mustChangePassword: boolean;
  };
  branch: {
    name: string;
    city: string;
    address: string;
  };
  branchesList?: BranchItem[];
  settings: {
    onlineOrdering: boolean;
    tableQrOrdering: boolean;
    cardPayment?: boolean;
    aiMenuParsing?: boolean;
    autoAcceptOrders: boolean;
    menuAutoSync: boolean;
    maintenanceMode: boolean;
  };
};

export const PREDEFINED_RESTAURANTS: Record<string, RestaurantDetails> = {
  "mock-1": {
    id: "mock-1",
    name: "The Rustic Spoon",
    restaurantCode: "RS-1234",
    slug: "rustic-spoon",
    email: "contact@rusticspoon.com",
    phone: "+1 555-1234",
    status: "ACTIVE",
    posConnection: {
      type: "MOCK_POS",
      status: "CONNECTED",
      apiUrl: "https://api.mockpos.io/v1/rustic-spoon"
    },
    admin: {
      firstName: "John",
      lastName: "Doe",
      username: "johndoe",
      email: "john@rusticspoon.com",
      mustChangePassword: false
    },
    branch: {
      name: "Main Branch",
      city: "New York",
      address: "123 Main St, NY 10001"
    },
    settings: {
      onlineOrdering: true,
      tableQrOrdering: true,
      cardPayment: true,
      aiMenuParsing: true,
      autoAcceptOrders: true,
      menuAutoSync: false,
      maintenanceMode: false
    }
  },
  "mock-2": {
    id: "mock-2",
    name: "Sushi Zen",
    restaurantCode: "SZ-4560",
    slug: "sushi-zen",
    email: "contact@sushizen-sf.com",
    phone: "+1 415-555-4567",
    status: "INACTIVE",
    posConnection: {
      type: "CLOUD_POS",
      status: "STANDBY",
      apiUrl: "https://api.cloudpos.io/v2/sushizen"
    },
    admin: {
      firstName: "Jane",
      lastName: "Smith",
      username: "janesmith",
      email: "jane.smith@sushizen.com",
      mustChangePassword: false
    },
    branch: {
      name: "San Francisco Flagship",
      city: "San Francisco",
      address: "456 Market St, San Francisco, CA 94105"
    },
    settings: {
      onlineOrdering: false,
      tableQrOrdering: false,
      cardPayment: true,
      aiMenuParsing: true,
      autoAcceptOrders: false,
      menuAutoSync: true,
      maintenanceMode: true
    }
  }
};

export function getRestaurantData(id: string): RestaurantDetails {
  const norm = id.toLowerCase();
  if (norm === "mock-2" || norm.includes("sushi") || norm.includes("zen")) {
    return { ...PREDEFINED_RESTAURANTS["mock-2"], id };
  }
  if (norm === "mock-1" || norm.includes("rustic") || norm.includes("spoon")) {
    return { ...PREDEFINED_RESTAURANTS["mock-1"], id };
  }
  return {
    ...PREDEFINED_RESTAURANTS["mock-1"],
    id,
    name: id.replace(/[-_]/g, " ").replace(/\b\w/g, c => c.toUpperCase()),
    restaurantCode: `RS-${Math.floor(1000 + Math.random() * 9000)}`,
    slug: id.toLowerCase().replace(/[^a-z0-9]/g, "-")
  };
}

export default function RestaurantDetailsClient({
  initialId,
  initialData,
}: {
  initialId: string;
  initialData?: RestaurantDetails;
}) {
  const storageKey = `restaurant_details_${initialId}`;
  const defaultData = initialData ?? getRestaurantData(initialId);

  const [data, setData] = useState<RestaurantDetails>(defaultData);
  const [mounted, setMounted] = useState(false);

  // Modals state
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);

  // Form edit states
  const [editFormData, setEditFormData] = useState<RestaurantDetails>(defaultData);
  const [isSaving, setIsSaving] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error', message: string } | null>(null);

  // Prevent background scroll when modal is open
  useEffect(() => {
    if (!mounted) return;
    if (isEditModalOpen || isSettingsModalOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [mounted, isEditModalOpen, isSettingsModalOpen]);

  const mergeRestaurantData = (incoming: Partial<RestaurantDetails> | null): RestaurantDetails => {
    if (!incoming) return defaultData;
    return {
      ...defaultData,
      ...incoming,
      admin: {
        ...defaultData.admin,
        ...(incoming.admin || {})
      },
      branch: {
        ...defaultData.branch,
        ...(incoming.branch || {})
      },
      posConnection: {
        ...defaultData.posConnection,
        ...(incoming.posConnection || {})
      },
      settings: {
        ...defaultData.settings,
        ...(incoming.settings || {})
      },
      branchesList: incoming.branchesList || defaultData.branchesList
    };
  };

  // Sync mounted state
  useEffect(() => {
    setMounted(true);
    if (initialData) {
      setData(initialData);
      setEditFormData(initialData);
      return;
    }
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          const merged = mergeRestaurantData(parsed);
          setData(merged);
          setEditFormData(merged);
          return;
        } catch {}
      }
      setEditFormData(defaultData);
    }
  }, [storageKey, initialData]);

  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(null);
    }, 3500);
  };

  const handleOpenEdit = () => {
    setEditFormData(mergeRestaurantData(data));
    setIsEditModalOpen(true);
  };

  const handleOpenSettings = () => {
    setEditFormData(mergeRestaurantData(data));
    setIsSettingsModalOpen(true);
  };

  const handleToggleStatus = async () => {
    const prevStatus = data.status;
    const nextStatus = data.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
    const updated = {
      ...data,
      status: nextStatus as "ACTIVE" | "INACTIVE",
      branchesList: data.branchesList?.map(b => ({
        ...b,
        status: nextStatus as "ACTIVE" | "INACTIVE",
        qrActive: nextStatus === "ACTIVE"
      }))
    };
    setData(updated);
    try {
      const res = await fetch(`/api/restaurants/${initialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      showNotification(
        `${data.name} is now ${nextStatus === "ACTIVE" ? "Activated" : "Deactivated"}!`,
        nextStatus === "ACTIVE" ? "success" : "error"
      );
    } catch {
      setData({ ...data, status: prevStatus });
      showNotification(`Failed to update status for ${data.name}`, "error");
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch(`/api/restaurants/${initialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });
      if (!res.ok) throw new Error("Failed to update profile");
      setData(editFormData);
      setIsEditModalOpen(false);
      showNotification(`Profile for "${editFormData.name}" updated successfully!`);
    } catch {
      showNotification(`Failed to update profile for "${editFormData.name}"`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const res = await fetch(`/api/restaurants/${initialId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editFormData),
      });
      if (!res.ok) throw new Error("Failed to update settings");
      setData(editFormData);
      setIsSettingsModalOpen(false);
      showNotification(`Settings for "${editFormData.name}" updated successfully!`);
    } catch {
      showNotification(`Failed to update settings for "${editFormData.name}"`, "error");
    } finally {
      setIsSaving(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
            <CheckCircle2 className="w-4 h-4" />
            Active
          </span>
        );
      case 'INACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
            <XCircle className="w-4 h-4" />
            Inactive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
            <Clock className="w-4 h-4" />
            {status}
          </span>
        );
    }
  };

  const getPosBadge = (type: string) => {
    switch (type) {
      case 'CLOUD_POS':
        return (
          <span className="px-2.5 py-1 bg-blue-500/15 text-blue-600 dark:text-blue-300 border border-blue-500/30 rounded-md text-xs font-semibold uppercase tracking-wider inline-block">
            Cloud POS
          </span>
        );
      case 'MOCK_POS':
        return (
          <span className="px-2.5 py-1 bg-purple-500/15 text-purple-600 dark:text-purple-300 border border-purple-500/30 rounded-md text-xs font-semibold uppercase tracking-wider inline-block">
            Mock POS
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/30 rounded-md text-xs font-semibold uppercase tracking-wider inline-block">
            {type}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 relative">
      {/* Toast Notification (Portaled to document.body) */}
      {mounted && notification && typeof document !== "undefined" && createPortal(
        <div className="fixed top-5 right-5 z-[99999] animate-in slide-in-from-top-4 fade-in duration-300 pointer-events-none">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl border backdrop-blur-xl pointer-events-auto ${
            notification.type === 'success' 
              ? 'bg-slate-900/95 border-emerald-500/50 text-white shadow-[0_10px_35px_rgba(16,185,129,0.2)]' 
              : 'bg-slate-900/95 border-red-500/50 text-white shadow-[0_10px_35px_rgba(239,68,68,0.2)]'
          }`}>
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
            ) : (
              <XCircle className="w-5 h-5 text-red-400 flex-shrink-0" />
            )}
            <p className="text-sm font-semibold">{notification.message}</p>
          </div>
        </div>,
        document.body
      )}

      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <Link 
            href="/super-admin/restaurants" 
            className="p-2 bg-white/80 dark:bg-slate-900/60 backdrop-blur-md rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-300 dark:border-slate-600 shadow-sm dark:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:shadow-[0_0_15px_rgba(249,115,22,0.2)] group flex-shrink-0"
            aria-label="Back to restaurants"
          >
            <ArrowLeft className="w-5 h-5 text-slate-500 dark:text-slate-400 group-hover:text-orange-500 dark:group-hover:text-orange-400 transition-colors" />
          </Link>
          <div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white drop-shadow-md">{data.name}</h2>
              {getStatusBadge(data.status)}
              
              {/* Quick Status Toggle Action */}
              <button
                type="button"
                onClick={handleToggleStatus}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                  data.status === "ACTIVE"
                    ? "bg-slate-100 hover:bg-red-500/15 text-slate-700 hover:text-red-600 dark:bg-slate-800 dark:hover:bg-red-950/60 dark:text-slate-300 dark:hover:text-red-400 border-slate-300 dark:border-slate-600 hover:border-red-500/40"
                    : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.25)]"
                }`}
                title={data.status === "ACTIVE" ? "Click to deactivate" : "Click to activate"}
              >
                <Power className="w-3.5 h-3.5" />
                <span>{data.status === "ACTIVE" ? "Deactivate" : "Activate"}</span>
              </button>
            </div>
            <p className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm mt-0.5">ID: {data.restaurantCode}</p>
          </div>
        </div>

        {/* Action Buttons: Settings & Edit Profile */}
        <div className="flex items-center gap-3 w-full sm:w-auto">
          <button 
            type="button"
            onClick={handleOpenSettings}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-white/80 dark:bg-slate-900/60 backdrop-blur-md border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-200 rounded-lg text-sm font-medium hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-orange-500 dark:hover:text-orange-400 transition-all shadow-sm dark:shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:shadow-[0_0_15px_rgba(249,115,22,0.2)] cursor-pointer"
          >
            <Settings className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <span>Settings</span>
          </button>
          <button 
            type="button"
            onClick={handleOpenEdit}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2 bg-orange-500 hover:bg-orange-400 text-slate-950 rounded-lg text-sm font-bold transition-all shadow-[0_0_15px_rgba(249,115,22,0.4)] hover:shadow-[0_0_25px_rgba(249,115,22,0.8)] border border-orange-400/50 cursor-pointer"
          >
            <Edit className="w-4 h-4" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>

      {/* Grid of Restaurant Details Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        {/* Restaurant Info */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:bg-orange-500/10 transition-colors"></div>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/50 pb-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Store className="w-5 h-5 text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
              <h3 className="text-base sm:text-lg font-semibold tracking-wide">Restaurant Information</h3>
            </div>
            <button 
              type="button"
              onClick={handleOpenEdit}
              className="text-xs text-orange-500 dark:text-orange-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-4 text-sm">
            <div>
              <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Name</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.name}</p>
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Slug</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.slug}</p>
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Email</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.email || "-"}</p>
            </div>
            <div>
              <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Phone</p>
              <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.phone || "-"}</p>
            </div>
          </div>
        </div>

        {/* Admin Info */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:bg-orange-500/10 transition-colors"></div>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/50 pb-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <User className="w-5 h-5 text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
              <h3 className="text-base sm:text-lg font-semibold tracking-wide">Primary Admin</h3>
            </div>
            <button 
              type="button"
              onClick={handleOpenEdit}
              className="text-xs text-orange-500 dark:text-orange-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
          {data.admin ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Name</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.admin.firstName} {data.admin.lastName}</p>
              </div>
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Username</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.admin.username}</p>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Email</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 break-all">{data.admin.email}</p>
              </div>
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Password Status</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">
                  {data.admin.mustChangePassword ? (
                    <span className="text-amber-600 dark:text-amber-400 text-xs px-2 py-0.5 bg-amber-500/10 rounded-md border border-amber-500/20">Pending Reset</span>
                  ) : (
                    <span className="text-emerald-600 dark:text-emerald-400 text-xs px-2 py-0.5 bg-emerald-500/10 rounded-md border border-emerald-500/20">Set</span>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center h-24">No admin assigned.</p>
          )}
        </div>

        {/* Branch Info */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:bg-orange-500/10 transition-colors"></div>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/50 pb-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <Building className="w-5 h-5 text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
              <h3 className="text-base sm:text-lg font-semibold tracking-wide">Initial Branch</h3>
            </div>
            <button 
              type="button"
              onClick={handleOpenEdit}
              className="text-xs text-orange-500 dark:text-orange-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
          {data.branch ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Branch Name</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.branch.name}</p>
              </div>
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">City</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 truncate">{data.branch.city}</p>
              </div>
              <div className="col-span-1 sm:col-span-2">
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Address</p>
                <p className="font-medium text-slate-800 dark:text-slate-200 break-words">{data.branch.address}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center h-24">No branch configured.</p>
          )}
        </div>

        {/* POS Info */}
        <div className="bg-white/80 dark:bg-slate-900/40 backdrop-blur-md p-4 sm:p-6 rounded-xl border border-slate-200 dark:border-slate-700/50 shadow-sm dark:shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/5 rounded-bl-full -z-10 group-hover:bg-orange-500/10 transition-colors"></div>
          <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-700/50 pb-3">
            <div className="flex items-center gap-2 text-slate-900 dark:text-white">
              <CreditCard className="w-5 h-5 text-orange-500 dark:text-orange-400 drop-shadow-[0_0_8px_rgba(249,115,22,0.5)]" />
              <h3 className="text-base sm:text-lg font-semibold tracking-wide">POS Integration</h3>
            </div>
            <button 
              type="button"
              onClick={handleOpenEdit}
              className="text-xs text-orange-500 dark:text-orange-400 hover:underline flex items-center gap-1 font-medium cursor-pointer"
            >
              <Edit className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
          {data.posConnection ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-4 sm:gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Type</p>
                <div>{getPosBadge(data.posConnection.type)}</div>
              </div>
              <div>
                <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Status</p>
                <p className="font-medium text-slate-800 dark:text-slate-200">{data.posConnection.status}</p>
              </div>
              {data.posConnection.type !== "MOCK_POS" && (
                <div className="col-span-1 sm:col-span-2">
                  <p className="text-slate-400 dark:text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">API URL</p>
                  <p className="font-medium text-slate-800 dark:text-slate-200 font-mono text-xs p-2 bg-slate-100 dark:bg-slate-950/60 rounded-lg border border-slate-300 dark:border-slate-600 overflow-hidden text-ellipsis break-all">{data.posConnection.apiUrl || "-"}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 dark:text-slate-400 flex items-center justify-center h-24">POS not configured.</p>
          )}
        </div>
      </div>

      {/* EDIT PROFILE MODAL (Portaled to document.body to prevent layout clipping) */}
      {mounted && isEditModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsEditModalOpen(false);
          }}
        >
          <div className="my-auto w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl relative animate-scaleIn overflow-hidden flex flex-col max-h-[88vh]">
            <form onSubmit={handleSaveEdit} className="flex flex-col h-full max-h-[88vh] overflow-hidden">
              {/* Fixed Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-shrink-0 bg-white dark:bg-slate-900 z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 flex-shrink-0">
                    <Edit className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">Edit Restaurant Profile</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Update restaurant details, primary contact, and branch.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
                {/* Restaurant General */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-500 dark:text-orange-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    General Information
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Restaurant Name *
                      </label>
                      <input 
                        type="text" 
                        required
                        value={editFormData.name}
                        onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Slug *
                      </label>
                      <input 
                        type="text" 
                        required
                        value={editFormData.slug}
                        onChange={(e) => setEditFormData({ ...editFormData, slug: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Email
                      </label>
                      <input 
                        type="email" 
                        value={editFormData.email}
                        onChange={(e) => setEditFormData({ ...editFormData, email: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Phone
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.phone}
                        onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Status
                      </label>
                      <CustomSelect
                        value={editFormData.status.toLowerCase()}
                        onChange={(val) => setEditFormData({ ...editFormData, status: val.toUpperCase() as "ACTIVE" | "INACTIVE" | "PENDING" })}
                        options={[
                          { value: "active", label: "Active" },
                          { value: "inactive", label: "Inactive" },
                          { value: "pending", label: "Pending" }
                        ]}
                        className="w-full"
                      />
                    </div>
                  </div>
                </div>

                {/* Primary Admin */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-500 dark:text-orange-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    Primary Administrator
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        First Name
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.admin?.firstName ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          admin: { ...(editFormData.admin || defaultData.admin), firstName: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Last Name
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.admin?.lastName ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          admin: { ...(editFormData.admin || defaultData.admin), lastName: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Admin Email
                      </label>
                      <input 
                        type="email" 
                        value={editFormData.admin?.email ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          admin: { ...(editFormData.admin || defaultData.admin), email: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Branch Information */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-500 dark:text-orange-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    Initial Branch Location
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Branch Name
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.branch?.name ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          branch: { ...(editFormData.branch || defaultData.branch), name: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        City
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.branch?.city ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          branch: { ...(editFormData.branch || defaultData.branch), city: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        Full Address
                      </label>
                      <input 
                        type="text" 
                        value={editFormData.branch?.address ?? ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          branch: { ...(editFormData.branch || defaultData.branch), address: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500"
                      />
                    </div>
                  </div>
                </div>

                {/* POS Integration */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-500 dark:text-orange-400 border-b border-slate-200 dark:border-slate-800 pb-1.5">
                    POS Integration
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        POS Type
                      </label>
                      <CustomSelect
                        value={editFormData.posConnection?.type ?? "CLOUD_POS"}
                        onChange={(val) => setEditFormData({
                          ...editFormData,
                          posConnection: { ...(editFormData.posConnection || defaultData.posConnection), type: val }
                        })}
                        options={[
                          { value: "CLOUD_POS", label: "Cloud POS" },
                          { value: "MOCK_POS", label: "Mock POS" },
                          { value: "CUSTOM_POS", label: "Custom API POS" }
                        ]}
                        className="w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        POS Status
                      </label>
                      <CustomSelect
                        value={editFormData.posConnection?.status ?? "CONNECTED"}
                        onChange={(val) => setEditFormData({
                          ...editFormData,
                          posConnection: { ...(editFormData.posConnection || defaultData.posConnection), status: val }
                        })}
                        options={[
                          { value: "CONNECTED", label: "Connected" },
                          { value: "STANDBY", label: "Standby" },
                          { value: "DISCONNECTED", label: "Disconnected" }
                        ]}
                        className="w-full"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                        POS API Endpoint URL
                      </label>
                      <input 
                        type="url" 
                        placeholder="https://api.cloudpos.io/v2/..."
                        value={editFormData.posConnection?.apiUrl || ""}
                        onChange={(e) => setEditFormData({
                          ...editFormData,
                          posConnection: { ...(editFormData.posConnection || defaultData.posConnection), apiUrl: e.target.value }
                        })}
                        className="w-full px-3.5 py-2 bg-slate-50 dark:bg-slate-950/60 border border-slate-300 dark:border-slate-700 rounded-lg text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Fixed Modal Footer Buttons */}
              <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 flex-shrink-0 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm z-10">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-bold shadow-md shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Changes</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* SETTINGS MODAL (Portaled to document.body to prevent layout clipping) */}
      {mounted && isSettingsModalOpen && typeof document !== "undefined" && createPortal(
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-6 bg-black/80 backdrop-blur-md animate-fadeIn overflow-y-auto"
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsSettingsModalOpen(false);
          }}
        >
          <div className="my-auto w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-2xl shadow-2xl relative animate-scaleIn overflow-hidden flex flex-col max-h-[88vh]">
            <form onSubmit={handleSaveSettings} className="flex flex-col h-full max-h-[88vh] overflow-hidden">
              {/* Fixed Modal Header */}
              <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between flex-shrink-0 bg-white dark:bg-slate-900 z-10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-500 flex-shrink-0">
                    <Settings className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">Restaurant Settings</h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Configure ordering channels, sync toggles, and operations.</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsSettingsModalOpen(false)}
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Scrollable Form Body */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 custom-scrollbar">
                {/* Feature Toggles */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-orange-500 dark:text-orange-400 border-b border-slate-200 dark:border-slate-800 pb-1.5 flex items-center gap-2">
                    <Sliders className="w-4 h-4" />
                    <span>Feature & Ordering Toggles</span>
                  </h4>

                  {/* Online Ordering */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Online Ordering</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Allow customers to browse menu and place orders.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, onlineOrdering: !editFormData.settings.onlineOrdering }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.onlineOrdering ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.onlineOrdering ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Table QR Ordering */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Table QR Code Ordering</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Enable dine-in customers to order via tabletop QR codes.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, tableQrOrdering: !editFormData.settings.tableQrOrdering }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.tableQrOrdering ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.tableQrOrdering ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Card Payment Gateway */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">Card Payment Gateway</p>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                          PAYMENTS
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Enable online card checkout, Stripe processing, and digital wallets.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, cardPayment: !editFormData.settings.cardPayment }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.cardPayment ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.cardPayment ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* AI Menu Parsing */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900 dark:text-white">AI Menu Parsing & OCR</p>
                        <span className="text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20">
                          AI POWERED
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Super Admin permission for automated PDF/photo menu item extraction.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, aiMenuParsing: !editFormData.settings.aiMenuParsing }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.aiMenuParsing ? 'bg-purple-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.aiMenuParsing ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Auto Accept Orders */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Auto-Accept Incoming Orders</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Automatically push incoming orders to kitchen display.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, autoAcceptOrders: !editFormData.settings.autoAcceptOrders }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.autoAcceptOrders ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.autoAcceptOrders ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  {/* Menu Auto Sync */}
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">POS Menu Auto-Sync</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Automatically sync POS inventory & menu catalog every hour.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, menuAutoSync: !editFormData.settings.menuAutoSync }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.menuAutoSync ? 'bg-orange-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.menuAutoSync ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>
                </div>

                {/* Maintenance & Danger Zone */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-red-500 dark:text-red-400 border-b border-slate-200 dark:border-slate-800 pb-1.5 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" />
                    <span>Maintenance & Operations</span>
                  </h4>

                  <div className="flex items-center justify-between p-3 rounded-xl bg-red-500/5 border border-red-500/20">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Maintenance Mode</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Temporarily pauses new customer orders across all channels.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditFormData({
                        ...editFormData,
                        settings: { ...editFormData.settings, maintenanceMode: !editFormData.settings.maintenanceMode }
                      })}
                      className={`w-12 h-6 flex items-center rounded-full p-1 transition-colors duration-200 cursor-pointer ${
                        editFormData.settings.maintenanceMode ? 'bg-red-500' : 'bg-slate-300 dark:bg-slate-700'
                      }`}
                    >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ${
                        editFormData.settings.maintenanceMode ? 'translate-x-6' : 'translate-x-0'
                      }`} />
                    </button>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">Reset POS Sync Token</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Regenerate webhook credentials for POS integration.</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => showNotification("POS webhook token regenerated successfully!")}
                      className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-semibold rounded-lg text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
                    >
                      Regenerate
                    </button>
                  </div>
                </div>
              </div>

              {/* Fixed Modal Footer Buttons */}
              <div className="p-4 sm:p-5 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-3 flex-shrink-0 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm z-10">
                <button
                  type="button"
                  onClick={() => setIsSettingsModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-6 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-lg text-sm font-bold shadow-md shadow-orange-500/20 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-60 cursor-pointer"
                >
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      <span>Save Settings</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
