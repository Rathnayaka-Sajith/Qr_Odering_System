'use client';

import React, { useState, useRef } from 'react';
import { FileSpreadsheet, CheckCircle2 } from 'lucide-react';

interface CsvUploadZoneProps {
  onFileUpload: (file: File) => void;
  uploadedFile: File | null;
}

export default function CsvUploadZone({ onFileUpload, uploadedFile }: CsvUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (file.name.endsWith('.csv') || file.name.endsWith('.xlsx')) {
      onFileUpload(file);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFile(e.target.files[0]);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`border-2 border-dashed rounded-3xl p-16 text-center transition-all duration-300 backdrop-blur-sm ${
        isDragging 
          ? 'border-orange-500 bg-orange-500/10 shadow-xl shadow-orange-500/10' 
          : 'border-white/30 dark:border-white/10 bg-white/30 dark:bg-white/5 hover:border-orange-300 dark:hover:border-orange-500/30'
      }`}
    >
      <input 
        type="file" 
        accept=".csv, .xlsx" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleFileChange}
      />

      {uploadedFile ? (
        <div className="flex flex-col items-center justify-center animate-scaleIn">
          <CheckCircle2 className="w-16 h-16 text-emerald-500 mb-4" />
          <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">{uploadedFile.name}</p>
          <p className="text-gray-500 mt-2">{formatFileSize(uploadedFile.size)}</p>
          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 text-orange-500 hover:text-orange-600 font-medium hover:scale-105 transition-all duration-200"
          >
            Change file
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center">
          <FileSpreadsheet className="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-xl font-semibold text-gray-700 dark:text-gray-300">Drag your CSV file here</p>
          <p className="text-gray-400 mt-2">or click to browse your files</p>
          <button 
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="mt-4 bg-orange-500 hover:bg-orange-600 text-white px-6 py-2.5 rounded-2xl font-medium transition-all duration-200 shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98]"
          >
            Browse Files
          </button>
          <p className="text-xs text-gray-400 mt-4">.csv, .xlsx files supported</p>
        </div>
      )}
    </div>
  );
}
