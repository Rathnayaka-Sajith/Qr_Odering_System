'use client';

import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  FileSpreadsheet, 
  Wifi, 
  Terminal, 
  Upload, 
  FileText
} from 'lucide-react';

export type SyncMethodType = 'CSV' | 'API' | 'LEGACY';

interface NewSyncModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSyncComplete: (method: SyncMethodType, detail: string) => void;
}

export default function NewSyncModal({ isOpen, onClose, onSyncComplete }: NewSyncModalProps) {
  const [selectedMethod, setSelectedMethod] = useState<SyncMethodType>('CSV');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingStep, setProcessingStep] = useState('');
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!isOpen || !mounted) return null;

  const handleStartSync = () => {
    setIsProcessing(true);
    setProcessingStep('Ingesting POS raw data...');

    setTimeout(() => {
      setProcessingStep('AI parsing & Zod schema validation...');
    }, 800);

    setTimeout(() => {
      setProcessingStep('Detecting price changes & new items...');
    }, 1600);

    setTimeout(() => {
      setIsProcessing(false);
      const detail = selectedMethod === 'CSV' 
        ? (selectedFile?.name || 'pos_menu_export.csv') 
        : selectedMethod === 'API' 
          ? 'POS Cloud API (Toast/Square)' 
          : 'Legacy Python DB Extractor';
      onSyncComplete(selectedMethod, detail);
      onClose();
    }, 2200);
  };

  const handleFileDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      setSelectedFile(e.dataTransfer.files[0]);
    }
  };

  const syncOptions: {
    id: SyncMethodType;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
    badge: string;
    badgeColor: string;
  }[] = [
    {
      id: 'CSV',
      title: 'CSV / File Upload',
      subtitle: 'Upload CSV or JSON files exported from your POS system',
      icon: <FileSpreadsheet className="w-5 h-5 text-blue-500" />,
      badge: 'Manual',
      badgeColor: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30',
    },
    {
      id: 'API',
      title: 'API Polling',
      subtitle: 'Direct real-time pull from your connected POS REST API',
      icon: <Wifi className="w-5 h-5 text-emerald-500" />,
      badge: 'Live',
      badgeColor: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30',
    },
    {
      id: 'LEGACY',
      title: 'Legacy Update (Python Extractor)',
      subtitle: 'Execute Python script for on-premise legacy database POS',
      icon: <Terminal className="w-5 h-5 text-amber-500" />,
      badge: 'Script',
      badgeColor: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30',
    },
  ];

  // Teleported to document.body so it blurs the entire screen (sidebar, header, content)
  return createPortal(
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/10 dark:bg-black/20 backdrop-blur-xl sm:backdrop-blur-2xl transition-all duration-300 animate-fadeIn"
      onClick={onClose}
    >
      {/* ── Glassy Frosted Window ───────────────────────────────────────── */}
      <div 
        className="w-full max-w-[490px] rounded-3xl bg-white/80 dark:bg-gray-900/70 backdrop-blur-3xl border border-white/60 dark:border-white/20 shadow-[0_25px_80px_rgba(0,0,0,0.4)] dark:shadow-[0_25px_80px_rgba(0,0,0,0.8)] overflow-hidden flex flex-col animate-scaleIn transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header - Glassy Crystalline Bar */}
        <div className="px-6 py-4 border-b border-white/50 dark:border-white/10 flex justify-between items-center bg-white/40 dark:bg-white/5 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-2xl bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 flex items-center justify-center backdrop-blur-sm">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-gray-900 dark:text-white text-base tracking-tight">
                New Menu Sync
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Choose a data ingestion source to pull menu updates
              </p>
            </div>
          </div>

          <button 
            onClick={onClose} 
            disabled={isProcessing}
            className="text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 p-2 rounded-2xl hover:bg-white/50 dark:hover:bg-white/10 transition-colors disabled:opacity-40"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-6 space-y-3.5 overflow-y-auto max-h-[75vh]">
          {isProcessing ? (
            /* Processing Animation Screen */
            <div className="py-10 flex flex-col items-center justify-center text-center space-y-3.5 animate-fadeIn">
              <div className="relative">
                <div className="w-14 h-14 rounded-full border-4 border-orange-500/20 border-t-orange-500 animate-spin flex items-center justify-center" />
                <Upload className="w-5 h-5 text-orange-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
              </div>

              <div>
                <h4 className="text-base font-bold text-gray-900 dark:text-white">
                  Running Menu Sync...
                </h4>
                <p className="text-xs text-orange-600 dark:text-orange-400 font-medium mt-1">
                  {processingStep}
                </p>
                <p className="text-[11px] text-gray-400 mt-2">
                  Matching items, validating types, and formatting food names.
                </p>
              </div>
            </div>
          ) : (
            <>
              {/* Option Selection List */}
              <div className="space-y-2">
                <label className="block text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Select Ingestion Method
                </label>

                {syncOptions.map((opt) => {
                  const isSelected = selectedMethod === opt.id;
                  return (
                    <div
                      key={opt.id}
                      onClick={() => setSelectedMethod(opt.id)}
                      className={`p-3 sm:p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 backdrop-blur-sm ${
                        isSelected
                          ? 'border-orange-500/50 bg-orange-500/15 dark:bg-orange-500/20 ring-2 ring-orange-500/30 shadow-sm'
                          : 'border-white/50 dark:border-white/10 hover:border-orange-500/30 bg-white/40 dark:bg-white/5 hover:bg-white/60 dark:hover:bg-white/10'
                      }`}
                    >
                      <div className={`p-2 rounded-xl mt-0.5 border shrink-0 ${
                        isSelected ? 'bg-white dark:bg-gray-800 border-orange-500/30 shadow-sm' : 'bg-white/60 dark:bg-white/10 border-white/40 dark:border-white/5'
                      }`}>
                        {opt.icon}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-bold text-gray-900 dark:text-white text-sm">
                            {opt.title}
                          </h4>
                          <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${opt.badgeColor}`}>
                            {opt.badge}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                          {opt.subtitle}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Sub-Settings for Selected Method */}
              {selectedMethod === 'CSV' && (
                <div className="mt-3 p-3.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/50 dark:border-white/10 backdrop-blur-sm space-y-2.5 animate-fadeIn">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                      Upload File (.csv, .xlsx, .json)
                    </span>
                    {selectedFile && (
                      <button 
                        onClick={() => setSelectedFile(null)}
                        className="text-[11px] text-red-500 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>

                  <input 
                    type="file"
                    ref={fileInputRef}
                    accept=".csv,.json,.xlsx,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setSelectedFile(e.target.files[0]);
                      }
                    }}
                  />

                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={handleFileDrop}
                    className="border-2 border-dashed border-white/60 dark:border-white/20 hover:border-orange-500/60 rounded-xl p-3.5 text-center cursor-pointer transition-all hover:bg-orange-500/5 bg-white/30 dark:bg-white/5"
                  >
                    {selectedFile ? (
                      <div className="flex items-center justify-center gap-2 text-xs font-semibold text-gray-800 dark:text-gray-200">
                        <FileText className="w-4 h-4 text-orange-500" />
                        <span>{selectedFile.name}</span>
                        <span className="text-gray-400 font-normal">
                          ({(selectedFile.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center space-y-0.5">
                        <Upload className="w-5 h-5 text-gray-400 mb-0.5" />
                        <p className="text-xs font-medium text-gray-700 dark:text-gray-300">
                          Click to browse or drop POS export file
                        </p>
                        <p className="text-[10px] text-gray-400">
                          Supported: CSV, JSON, TSV
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {selectedMethod === 'API' && (
                <div className="mt-3 p-3.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/50 dark:border-white/10 backdrop-blur-sm space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">Connected Endpoint</span>
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 text-[11px]">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 inline-block animate-pulse" /> Connected
                    </span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/60 dark:bg-gray-800/80 border border-white/60 dark:border-white/10 font-mono text-xs text-gray-700 dark:text-gray-300 truncate">
                    https://api.pos-cloud.internal/v2/menu/catalog
                  </div>
                </div>
              )}

              {selectedMethod === 'LEGACY' && (
                <div className="mt-3 p-3.5 rounded-2xl bg-white/40 dark:bg-white/5 border border-white/50 dark:border-white/10 backdrop-blur-sm space-y-2 animate-fadeIn">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-gray-700 dark:text-gray-300">Python Script Engine</span>
                    <span className="text-amber-600 dark:text-amber-400 font-semibold text-[11px]">Python 3.11</span>
                  </div>
                  <div className="p-2 rounded-xl bg-white/60 dark:bg-gray-800/80 border border-white/60 dark:border-white/10 font-mono text-xs text-gray-700 dark:text-gray-300 truncate">
                    python scripts/pos_extractor.py --id=colombo_bistro
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Actions - Glassy Bottom Bar */}
        {!isProcessing && (
          <div className="p-4 px-6 border-t border-white/50 dark:border-white/10 flex justify-end gap-3 bg-white/40 dark:bg-white/5 backdrop-blur-md shrink-0">
            <button 
              type="button" 
              onClick={onClose}
              className="px-4 py-2 rounded-2xl text-sm font-medium text-gray-600 dark:text-gray-300 hover:bg-white/60 dark:hover:bg-white/10 transition-colors"
            >
              Cancel
            </button>
            <button 
              type="button"
              onClick={handleStartSync}
              className="px-5 py-2.5 rounded-2xl text-sm font-semibold bg-orange-500 hover:bg-orange-600 text-white shadow-lg shadow-orange-500/25 flex items-center gap-2 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              <Upload className="w-4 h-4" />
              Start Sync
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}
