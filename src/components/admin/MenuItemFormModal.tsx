'use client';

import { useState, useEffect, useRef } from 'react';
import { AdminMenuItem } from '@/lib/admin-data';
import { X, Plus, UtensilsCrossed } from 'lucide-react';
import ImageUploadZone from './ImageUploadZone';
import { SkeletonBlock, SkeletonStatus } from './AdminSkeleton';
import { convertImageToPng } from '@/lib/image-utils';

interface MenuItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: AdminMenuItem | null;
  onSave: (item: Partial<AdminMenuItem>) => Promise<boolean> | void;
}

export default function MenuItemFormModal({ isOpen, onClose, item, onSave }: MenuItemFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Appetizers');
  const [price, setPrice] = useState('');
  const uploadRequest = useRef(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [validationError, setValidationError] = useState('');
  const [saving, setSaving] = useState(false);
  const [image, setImage] = useState<string | undefined>();
  const [variants, setVariants] = useState<{ name: string; price: number }[]>([]);
  const [modifiers, setModifiers] = useState<string[]>([]);

  useEffect(() => {
    uploadRequest.current++;
    setUploading(false);
    setUploadError('');
    setValidationError('');
    setSaving(false);
    if (item) {
      setName(item.name);
      setDescription(item.description);
      setCategory(item.category);
      setPrice(item.price.toString());
      setImage(item.image);
      setVariants(item.variants || []);
      setModifiers(item.modifiers || []);
    } else {
      setName('');
      setDescription('');
      setCategory('Appetizers');
      setPrice('');
      setImage(undefined);
      setVariants([]);
      setModifiers([]);
    }
  }, [item, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSave = async () => {
    if (uploading || uploadError || saving) return;
    const trimmedName = name.trim();
    const parsedPrice = Number(price);
    if (!trimmedName) {
      setValidationError('Item name is required.');
      return;
    }
    if (price.trim() === '' || Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setValidationError('Enter a valid non-negative price.');
      return;
    }
    setValidationError('');
    setSaving(true);
    try {
      const result = await onSave({
        id: item?.id,
        name: trimmedName,
        description: description.trim(),
        category,
        price: parsedPrice,
        image,
        variants,
        modifiers,
      });
      if (result !== false) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleImageChange = async (file: File | null) => {
    const requestId = ++uploadRequest.current;
    setUploadError('');
    setUploading(Boolean(file));
    if (!file) {
      setImage(undefined);
      return;
    }
    try {
      const upload = (image: Blob, name: string) => {
        const formData = new FormData();
        formData.append('file', image, name);
        return fetch('/api/admin/upload', { method: 'POST', body: formData });
      };
      let res = await upload(file, file.name);
      if (res.status === 415 && requestId === uploadRequest.current) {
        const converted = await convertImageToPng(file).catch(() => {
          throw new Error('This browser could not open the image. Export it as PNG or WebP and try again.');
        });
        if (requestId !== uploadRequest.current) return;
        res = await upload(converted, 'converted.png');
      }
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || 'Image upload failed.');
      if (requestId === uploadRequest.current) setImage(data.url);
    } catch (err) {
      if (requestId === uploadRequest.current) {
        setUploadError(err instanceof Error ? err.message : 'Image upload failed.');
      }
    } finally {
      if (requestId === uploadRequest.current) setUploading(false);
    }
  };

  const addVariant = () => setVariants([...variants, { name: '', price: 0 }]);
  const removeVariant = (index: number) => setVariants(variants.filter((_, i) => i !== index));
  const updateVariant = (index: number, field: 'name' | 'price', value: string | number) => {
    setVariants((prev) =>
      prev.map((variant, i) => {
        if (i !== index) return variant;
        return field === 'name'
          ? { ...variant, name: String(value) }
          : { ...variant, price: Number(value) || 0 };
      })
    );
  };

  const addModifier = () => setModifiers([...modifiers, '']);
  const removeModifier = (index: number) => setModifiers(modifiers.filter((_, i) => i !== index));
  const updateModifier = (index: number, value: string) => {
    const newModifiers = [...modifiers];
    newModifiers[index] = value;
    setModifiers(newModifiers);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-white/80 dark:bg-black/90 backdrop-blur-3xl animate-fadeIn transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-xl glass-modal rounded-3xl border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-scaleIn">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-orange-500" />
            {item ? `Edit ${item.name}` : 'Add Menu Item'}
          </h2>
          <button 
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-1.5 rounded-xl hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="p-6 flex-1 overflow-y-auto space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Item Name
            </label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Crispy Calamari"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <textarea 
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of the item..."
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none cursor-pointer"
              >
                <option value="Appetizers" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Appetizers</option>
                <option value="Main Course" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Main Course</option>
                <option value="Drinks" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Drinks</option>
                <option value="Desserts" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Desserts</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Price
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-sm">Rs.</span>
                <input 
                  type="number"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="glass-input w-full pl-12 pr-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Image
            </label>
            <div className="relative">
              <ImageUploadZone currentImage={image} onImageChange={handleImageChange} />
              {uploading && (
                <div className="pointer-events-none absolute inset-0 rounded-2xl bg-white/90 p-6 dark:bg-gray-900/90">
                  <SkeletonStatus label="Uploading image">
                    <SkeletonBlock className="mx-auto h-40 w-full max-w-64" />
                  </SkeletonStatus>
                </div>
              )}
            </div>
            {uploadError && <p role="alert">{uploadError} Remove the selection or choose another image.</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Variants
              </label>
              <button 
                type="button"
                onClick={addVariant}
                className="flex items-center gap-1 text-sm text-orange-500 hover:text-orange-600 font-medium transition-colors"
              >
                <Plus size={16} /> Add Variant
              </button>
            </div>
            <div className="space-y-2">
              {variants.map((variant, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input 
                    type="text"
                    value={variant.name}
                    onChange={(e) => updateVariant(index, 'name', e.target.value)}
                    placeholder="Variant name (e.g. Regular)"
                    className="glass-input flex-1 px-3 py-2 rounded-xl text-sm text-gray-900 dark:text-white outline-none"
                  />
                  <div className="relative w-28">
                    <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs">Rs.</span>
                    <input 
                      type="number"
                      value={variant.price || ''}
                      onChange={(e) => updateVariant(index, 'price', parseFloat(e.target.value))}
                      placeholder="Price"
                      className="glass-input w-full pl-8 pr-2 py-2 rounded-xl text-sm text-gray-900 dark:text-white outline-none"
                    />
                  </div>
                  <button 
                    type="button"
                    onClick={() => removeVariant(index)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Modifiers
              </label>
              <button 
                type="button"
                onClick={addModifier}
                className="flex items-center gap-1 text-sm text-orange-500 hover:text-orange-600 font-medium transition-colors"
              >
                <Plus size={16} /> Add Modifier
              </button>
            </div>
            <div className="space-y-2">
              {modifiers.map((modifier, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <input 
                    type="text"
                    value={modifier}
                    onChange={(e) => updateModifier(index, e.target.value)}
                    placeholder="Modifier (e.g. Less Sugar)"
                    className="glass-input flex-1 px-3 py-2 rounded-xl text-sm text-gray-900 dark:text-white outline-none"
                  />
                  <button 
                    type="button"
                    onClick={() => removeModifier(index)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        {validationError && (
          <p role="alert" className="px-6 pb-2 text-sm text-red-600 dark:text-red-400">
            {validationError}
          </p>
        )}
        <div className="p-4 sm:p-6 border-t border-white/20 dark:border-white/10 flex gap-3 bg-white/30 dark:bg-white/5">
          <button 
            type="button"
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-white/20 dark:border-white/10 rounded-2xl text-gray-700 dark:text-gray-300 font-medium hover:bg-white/40 dark:hover:bg-white/10 transition-all duration-200"
          >
            Cancel
          </button>
          <button 
            type="button"
            onClick={() => void handleSave()}
            disabled={uploading || Boolean(uploadError) || saving}
            className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-[0.98] hover:scale-[1.02] text-white rounded-2xl font-medium shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all duration-200 disabled:opacity-60"
          >
            {saving ? 'Saving...' : item ? 'Save Changes' : 'Add Item'}
          </button>
        </div>
      </div>
    </div>
  );
}
