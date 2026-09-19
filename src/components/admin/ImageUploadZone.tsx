'use client';

import React, { useState, useRef, useEffect } from 'react';
import { CloudUpload, X } from 'lucide-react';
import Image from 'next/image';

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
      className={`relative border-2 border-dashed rounded-xl p-6 text-center transition-all cursor-pointer ${
        isDragging 
          ? 'border-orange-500 bg-orange-50 dark:bg-orange-500/5' 
          : 'border-gray-300 dark:border-gray-600 bg-gray-50 dark:bg-gray-800/50 hover:border-gray-400 dark:hover:border-gray-500'
      }`}
    >
      <input 
        type="file" 
        accept="image/*" 
        className="hidden" 
        ref={fileInputRef}
        onChange={handleFileChange}
      />

      {preview ? (
        <div className="relative w-full h-40">
          <img 
            src={preview} 
            alt="Preview" 
            className="w-full h-full object-contain rounded-lg"
          />
          <button 
            onClick={removeImage}
            className="absolute -top-2 -right-2 bg-white rounded-full text-red-500 hover:text-red-700 shadow-sm transition-colors"
            type="button"
          >
            <X className="w-6 h-6 p-1 bg-red-100 rounded-full" />
          </button>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-4">
          <CloudUpload className="w-10 h-10 text-gray-400 mb-3" />
          <p className="text-gray-500 mb-1">Drag & drop image here, or click to browse</p>
          <p className="text-xs text-gray-400">PNG, JPG up to 5MB</p>
        </div>
      )}
    </div>
  );
}
