'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CloudUpload, X } from 'lucide-react';

interface ImageUploadZoneProps {
  currentImage?: string;
  onImageChange: (file: File | null) => void;
}

export default function ImageUploadZone({ currentImage, onImageChange }: ImageUploadZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [preview, setPreview] = useState<string | null>(currentImage || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (currentImage) {
      setPreview(currentImage);
    }
  }, [currentImage]);

  useEffect(() => {
    return () => { if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview); };
  }, [preview]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    
    const url = URL.createObjectURL(file);
    setPreview(url);
    onImageChange(file);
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

  const removeImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    setPreview(null);
    onImageChange(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      onClick={() => fileInputRef.current?.click()}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all duration-300 cursor-pointer ${
        isDragging 
          ? 'border-orange-500 bg-orange-500/10 backdrop-blur-sm shadow-lg shadow-orange-500/10' 
          : 'border-white/30 dark:border-white/10 bg-white/30 dark:bg-white/5 backdrop-blur-sm hover:border-orange-300 dark:hover:border-orange-500/30 hover:bg-white/40 dark:hover:bg-white/10'
      }`}
    >
      <input 
        type="file" 
        accept="image/jpeg,image/png"
        className="hidden" 
        ref={fileInputRef}
        onChange={handleFileChange}
      />

      {preview ? (
        <div className="relative w-full h-40">
          <img 
            src={preview} 
            alt="Preview" 
            className="w-full h-full object-contain rounded-xl"
          />
          <button 
            onClick={removeImage}
            className="absolute -top-2 -right-2 bg-white/80 backdrop-blur-sm rounded-full text-red-500 hover:text-red-700 shadow-lg hover:scale-110 transition-all duration-200"
            type="button"
          >
            <X className="w-6 h-6 p-1 bg-red-100 rounded-full" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-4">
          <CloudUpload className="w-10 h-10 text-gray-400 dark:text-gray-500 mb-3" />
          <p className="text-gray-500 dark:text-gray-400 mb-1">Drag & drop image here, or click to browse</p>
          <p className="text-xs text-gray-400 dark:text-gray-500">PNG, JPG up to 5MB</p>
        </div>
      )}
    </div>
  );
}
