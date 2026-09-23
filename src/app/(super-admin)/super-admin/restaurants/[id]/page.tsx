import React from "react";
import { notFound } from "next/navigation";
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
  Edit
} from "lucide-react";

export default async function RestaurantDetailsPage({ params }: { params: { id: string } }) {
  // Hardcoded dummy data for pure frontend operation
  const restaurant = {
    id: params.id,
    restaurantCode: `RES-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`,
    name: "Burger King (Frontend Demo)",
    slug: "burger-king-demo",
    email: "contact@bk-demo.com",
    phone: "+1 234 567 890",
    status: "ACTIVE",
    users: [
      {
        role: "RESTAURANT_MANAGER",
        firstName: "John",
        lastName: "Smith",
        username: "jsmith",
        email: "john@bk-demo.com",
        mustChangePassword: false,
      }
    ],
    branches: [
      {
        name: "Times Square Branch",
        city: "New York",
        address: "123 Broadway, NY 10036",
      }
    ],
    posConnection: {
      type: "CLOUD_POS",
      status: "CONNECTED",
      apiUrl: "https://api.pos-cloud.com/v1/sync",
    }
  };

  const admin = restaurant.users.find(u => u.role === "RESTAURANT_MANAGER");
  const branch = restaurant.branches[0];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-emerald-500/10 text-emerald-400 border-emerald-500/20 shadow-[0_0_10px_rgba(16,185,129,0.1)]">
            <CheckCircle2 className="w-4 h-4" />
            Active
          </span>
        );
      case 'INACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-red-500/10 text-red-400 border-red-500/20 shadow-[0_0_10px_rgba(239,68,68,0.1)]">
            <XCircle className="w-4 h-4" />
            Inactive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium border bg-amber-500/10 text-amber-400 border-amber-500/20 shadow-[0_0_10px_rgba(245,158,11,0.1)]">
            <Clock className="w-4 h-4" />
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in zoom-in-95 duration-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link 
            href="/super-admin/restaurants" 
            className="p-2 bg-slate-900/40 backdrop-blur-md rounded-lg hover:bg-slate-800 transition-colors border border-slate-700/50 shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:shadow-[0_0_15px_rgba(6,182,212,0.2)] group"
          >
            <ArrowLeft className="w-5 h-5 text-slate-400 group-hover:text-cyan-400 transition-colors" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-2xl font-bold text-white drop-shadow-md">{restaurant.name}</h2>
              {getStatusBadge(restaurant.status)}
            </div>
            <p className="text-slate-400 text-sm mt-1">ID: {restaurant.restaurantCode}</p>
          </div>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-900/40 backdrop-blur-md border border-slate-700/50 text-slate-300 rounded-lg text-sm font-medium hover:bg-slate-800/50 hover:text-cyan-400 transition-all shadow-[0_4px_12px_rgba(0,0,0,0.1)] hover:shadow-[0_0_15px_rgba(6,182,212,0.2)]">
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <button className="flex items-center gap-2 px-4 py-2 bg-cyan-500 hover:bg-cyan-400 text-slate-950 rounded-lg text-sm font-bold transition-all shadow-[0_0_15px_rgba(6,182,212,0.4)] hover:shadow-[0_0_25px_rgba(6,182,212,0.8)] border border-cyan-300/50">
            <Edit className="w-4 h-4" />
            Edit Profile
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Restaurant Info */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/5 rounded-bl-full -z-10 group-hover:bg-cyan-500/10 transition-colors"></div>
          <div className="flex items-center gap-2 mb-4 text-white border-b border-slate-700/50 pb-3">
            <Store className="w-5 h-5 text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]" />
            <h3 className="text-lg font-semibold tracking-wide">Restaurant Information</h3>
          </div>
          <div className="grid grid-cols-2 gap-y-6 gap-x-4 text-sm">
            <div>
              <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Name</p>
              <p className="font-medium text-slate-200">{restaurant.name}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Slug</p>
              <p className="font-medium text-slate-200">{restaurant.slug}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Email</p>
              <p className="font-medium text-slate-200">{restaurant.email || "-"}</p>
            </div>
            <div>
              <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Phone</p>
              <p className="font-medium text-slate-200">{restaurant.phone || "-"}</p>
            </div>
          </div>
        </div>

        {/* Admin Info */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/5 rounded-bl-full -z-10 group-hover:bg-blue-500/10 transition-colors"></div>
          <div className="flex items-center gap-2 mb-4 text-white border-b border-slate-700/50 pb-3">
            <User className="w-5 h-5 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
            <h3 className="text-lg font-semibold tracking-wide">Primary Admin</h3>
          </div>
          {admin ? (
            <div className="grid grid-cols-2 gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Name</p>
                <p className="font-medium text-slate-200">{admin.firstName} {admin.lastName}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Username</p>
                <p className="font-medium text-slate-200">{admin.username}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Email</p>
                <p className="font-medium text-slate-200">{admin.email}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Password Status</p>
                <p className="font-medium text-slate-200">
                  {admin.mustChangePassword ? (
                    <span className="text-amber-400 text-xs px-2 py-0.5 bg-amber-500/10 rounded-md border border-amber-500/20">Pending Reset</span>
                  ) : (
                    <span className="text-emerald-400 text-xs px-2 py-0.5 bg-emerald-500/10 rounded-md border border-emerald-500/20">Set</span>
                  )}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 flex items-center justify-center h-24">No admin assigned.</p>
          )}
        </div>

        {/* Branch Info */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-bl-full -z-10 group-hover:bg-purple-500/10 transition-colors"></div>
          <div className="flex items-center gap-2 mb-4 text-white border-b border-slate-700/50 pb-3">
            <Building className="w-5 h-5 text-purple-400 drop-shadow-[0_0_8px_rgba(168,85,247,0.5)]" />
            <h3 className="text-lg font-semibold tracking-wide">Initial Branch</h3>
          </div>
          {branch ? (
            <div className="grid grid-cols-2 gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Branch Name</p>
                <p className="font-medium text-slate-200">{branch.name}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">City</p>
                <p className="font-medium text-slate-200">{branch.city}</p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Address</p>
                <p className="font-medium text-slate-200">{branch.address}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-slate-500 flex items-center justify-center h-24">No branch configured.</p>
          )}
        </div>

        {/* POS Info */}
        <div className="bg-slate-900/40 backdrop-blur-md p-6 rounded-xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)] space-y-4 relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-bl-full -z-10 group-hover:bg-emerald-500/10 transition-colors"></div>
          <div className="flex items-center gap-2 mb-4 text-white border-b border-slate-700/50 pb-3">
            <CreditCard className="w-5 h-5 text-emerald-400 drop-shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
            <h3 className="text-lg font-semibold tracking-wide">POS Integration</h3>
          </div>
          {restaurant.posConnection ? (
            <div className="grid grid-cols-2 gap-y-6 gap-x-4 text-sm">
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Type</p>
                <p className="font-medium text-slate-200 px-2 py-1 bg-slate-800/80 rounded-md border border-slate-700/50 inline-block">{restaurant.posConnection.type}</p>
              </div>
              <div>
                <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">Status</p>
                <p className="font-medium text-slate-200">{restaurant.posConnection.status}</p>
              </div>
              {restaurant.posConnection.type !== "MOCK_POS" && (
                <div className="col-span-2">
                  <p className="text-slate-500 uppercase text-[10px] font-bold tracking-wider mb-1">API URL</p>
                  <p className="font-medium text-slate-200 font-mono text-xs p-2 bg-slate-950/50 rounded-lg border border-slate-700/50 overflow-hidden text-ellipsis">{restaurant.posConnection.apiUrl || "-"}</p>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-slate-500 flex items-center justify-center h-24">POS not configured.</p>
          )}
        </div>
      </div>
    </div>
  );
}
