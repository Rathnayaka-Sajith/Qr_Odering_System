import React from "react";
import { Check, Smartphone, Monitor, Hexagon, Palette } from "lucide-react";

interface BrandingStepProps {
  formData: any;
  updateFormData: (section: any, field: string, value: any) => void;
}

const PREDEFINED_PALETTES = [
  {
    name: "Neon Cyber",
    colors: {
      customerPrimaryColor: "#00F0FF",
      customerSecondaryColor: "#0F172A",
      customerAccentColor: "#FF003C",
      customerBackgroundColor: "#050B14",
      customerTextColor: "#FFFFFF",
      adminPrimaryColor: "#00F0FF",
      adminSecondaryColor: "#0F172A",
      adminAccentColor: "#FF003C",
    }
  },
  {
    name: "Minimalist Clean",
    colors: {
      customerPrimaryColor: "#171717",
      customerSecondaryColor: "#F5F5F5",
      customerAccentColor: "#404040",
      customerBackgroundColor: "#FFFFFF",
      customerTextColor: "#171717",
      adminPrimaryColor: "#171717",
      adminSecondaryColor: "#F5F5F5",
      adminAccentColor: "#404040",
    }
  },
  {
    name: "Warm Sunset",
    colors: {
      customerPrimaryColor: "#FF6B6B",
      customerSecondaryColor: "#FFE66D",
      customerAccentColor: "#4ECDC4",
      customerBackgroundColor: "#F7FFF7",
      customerTextColor: "#2F2FA2",
      adminPrimaryColor: "#FF6B6B",
      adminSecondaryColor: "#FFE66D",
      adminAccentColor: "#4ECDC4",
    }
  },
  {
    name: "Deep Ocean",
    colors: {
      customerPrimaryColor: "#0369A1",
      customerSecondaryColor: "#E0F2FE",
      customerAccentColor: "#0284C7",
      customerBackgroundColor: "#F0F9FF",
      customerTextColor: "#0C4A6E",
      adminPrimaryColor: "#0369A1",
      adminSecondaryColor: "#E0F2FE",
      adminAccentColor: "#0284C7",
    }
  }
];

export function BrandingStep({ formData, updateFormData }: BrandingStepProps) {
  const b = formData.branding;

  const applyPalette = (paletteColors: any) => {
    Object.keys(paletteColors).forEach(key => {
      updateFormData('branding', key, paletteColors[key]);
    });
  };

  const ColorInput = ({ label, field, value }: { label: string, field: string, value: string }) => (
    <div className="flex flex-col gap-2 relative group">
      <label className="text-[10px] font-bold text-orange-400 tracking-widest uppercase ml-1 drop-shadow-[0_0_5px_rgba(249,115,22,0.3)]">{label}</label>
      <div className="flex items-center gap-3 bg-slate-900/60 backdrop-blur-xl border border-slate-600 p-2 rounded-xl transition-all group-hover:border-slate-500 focus-within:border-orange-500 focus-within:shadow-[0_0_20px_rgba(249,115,22,0.3)]">
        <div className="relative w-10 h-10 rounded-lg overflow-hidden ring-1 ring-white/10 shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] flex items-center justify-center">
          <input 
            type="color" 
            value={value} 
            onChange={(e) => updateFormData('branding', field, e.target.value)} 
            className="absolute -top-4 -left-4 w-20 h-20 cursor-pointer opacity-0 z-10"
          />
          <div className="absolute inset-0 z-0" style={{ backgroundColor: value }} />
          <Hexagon className="w-5 h-5 text-white/50 z-0 drop-shadow-md mix-blend-overlay" />
        </div>
        <div className="flex flex-col">
          <span className="text-xs text-slate-400 font-mono mb-0.5">HEX</span>
          <input 
            type="text" 
            value={value.toUpperCase()} 
            onChange={(e) => updateFormData('branding', field, e.target.value)}
            className="bg-transparent border-none outline-none text-slate-200 text-sm font-mono w-24 p-0 leading-none focus:text-orange-300 transition-colors"
            maxLength={7}
          />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-orange-500/20 pb-5 gap-4">
        <div>
          <h3 className="text-2xl font-bold text-white tracking-tight flex items-center gap-3">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-orange-400 to-amber-500 drop-shadow-[0_0_15px_rgba(249,115,22,0.5)]">
              Brand Identity
            </span> 
          </h3>
          <p className="text-sm text-slate-300 mt-1">Configure your platform's aesthetic with a live preview interface.</p>
        </div>
        <div className="flex-shrink-0">
          <div className="relative w-full max-w-[300px]">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Check className="h-4 w-4 text-orange-400 drop-shadow-[0_0_5px_rgba(249,115,22,0.8)]" />
            </div>
            <input 
              type="text" 
              placeholder="Logo URL (https://...)" 
              value={formData.branding.logoUrl} 
              onChange={(e) => updateFormData('branding', 'logoUrl', e.target.value)} 
              className="w-full pl-10 pr-4 py-2 bg-slate-950/60 border border-slate-600 rounded-xl text-slate-200 placeholder-slate-400 text-sm focus:ring-2 focus:ring-orange-500/40 focus:border-orange-500 transition-all shadow-[inset_0_2px_10px_rgba(0,0,0,0.5)] hover:border-slate-500" 
            />
          </div>
        </div>
      </div>
      
      <div className="mb-6 bg-slate-900/40 p-3.5 sm:p-4 rounded-2xl border border-slate-700/50 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
        <label className="flex items-center gap-2 text-xs font-bold text-orange-400 tracking-widest uppercase mb-3 sm:mb-4">
          <Palette className="w-4 h-4" /> Preset Themes
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-4">
          {PREDEFINED_PALETTES.map(palette => (
            <button
              key={palette.name}
              type="button"
              onClick={() => applyPalette(palette.colors)}
              className="flex flex-col gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl border border-slate-600 bg-slate-950/50 hover:bg-slate-800/80 hover:border-orange-500/50 hover:shadow-[0_0_15px_rgba(249,115,22,0.15)] transition-all group overflow-hidden relative"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
              <div className="flex w-full h-7 sm:h-8 rounded-lg overflow-hidden shadow-inner ring-1 ring-white/10 relative z-10">
                <div className="flex-1" style={{ backgroundColor: palette.colors.customerPrimaryColor }} />
                <div className="flex-1" style={{ backgroundColor: palette.colors.customerAccentColor }} />
                <div className="flex-1" style={{ backgroundColor: palette.colors.customerBackgroundColor }} />
              </div>
              <span className="text-[10px] sm:text-[11px] font-bold text-slate-300 group-hover:text-orange-300 transition-colors uppercase tracking-wider relative z-10 w-full text-center truncate">{palette.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        
        {/* Color Controls */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-slate-900/40 rounded-3xl p-4 sm:p-6 border border-cyan-500/20 shadow-[0_10px_40px_rgba(0,0,0,0.3)] relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[50px] -z-10 group-hover:bg-cyan-500/20 transition-colors"></div>
            
            <div className="flex items-center justify-between mb-5 sm:mb-6 border-b border-cyan-500/20 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg border border-blue-500/30">
                  <Smartphone className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base sm:text-lg">Customer App</h4>
                  <p className="text-[10px] text-blue-300/60 uppercase tracking-widest">Mobile Interface Colors</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
              <ColorInput label="Primary Base" field="customerPrimaryColor" value={b.customerPrimaryColor} />
              <ColorInput label="Secondary Base" field="customerSecondaryColor" value={b.customerSecondaryColor} />
              <ColorInput label="Accent / Action" field="customerAccentColor" value={b.customerAccentColor} />
              <ColorInput label="Main Background" field="customerBackgroundColor" value={b.customerBackgroundColor} />
              <ColorInput label="Typography" field="customerTextColor" value={b.customerTextColor} />
            </div>
          </div>

          <div className="bg-slate-900/40 rounded-3xl p-4 sm:p-6 border border-purple-500/20 shadow-[0_10px_40px_rgba(0,0,0,0.3)] relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-32 h-32 bg-purple-500/10 blur-[50px] -z-10 group-hover:bg-purple-500/20 transition-colors"></div>
            
            <div className="flex items-center justify-between mb-5 sm:mb-6 border-b border-purple-500/20 pb-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg border border-purple-500/30">
                  <Monitor className="w-5 h-5 text-purple-400" />
                </div>
                <div>
                  <h4 className="font-bold text-white text-base sm:text-lg">Admin Panel</h4>
                  <p className="text-[10px] text-purple-300/60 uppercase tracking-widest">Dashboard Interface Colors</p>
                </div>
              </div>
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
              <ColorInput label="Primary Base" field="adminPrimaryColor" value={b.adminPrimaryColor} />
              <ColorInput label="Secondary Base" field="adminSecondaryColor" value={b.adminSecondaryColor} />
              <ColorInput label="Accent / Action" field="adminAccentColor" value={b.adminAccentColor} />
            </div>
          </div>
        </div>

        {/* Live Previews - Side by Side */}
        <div className="xl:col-span-7 bg-slate-950/80 rounded-3xl p-4 sm:p-6 border border-slate-800 shadow-[inset_0_5px_30px_rgba(0,0,0,0.5)] relative overflow-hidden flex flex-col">
          <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px] pointer-events-none"></div>
          
          <div className="flex items-center justify-between mb-5 sm:mb-6 z-10 relative">
            <h4 className="text-xs sm:text-sm font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
              Live Synchronization
            </h4>
          </div>

          <div className="flex-1 flex flex-wrap items-center justify-center gap-6 sm:gap-8 z-10 relative w-full overflow-y-auto max-h-[800px]">
            
            {/* Customer App Preview */}
            <div className="flex flex-col items-center gap-4 w-full max-w-[280px]">
              <div className="px-3 py-1 bg-slate-800/80 rounded-full text-[10px] font-bold text-blue-400 uppercase tracking-widest border border-slate-700/50 backdrop-blur-md">
                Customer View
              </div>
              <div 
                className="w-full h-[540px] sm:h-[580px] rounded-[2.5rem] border-[8px] sm:border-[10px] border-slate-950 overflow-hidden relative shadow-[0_20px_50px_rgba(0,0,0,0.5)] ring-1 ring-white/10 transition-colors duration-500 ease-in-out"
                style={{ backgroundColor: b.customerBackgroundColor, color: b.customerTextColor }}
              >
                {/* Mobile Notch & Status Bar */}
                <div className="absolute top-0 inset-x-0 h-7 bg-slate-950 rounded-b-2xl w-32 mx-auto z-30"></div>
                <div className="absolute top-2 right-4 flex gap-1 z-30">
                  <div className="w-3 h-2 rounded-sm bg-white/50"></div>
                  <div className="w-4 h-2 rounded-sm bg-white/80"></div>
                </div>
                
                {/* Header */}
                <div 
                  className="h-44 relative overflow-hidden transition-colors duration-500 rounded-b-[2rem]"
                  style={{ backgroundColor: b.customerPrimaryColor }}
                >
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                  {/* Decorative glowing orb */}
                  <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full mix-blend-screen opacity-50 blur-[30px]" style={{ backgroundColor: b.customerAccentColor }}></div>
                  
                  <div className="absolute bottom-5 left-5 right-5 text-white z-10">
                    <h2 className="text-2xl font-black tracking-tight leading-tight">{formData.restaurant.name || "Quantum Eats"}</h2>
                    <p className="opacity-80 text-xs mt-1 font-medium">Digital Menu Experience</p>
                  </div>
                </div>

                {/* Content */}
                <div className="p-5 space-y-4 relative z-20 -mt-6">
                  {/* Search Bar */}
                  <div 
                    className="w-full py-3.5 px-4 rounded-2xl shadow-[0_8px_16px_rgba(0,0,0,0.1)] backdrop-blur-xl flex items-center gap-3 border border-white/5 transition-colors duration-500"
                    style={{ backgroundColor: `${b.customerSecondaryColor}EE` }}
                  >
                    <div className="w-4 h-4 rounded-full opacity-60" style={{ backgroundColor: b.customerTextColor }}></div>
                    <div className="w-32 h-2 rounded-full opacity-30" style={{ backgroundColor: b.customerTextColor }}></div>
                  </div>

                  {/* Categories */}
                  <div className="flex gap-2 overflow-hidden pb-1">
                    <div className="px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-500 shadow-md" style={{ backgroundColor: b.customerAccentColor, color: '#fff' }}>All</div>
                    <div className="px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-500 opacity-70" style={{ backgroundColor: `${b.customerSecondaryColor}99` }}>Popular</div>
                    <div className="px-4 py-1.5 rounded-full text-xs font-bold transition-colors duration-500 opacity-70" style={{ backgroundColor: `${b.customerSecondaryColor}99` }}>New</div>
                  </div>

                  {/* Menu Items */}
                  {[1, 2].map((i) => (
                    <div key={i} className="flex gap-4 p-3.5 rounded-2xl shadow-[0_4px_12px_rgba(0,0,0,0.05)] backdrop-blur-md border border-white/5 transition-colors duration-500" style={{ backgroundColor: `${b.customerSecondaryColor}AA` }}>
                      <div className="w-20 h-20 rounded-xl opacity-20 relative overflow-hidden" style={{ backgroundColor: b.customerTextColor }}>
                        <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent"></div>
                      </div>
                      <div className="flex-1 flex flex-col justify-between py-1">
                        <div>
                          <div className="w-4/5 h-3 rounded-full opacity-90 mb-2" style={{ backgroundColor: b.customerTextColor }}></div>
                          <div className="w-3/5 h-1.5 rounded-full opacity-40" style={{ backgroundColor: b.customerTextColor }}></div>
                        </div>
                        <div className="w-full flex justify-between items-center mt-2">
                          <div className="w-12 h-3.5 rounded-full opacity-90" style={{ backgroundColor: b.customerTextColor }}></div>
                          <div className="w-8 h-8 rounded-full flex items-center justify-center text-white text-lg font-bold shadow-lg transition-transform hover:scale-110 cursor-pointer" style={{ backgroundColor: b.customerAccentColor }}>+</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Bottom Nav */}
                <div className="absolute bottom-0 inset-x-0 h-20 pb-4 border-t backdrop-blur-2xl flex justify-around items-center px-8 border-white/5 transition-colors duration-500" style={{ backgroundColor: `${b.customerSecondaryColor}F5` }}>
                  <div className="flex flex-col items-center gap-1">
                    <div className="w-6 h-6 rounded-full" style={{ backgroundColor: b.customerPrimaryColor }}></div>
                    <div className="w-1 h-1 rounded-full" style={{ backgroundColor: b.customerPrimaryColor }}></div>
                  </div>
                  <div className="w-6 h-6 rounded-full opacity-30" style={{ backgroundColor: b.customerTextColor }}></div>
                  <div className="relative">
                    <div className="w-6 h-6 rounded-full opacity-30" style={{ backgroundColor: b.customerTextColor }}></div>
                    <div className="absolute -top-1 -right-1 w-3 h-3 rounded-full border-2 border-slate-900" style={{ backgroundColor: b.customerAccentColor }}></div>
                  </div>
                </div>
              </div>
            </div>

            {/* Admin Dashboard Preview */}
            <div className="flex flex-col items-center gap-4 w-full max-w-[400px]">
              <div className="px-3 py-1 bg-slate-800/80 rounded-full text-[10px] font-bold text-purple-400 uppercase tracking-widest border border-slate-700/50 backdrop-blur-md">
                Admin View
              </div>
              <div 
                className="w-full h-[380px] rounded-xl border border-slate-800 overflow-hidden relative shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col text-slate-200 transition-colors duration-500 ease-in-out bg-slate-950"
              >
                {/* Topbar */}
                <div className="h-12 flex items-center px-4 border-b border-white/5 transition-colors duration-500" style={{ backgroundColor: b.adminPrimaryColor }}>
                  <div className="flex gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-500/80 border border-black/20"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80 border border-black/20"></div>
                    <div className="w-2.5 h-2.5 rounded-full bg-green-500/80 border border-black/20"></div>
                  </div>
                  <div className="mx-auto text-xs font-bold tracking-wider text-white/90 drop-shadow-sm uppercase">
                    {formData.restaurant.name || "Restaurant"} ADMIN
                  </div>
                </div>

                <div className="flex flex-1 overflow-hidden relative">
                  {/* Decorative background for admin area */}
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-slate-800/30 via-slate-950 to-slate-950 pointer-events-none"></div>

                  {/* Sidebar */}
                  <div className="w-32 p-3 border-r border-white/5 space-y-2 z-10 transition-colors duration-500" style={{ backgroundColor: b.adminSecondaryColor }}>
                    <div className="w-8 h-8 rounded-lg mb-6 shadow-sm mx-auto flex items-center justify-center bg-white/5 border border-white/10">
                      <Hexagon className="w-5 h-5 text-white/80" />
                    </div>
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className={`h-7 rounded-lg flex items-center px-2 transition-all ${i === 1 ? 'bg-white/10 shadow-inner' : 'opacity-50'}`}>
                        <div className="w-3 h-3 rounded-sm shadow-sm mr-2 transition-colors duration-500" style={{ backgroundColor: i === 1 ? b.adminAccentColor : 'currentColor' }}></div>
                        <div className="w-12 h-1.5 rounded-full bg-current opacity-70"></div>
                      </div>
                    ))}
                  </div>

                  {/* Main Content */}
                  <div className="flex-1 p-5 space-y-5 relative z-10">
                    <div className="flex justify-between items-center">
                      <div className="h-4 w-24 rounded-full bg-slate-800/80"></div>
                      <div className="h-6 w-20 rounded-md bg-white/5 border border-white/10"></div>
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      {/* Metric Card 1 */}
                      <div className="h-20 rounded-xl border border-white/5 p-3 flex flex-col justify-between relative overflow-hidden group bg-slate-900/60 backdrop-blur-md shadow-lg">
                        <div className="absolute top-0 right-0 w-12 h-12 -mr-3 -mt-3 rounded-full opacity-20 transition-all duration-700 group-hover:scale-150 blur-md" style={{ backgroundColor: b.adminAccentColor }}></div>
                        <div className="w-10 h-1.5 rounded-full bg-slate-700"></div>
                        <div className="flex items-end justify-between">
                          <div className="w-16 h-5 rounded-md bg-slate-200"></div>
                          <div className="w-6 h-6 rounded-md flex items-center justify-center bg-white/5 backdrop-blur-sm border border-white/10 text-[8px] text-emerald-400 font-bold">+5%</div>
                        </div>
                      </div>
                      {/* Metric Card 2 */}
                      <div className="h-20 rounded-xl border border-white/5 p-3 flex flex-col justify-between bg-slate-900/60 backdrop-blur-md shadow-lg relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-12 h-12 -mr-3 -mt-3 rounded-full opacity-10 blur-md bg-cyan-500"></div>
                        <div className="w-12 h-1.5 rounded-full bg-slate-700"></div>
                        <div className="w-14 h-5 rounded-md bg-slate-200"></div>
                      </div>
                    </div>

                    {/* Chart Area */}
                    <div className="h-24 rounded-xl border border-white/5 p-4 flex items-end gap-1.5 bg-slate-900/60 backdrop-blur-md shadow-lg relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent z-0"></div>
                      {[30, 50, 40, 70, 55, 90, 65, 80].map((h, i) => (
                        <div key={i} className="flex-1 rounded-t-sm relative z-10 transition-all duration-500 group" style={{ height: `${h}%` }}>
                          <div className="absolute inset-0 opacity-80 group-hover:opacity-100 transition-opacity" style={{ backgroundColor: b.adminAccentColor }}></div>
                          <div className="absolute top-0 inset-x-0 h-1 bg-white/40 rounded-t-sm"></div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>

      </div>
    </div>
  );
}

