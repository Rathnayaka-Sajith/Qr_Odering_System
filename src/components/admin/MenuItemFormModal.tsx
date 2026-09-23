'use client';

import { useState, useEffect } from 'react';
import { AdminMenuItem } from '@/lib/admin-mock-data';
import { X, Plus } from 'lucide-react';
import ImageUploadZone from './ImageUploadZone';

interface MenuItemFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  item?: AdminMenuItem | null;
  onSave: (item: Partial<AdminMenuItem>) => void;
}

export default function MenuItemFormModal({ isOpen, onClose, item, onSave }: MenuItemFormModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Appetizers');
  const [price, setPrice] = useState('');
  const [image, setImage] = useState<string | undefined>();
  const [variants, setVariants] = useState<{ name: string; price: number }[]>([]);
  const [modifiers, setModifiers] = useState<string[]>([]);

  useEffect(() => {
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

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({
      id: item?.id,
      name,
      description,
      category,
      price: parseFloat(price) || 0,
      image,
      variants,
      modifiers,
    });
    onClose();
  };

  const handleImageChange = (file: File | null) => {
    if (file) {
      setImage(URL.createObjectURL(file));
    } else {
      setImage(undefined);
    }
  };

  const addVariant = () => setVariants([...variants, { name: '', price: 0 }]);
  const removeVariant = (index: number) => setVariants(variants.filter((_, i) => i !== index));
  const updateVariant = (index: number, field: 'name' | 'price', value: string | number) => {
    const newVariants = [...variants];
    newVariants[index] = { ...newVariants[index], [field]: value } as any;
    setVariants(newVariants);
  };

  const addModifier = () => setModifiers([...modifiers, '']);
  const removeModifier = (index: number) => setModifiers(modifiers.filter((_, i) => i !== index));
  const updateModifier = (index: number, value: string) => {
    const newModifiers = [...modifiers];
    newModifiers[index] = value;
    setModifiers(newModifiers);
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div 
        className="absolute inset-0 bg-white/80 dark:bg-black/90 backdrop-blur-3xl transition-opacity animate-fadeIn" 
        onClick={onClose}
      />
      <div className="relative w-full max-w-md glass-modal h-full shadow-2xl flex flex-col transform transition-transform duration-300 translate-x-0">
        <div className="p-6 border-b border-white/20 dark:border-white/10 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {item ? `Edit ${item.name}` : 'Add Menu Item'}
          </h2>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 flex-1 overflow-y-auto space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Item Name
            </label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="glass-input w-full px-4 py-3 rounded-xl text-gray-900 dark:text-white outline-none"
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
              className="glass-input w-full px-4 py-3 rounded-xl text-gray-900 dark:text-white outline-none resize-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="glass-input w-full px-4 py-3 rounded-xl text-gray-900 dark:text-white outline-none cursor-pointer"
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
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">Rs.</span>
              <input 
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="glass-input w-full pl-12 pr-4 py-3 rounded-xl text-gray-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Image
            </label>
            <ImageUploadZone currentImage={image} onImageChange={handleImageChange} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                Variants
              </label>
              <button 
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
                    placeholder="Variant name"
                    className="glass-input flex-1 px-3 py-2 rounded-xl text-sm text-gray-900 dark:text-white outline-none"
                  />
                  <input 
                    type="number"
                    value={variant.price || ''}
                    onChange={(e) => updateVariant(index, 'price', parseFloat(e.target.value))}
                    placeholder="Price"
                    className="glass-input w-24 px-3 py-2 rounded-xl text-sm text-gray-900 dark:text-white outline-none"
                  />
                  <button 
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

        <div className="p-6 border-t border-white/20 dark:border-white/10 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-3 border border-white/20 dark:border-white/10 rounded-xl text-gray-700 dark:text-gray-300 font-medium hover:bg-white/40 dark:hover:bg-white/5 transition-all"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex-1 px-4 py-3 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl font-medium shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
