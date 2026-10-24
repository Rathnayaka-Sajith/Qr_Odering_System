"use client";

import React, { useState } from 'react';
import { MapPin, X, Users, Palette, Search, PlusCircle, Store, Sparkles, Edit2, ChevronLeft, ChevronRight, UserPlus, Upload } from 'lucide-react';
import Link from 'next/link';

interface Restaurant {
  id: string;
  name: string;
  location: string;
  logoUrl: string;
}

interface Admin {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
}

const DUMMY_RESTAURANTS: Restaurant[] = [
  { id: '1', name: 'The Rusty Spoon', location: 'New York, NY', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=RS&backgroundColor=0ea5e9' },
  { id: '2', name: 'Sushi Zenith', location: 'San Francisco, CA', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=SZ&backgroundColor=f43f5e' },
  { id: '3', name: 'Bella Italia', location: 'Chicago, IL', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=BI&backgroundColor=22c55e' },
  { id: '4', name: 'Burger Haven', location: 'Austin, TX', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=BH&backgroundColor=eab308' },
  { id: '5', name: 'Vegan Delight', location: 'Portland, OR', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=VD&backgroundColor=8b5cf6' },
  { id: '6', name: 'Steakhouse 99', location: 'Miami, FL', logoUrl: 'https://api.dicebear.com/7.x/initials/svg?seed=S9&backgroundColor=ec4899' },
];

const DUMMY_ADMINS: Admin[] = [
  { id: '1', name: 'John Doe', email: 'john@example.com', phone: '+1 555-0100', role: 'Owner' },
  { id: '2', name: 'Jane Smith', email: 'jane@example.com', phone: '+1 555-0101', role: 'Manager' },
];

export default function RestaurantsPage() {
  const [search, setSearch] = useState('');
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [activeTab, setActiveTab] = useState<'details' | 'admins' | 'features'>('details');
  
  const [selectedAdmin, setSelectedAdmin] = useState<Admin | null>(null);
  const [isEditingAdmin, setIsEditingAdmin] = useState(false);
  const [isAddingAdmin, setIsAddingAdmin] = useState(false);
  const [isEditingRestaurant, setIsEditingRestaurant] = useState(false);

  const filteredRestaurants = DUMMY_RESTAURANTS.filter((r) =>
    r.name.toLowerCase().includes(search.toLowerCase()) || 
    r.location.toLowerCase().includes(search.toLowerCase())
  );

  const handleCloseModal = () => {
    setSelectedRestaurant(null);
    setSelectedAdmin(null);
    setIsEditingAdmin(false);
    setIsAddingAdmin(false);
    setIsEditingRestaurant(false);
  };

  const handleTabChange = (tab: 'details' | 'admins' | 'features') => {
    setActiveTab(tab);
    setSelectedAdmin(null);
    setIsEditingAdmin(false);
    setIsAddingAdmin(false);
    setIsEditingRestaurant(false);
  };

  return (
    <div className="relative min-h-full">
      {/* Header Actions */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-8 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-white drop-shadow-md">Restaurants</h2>
          <p className="text-slate-400 mt-1">Manage and configure your registered venues.</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search restaurants..." 
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-900/50 border border-slate-700/50 rounded-xl text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 transition-all backdrop-blur-md"
            />
          </div>
          <Link 
            href="/super-admin/register"
            className="flex items-center gap-2 px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-semibold rounded-xl shadow-[0_0_15px_rgba(6,182,212,0.3)] hover:shadow-[0_0_25px_rgba(6,182,212,0.5)] transition-all whitespace-nowrap"
          >
            <PlusCircle className="w-5 h-5" />
            <span className="hidden sm:inline">New Restaurant</span>
          </Link>
        </div>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRestaurants.map((restaurant) => (
          <div 
            key={restaurant.id}
            onClick={() => {
              setSelectedRestaurant(restaurant);
              setActiveTab('details');
            }}
            className="group relative bg-slate-900/40 backdrop-blur-xl border border-slate-700/50 rounded-2xl p-6 cursor-pointer overflow-hidden transition-all duration-300 hover:-translate-y-2 hover:shadow-[0_10px_40px_rgba(34,211,238,0.15)] hover:border-cyan-500/30 flex flex-col items-center text-center"
          >
            {/* Subtle background glow effect on hover */}
            <div className="absolute inset-0 bg-gradient-to-b from-cyan-500/0 via-cyan-500/0 to-cyan-500/5 opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
            
            {/* Logo */}
            <div className="w-20 h-20 rounded-2xl overflow-hidden mb-4 shadow-lg border border-slate-700/50 group-hover:shadow-[0_0_20px_rgba(255,255,255,0.1)] transition-all duration-300">
              <img src={restaurant.logoUrl} alt={restaurant.name} className="w-full h-full object-cover" />
            </div>
            
            {/* Details */}
            <h3 className="text-xl font-bold text-white mb-1 group-hover:text-cyan-50 transition-colors drop-shadow-sm">
              {restaurant.name}
            </h3>
            <div className="flex items-center gap-1.5 text-sm text-slate-400 group-hover:text-slate-300 transition-colors">
              <MapPin className="w-4 h-4" />
              <span>{restaurant.location}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Popup / Slide-over Menu for Restaurant Management */}
      {selectedRestaurant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 md:p-12 animate-in fade-in duration-300">
          {/* Backdrop */}
          <div 
            className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" 
            onClick={handleCloseModal}
          ></div>
          
          {/* Modal Container */}
          <div className="relative w-full max-w-5xl h-[85vh] bg-slate-900 border border-slate-700 rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row animate-in zoom-in-95 duration-300">
            
            {/* Close Button */}
            <button 
              onClick={handleCloseModal}
              className="absolute top-4 right-4 p-2 bg-slate-800/50 hover:bg-slate-700 rounded-full text-slate-400 hover:text-white transition-colors z-20"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Sidebar for Restaurant Specific Nav */}
            <div className="w-full md:w-64 bg-slate-950/50 border-r border-slate-800 flex flex-col shrink-0">
              <div className="p-6 md:p-8 border-b border-slate-800 flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-xl overflow-hidden mb-3 shadow-md border border-slate-700/50">
                  <img src={selectedRestaurant.logoUrl} alt={selectedRestaurant.name} className="w-full h-full object-cover" />
                </div>
                <h3 className="text-lg font-bold text-white leading-tight mb-1">{selectedRestaurant.name}</h3>
                <p className="text-xs text-slate-400">{selectedRestaurant.location}</p>
              </div>
              
              <div className="flex-1 p-4 space-y-2">
                <p className="px-3 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Management</p>
                
                <button 
                  onClick={() => handleTabChange('details')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'details' 
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Store className="w-4 h-4" />
                  Details
                </button>

                <button 
                  onClick={() => handleTabChange('admins')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'admins' 
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  Admins
                </button>

                <button 
                  onClick={() => handleTabChange('features')}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${
                    activeTab === 'features' 
                      ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                      : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200 border border-transparent'
                  }`}
                >
                  <Sparkles className="w-4 h-4" />
                  Features
                </button>
              </div>
            </div>

            {/* Main Content Area of the Modal */}
            <div className="flex-1 bg-slate-900/40 p-6 md:p-8 overflow-y-auto custom-scrollbar">
              
              {activeTab === 'admins' && (
                <div className="animate-in fade-in duration-300 relative h-full flex flex-col">
                  {selectedAdmin ? (
                    /* --- Admin Details & Edit View --- */
                    <div className="animate-in slide-in-from-right-8 duration-300">
                      <div className="flex items-center justify-between mb-6 pr-12">
                        <button 
                          onClick={() => { setSelectedAdmin(null); setIsEditingAdmin(false); }}
                          className="text-sm font-medium text-slate-400 hover:text-cyan-400 flex items-center gap-1 transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" /> Back to Admins
                        </button>
                        {!isEditingAdmin && (
                          <button 
                            onClick={() => setIsEditingAdmin(true)}
                            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-cyan-400 rounded-lg transition-colors border border-slate-700 shadow-sm"
                            title="Edit Admin"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>

                      <div className="py-2">
                        <div className="flex items-center gap-5 mb-8">
                          <div className="w-16 h-16 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center text-2xl font-bold border border-cyan-500/20 shadow-[0_0_15px_rgba(6,182,212,0.15)]">
                            {selectedAdmin.name.charAt(0)}
                          </div>
                          <div>
                            <h3 className="text-2xl font-bold text-white mb-1">{selectedAdmin.name}</h3>
                            <span className="px-2.5 py-0.5 rounded-full bg-slate-900/80 text-slate-300 text-xs font-medium border border-slate-700">
                              {selectedAdmin.role}
                            </span>
                          </div>
                        </div>

                        {isEditingAdmin ? (
                          <div className="space-y-4 animate-in fade-in duration-300">
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
                              <input type="text" defaultValue={selectedAdmin.name} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition-all" />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
                              <input type="email" defaultValue={selectedAdmin.email} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition-all" />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">Phone Number</label>
                              <input type="text" defaultValue={selectedAdmin.phone} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition-all" />
                            </div>
                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-800">
                              <button onClick={() => setIsEditingAdmin(false)} className="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">Cancel</button>
                              <button onClick={() => setIsEditingAdmin(false)} className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-colors shadow-[0_0_15px_rgba(6,182,212,0.3)]">Save Changes</button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-6 animate-in fade-in duration-300">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                              <div>
                                <p className="text-xs font-medium text-slate-500 mb-1.5">Email Address</p>
                                <p className="text-slate-200 font-medium">{selectedAdmin.email}</p>
                              </div>
                              <div>
                                <p className="text-xs font-medium text-slate-500 mb-1.5">Phone Number</p>
                                <p className="text-slate-200 font-medium">{selectedAdmin.phone}</p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : isAddingAdmin ? (
                    /* --- Add New Admin View --- */
                    <div className="animate-in slide-in-from-right-8 duration-300">
                      <div className="flex items-center justify-between mb-6 pr-12">
                        <button 
                          onClick={() => setIsAddingAdmin(false)}
                          className="text-sm font-medium text-slate-400 hover:text-cyan-400 flex items-center gap-1 transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" /> Back to Admins
                        </button>
                      </div>
                      <div className="py-2">
                        <h3 className="text-2xl font-bold text-white mb-1">Add New Admin</h3>
                        <p className="text-slate-400 text-sm mb-8">Create a new admin account for {selectedRestaurant.name}.</p>
                        
                        <div className="space-y-4">
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
                              <input type="text" placeholder="e.g. Sarah Connor" className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition-all" />
                            </div>
                            <div>
                              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
                              <input type="email" placeholder="sarah@example.com" className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:ring-1 focus:ring-cyan-500/50 focus:outline-none transition-all" />
                            </div>
                            <div className="flex justify-end gap-3 mt-8 pt-6 border-t border-slate-800">
                              <button onClick={() => setIsAddingAdmin(false)} className="px-5 py-2.5 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors">Cancel</button>
                              <button onClick={() => setIsAddingAdmin(false)} className="px-5 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl transition-colors shadow-[0_0_15px_rgba(6,182,212,0.3)]">Create Admin</button>
                            </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* --- Admin List View --- */
                    <div className="animate-in fade-in duration-300">
                      <div className="flex justify-between items-center mb-8 pr-12">
                        <div>
                          <h4 className="text-xl font-bold text-white mb-1">Restaurant Admins</h4>
                          <p className="text-slate-400 text-sm">Manage the staff and owners who have access.</p>
                        </div>
                        <button 
                          onClick={() => setIsAddingAdmin(true)}
                          className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-sm font-medium rounded-xl border border-slate-700 transition-colors shadow-sm hover:border-slate-600"
                        >
                          <UserPlus className="w-4 h-4" />
                          Add Admin
                        </button>
                      </div>
                      
                      <div className="space-y-3">
                        {DUMMY_ADMINS.map(admin => (
                          <div 
                            key={admin.id}
                            onClick={() => setSelectedAdmin(admin)}
                            className="bg-slate-800/30 hover:bg-slate-800/60 rounded-xl border border-slate-700/50 p-4 flex items-center justify-between cursor-pointer transition-all hover:border-cyan-500/30 group hover:shadow-[0_4px_20px_rgba(0,0,0,0.2)]"
                          >
                            <div className="flex items-center gap-4">
                              <div className="w-11 h-11 rounded-full bg-slate-900/80 flex items-center justify-center text-slate-300 font-bold group-hover:bg-cyan-500/10 group-hover:text-cyan-400 transition-colors border border-slate-700/50 group-hover:border-cyan-500/30">
                                {admin.name.charAt(0)}
                              </div>
                              <div>
                                <h5 className="text-white font-medium mb-0.5 group-hover:text-cyan-50 transition-colors">{admin.name}</h5>
                                <p className="text-slate-400 text-xs">{admin.email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="px-2.5 py-1 rounded-md bg-slate-900/50 text-slate-400 text-xs font-medium border border-slate-700/50">
                                {admin.role}
                              </span>
                              <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-cyan-400 transition-colors" />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'details' && (
                <div className="animate-in fade-in duration-300 max-w-3xl mx-auto py-2">
                  <div className="flex justify-between items-start mb-8 border-b border-slate-800/50 pb-8">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-24 h-24 rounded-full overflow-hidden border border-slate-700/50 bg-slate-900 shadow-sm">
                          <img src={selectedRestaurant.logoUrl} alt={selectedRestaurant.name} className="w-full h-full object-cover" />
                        </div>
                        <button className="text-xs font-medium text-slate-500 hover:text-cyan-400 transition-colors">Change Photo</button>
                      </div>
                      <div className="pb-4">
                        <h2 className="text-3xl font-bold text-white tracking-tight">{selectedRestaurant.name}</h2>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => setIsEditingRestaurant(!isEditingRestaurant)}
                      className="px-4 py-2 mt-2 bg-slate-800/50 hover:bg-slate-700 border border-slate-700/50 rounded-lg text-sm font-medium text-slate-300 hover:text-white transition-colors"
                    >
                      {isEditingRestaurant ? 'Cancel Editing' : 'Edit Profile'}
                    </button>
                  </div>

                  {!isEditingRestaurant ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-y-8 gap-x-6 mb-12">
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Address</p>
                        <p className="text-slate-300 text-sm leading-relaxed">{selectedRestaurant.location}</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Contact</p>
                        <p className="text-slate-300 text-sm">+1 (555) 123-4567</p>
                      </div>
                      <div>
                        <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Email</p>
                        <p className="text-slate-300 text-sm">contact@{selectedRestaurant.name.toLowerCase().replace(/\s+/g, '')}.com</p>
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-12 animate-in fade-in">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Restaurant Name</label>
                        <input type="text" defaultValue={selectedRestaurant.name} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Address</label>
                        <input type="text" defaultValue={selectedRestaurant.location} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Contact Number</label>
                        <input type="text" defaultValue="+1 (555) 123-4567" className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
                        <input type="email" defaultValue={`contact@${selectedRestaurant.name.toLowerCase().replace(/\s+/g, '')}.com`} className="w-full bg-slate-900/50 border border-slate-700 rounded-xl px-4 py-2.5 text-white focus:border-cyan-500/50 focus:outline-none" />
                      </div>
                      <div className="sm:col-span-2 flex justify-end mt-4">
                        <button onClick={() => setIsEditingRestaurant(false)} className="px-6 py-2.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold rounded-xl text-sm transition-colors shadow-sm">Save Changes</button>
                      </div>
                    </div>
                  )}

                  {/* Refined Theme Section */}
                  <div className="pt-8 border-t border-slate-800/50">
                    <h4 className="text-sm font-semibold text-white mb-1">Brand Colors</h4>
                    <p className="text-xs text-slate-400 mb-6">Select the primary accent color for the digital menu interface.</p>
                    
                    <div className="flex items-center gap-4">
                      {['bg-cyan-500', 'bg-emerald-500', 'bg-violet-500', 'bg-rose-500', 'bg-amber-500', 'bg-slate-200'].map((colorClass, idx) => (
                         <button 
                           key={idx} 
                           className={`w-8 h-8 rounded-full ${colorClass} cursor-pointer transition-transform hover:scale-110 flex items-center justify-center ${idx === 0 ? 'ring-[3px] ring-slate-400 ring-offset-4 ring-offset-slate-900' : 'opacity-70 hover:opacity-100'}`} 
                         >
                           {idx === 0 && <div className="w-2.5 h-2.5 bg-slate-900 rounded-full"></div>}
                         </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'features' && (
                <div className="animate-in fade-in duration-300">
                  <h4 className="text-xl font-bold text-white mb-2">Subscription Features</h4>
                  <p className="text-slate-400 text-sm mb-6">Enable or disable premium platform capabilities for {selectedRestaurant.name}.</p>
                  
                  <div className="space-y-4">
                    {/* Feature 1 */}
                    <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 p-5 flex items-center justify-between transition-all hover:bg-slate-800/50 group">
                      <div>
                        <h5 className="text-white font-medium mb-1 flex items-center gap-2">
                          AI Menu Recommendations
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-400 border border-purple-500/20">PREMIUM</span>
                        </h5>
                        <p className="text-slate-400 text-sm group-hover:text-slate-300 transition-colors">Uses AI to suggest pairings and popular items to diners.</p>
                      </div>
                      <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-cyan-500 transition-colors shadow-[0_0_10px_rgba(6,182,212,0.4)]">
                        <span className="inline-block h-4 w-4 translate-x-6 rounded-full bg-white transition-transform" />
                      </button>
                    </div>

                    {/* Feature 2 */}
                    <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 p-5 flex items-center justify-between transition-all hover:bg-slate-800/50 group">
                      <div>
                        <h5 className="text-white font-medium mb-1 flex items-center gap-2">
                          Online Payments
                        </h5>
                        <p className="text-slate-400 text-sm group-hover:text-slate-300 transition-colors">Allow customers to pay their bill directly from their phone.</p>
                      </div>
                      <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-slate-700 border border-slate-600 transition-colors">
                        <span className="inline-block h-4 w-4 translate-x-1 rounded-full bg-slate-400 transition-transform" />
                      </button>
                    </div>

                    {/* Feature 3 */}
                    <div className="bg-slate-800/30 rounded-xl border border-slate-700/50 p-5 flex items-center justify-between transition-all hover:bg-slate-800/50 group">
                      <div>
                        <h5 className="text-white font-medium mb-1 flex items-center gap-2">
                          Advanced Analytics
                        </h5>
                        <p className="text-slate-400 text-sm group-hover:text-slate-300 transition-colors">Detailed insights on menu performance and diner behavior.</p>
                      </div>
                      <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-cyan-500 transition-colors shadow-[0_0_10px_rgba(6,182,212,0.4)]">
                        <span className="inline-block h-4 w-4 translate-x-6 rounded-full bg-white transition-transform" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
          </div>
        </div>
      )}
    </div>
  );
}

