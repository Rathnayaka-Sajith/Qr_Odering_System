'use client';

import { useState } from 'react';
import { RestaurantTable } from '@/lib/admin-mock-data';
import { 
  SlidersHorizontal, QrCode, Printer, MoreHorizontal, X,
  Umbrella, Utensils, Sofa, Wine, DoorOpen,
  Users, ConciergeBell, Receipt, Brush, UsersRound, Sun, Lock, Zap
} from 'lucide-react';

interface TableCardProps {
  table: RestaurantTable;
  onEdit: (table: RestaurantTable) => void;
  onDownloadQR: (table: RestaurantTable) => void;
  onPrintQR: (table: RestaurantTable) => void;
  onViewQR: () => void;
}

export default function TableCard({ table, onEdit, onDownloadQR, onPrintQR, onViewQR }: TableCardProps) {
  const [showOptions, setShowOptions] = useState(false);
  // Map typeIcon to Lucide component
  const getIcon = () => {
    switch (table.typeIcon) {
      case 'umbrella': return <Umbrella size={16} className="text-gray-500" />;
      case 'utensils': return <Utensils size={16} className="text-gray-500" />;
      case 'sofa': return <Sofa size={16} className="text-gray-500" />;
      case 'glass': return <Wine size={16} className="text-gray-500" />;
      case 'door': return <DoorOpen size={16} className="text-gray-500" />;
      default: return null;
    }
  };

  // Status badge styling
  const getStatusStyle = () => {
    switch (table.status) {
      case 'available':
        return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20';
      case 'occupied':
        return 'bg-orange-500/15 text-orange-700 dark:text-orange-400 border border-orange-500/20';
      case 'reserved':
        return 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20';
      default:
        return 'bg-gray-500/15 text-gray-700 dark:text-gray-400 border border-gray-500/20';
    }
  };

  const getStatusDot = () => {
    switch (table.status) {
      case 'available': return 'bg-emerald-500';
      case 'occupied': return 'bg-orange-500';
      case 'reserved': return 'bg-indigo-500';
      default: return 'bg-gray-500';
    }
  };

  const formatStatus = () => {
    const base = table.status.charAt(0).toUpperCase() + table.status.slice(1);
    return table.statusDetail ? `${base} (${table.statusDetail})` : base;
  };

  return (
    <div className="glass-card rounded-2xl hover:-translate-y-1 hover:shadow-xl transition-all duration-300 p-5 flex flex-col h-full">
      {/* Top Header Section */}
      <div className="flex justify-between items-start mb-4">
        <div className="flex gap-3">
          <div className="pt-1">
            <input type="checkbox" className="w-4 h-4 rounded border-gray-300 dark:border-gray-600 text-orange-500 focus:ring-orange-500 cursor-pointer accent-orange-500" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[17px] font-bold text-slate-800 dark:text-white leading-tight">{table.name}</h3>
              {getIcon()}
            </div>
            <p className="text-[13px] text-slate-500 dark:text-slate-400 mt-0.5">
              {table.location} &bull; {table.subLocation}
            </p>
          </div>
        </div>
        <div className={`px-2.5 py-1 rounded-full text-[11px] font-bold flex items-center gap-1.5 backdrop-blur-xs shadow-xs ${getStatusStyle()}`}>
          <div className={`w-1.5 h-1.5 rounded-full ${getStatusDot()}`}></div>
          {formatStatus()}
        </div>
      </div>

      {/* Main Info Box */}
      <div className="bg-white/30 dark:bg-white/5 backdrop-blur-sm rounded-xl border border-white/30 dark:border-white/10 p-4 flex justify-between flex-1 mb-4">
        <div className="flex flex-col gap-2.5 justify-center">
          {/* Seats & Shape */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200">
              <Users size={15} className="text-slate-500" />
              <span className="text-[13px] font-bold">Seats {table.seats}</span>
            </div>
            <span className="text-[10px] font-bold tracking-wider text-slate-600 dark:text-slate-300 bg-white/50 dark:bg-white/10 px-1.5 py-0.5 rounded border border-white/30 dark:border-white/10">
              {table.shape}
            </span>
          </div>

          {/* Dynamic Extra Info Rows */}
          {table.server && (
            <div className="flex items-center gap-1.5 text-[12px] text-teal-700 dark:text-teal-400 font-medium">
              <ConciergeBell size={14} />
              <span>Server: {table.server}</span>
            </div>
          )}
          {table.checkDetails && (
            <div className="flex items-center gap-1.5 text-[12px] text-teal-700 dark:text-teal-400 font-medium">
              <Receipt size={14} />
              <span>{table.checkDetails}</span>
            </div>
          )}
          {table.turnTime && (
            <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 font-medium">
              <Brush size={14} />
              <span>{table.turnTime}</span>
            </div>
          )}
          {table.partyName && (
            <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 font-medium">
              <UsersRound size={14} />
              <span>Party: {table.partyName}</span>
            </div>
          )}
          {table.extraInfo && (
            <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 font-medium">
              {table.extraInfo.includes('Sunshade') ? <Sun size={14} /> : <Lock size={14} className="text-teal-700 dark:text-teal-400" />}
              <span className={table.extraInfo.includes('Tasting') ? 'text-teal-700 dark:text-teal-400' : ''}>{table.extraInfo}</span>
            </div>
          )}

          {/* Payment Status */}
          <div className="flex items-center gap-1.5 text-[12px] text-slate-500 dark:text-slate-400 mt-1">
            <Zap size={14} className="text-teal-600 dark:text-teal-400 fill-teal-600/20" />
            <span>{table.paymentStatus}</span>
          </div>
        </div>

        {/* QR Code Graphic */}
        <button 
          onClick={onViewQR}
          className="bg-white/60 dark:bg-white/10 backdrop-blur-sm rounded-lg p-2 shadow-sm border border-white/40 dark:border-white/10 flex flex-col items-center justify-center min-w-[70px] hover:shadow-md hover:scale-105 transition-all duration-200 group"
        >
          <div className="w-10 h-10 mb-1 opacity-90 group-hover:opacity-100 transition-opacity bg-white rounded-sm overflow-hidden flex items-center justify-center">
            <img 
              src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(table.name)}`} 
              alt="QR Code" 
              className="w-[90%] h-[90%] object-contain mix-blend-multiply dark:mix-blend-normal"
              loading="lazy"
            />
          </div>
          <span className="text-[8px] font-bold text-orange-600 dark:text-orange-500 text-center tracking-wider leading-none mt-0.5">
            {table.qrCodeLabel}
          </span>
        </button>
      </div>

      {/* Footer Actions */}
      <div className="flex items-center justify-end pt-2 mt-auto min-h-[28px]">
        {showOptions ? (
          <div className="flex w-full items-center justify-between animate-fadeIn">
            <button 
              onClick={() => onEdit(table)}
              className="flex items-center gap-1.5 text-[12px] font-semibold text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
            >
              <SlidersHorizontal size={14} />
              Edit Config
            </button>
            <div className="flex items-center gap-3 text-slate-400">
              <button onClick={() => onDownloadQR(table)} className="hover:text-slate-700 dark:hover:text-white transition-colors" title="Download QR">
                <QrCode size={16} />
              </button>
              <button onClick={() => onPrintQR(table)} className="hover:text-slate-700 dark:hover:text-white transition-colors" title="Print QR">
                <Printer size={16} />
              </button>
              <button onClick={() => setShowOptions(false)} className="hover:text-slate-700 dark:hover:text-white transition-colors ml-1 bg-slate-100 dark:bg-white/10 p-1 rounded-full" title="Close Options">
                <X size={12} />
              </button>
            </div>
          </div>
        ) : (
          <button 
            onClick={() => setShowOptions(true)}
            className="text-slate-400 hover:text-orange-500 transition-colors p-1 rounded hover:bg-slate-100 dark:hover:bg-white/5"
            title="More Options"
          >
            <MoreHorizontal size={20} />
          </button>
        )}
      </div>
    </div>
  );
}
