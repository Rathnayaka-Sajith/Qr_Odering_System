'use client';

import { useState, useEffect } from 'react';
import { RestaurantTable, TableStatus } from '@/lib/admin-data';
import { X, Grid3X3 } from 'lucide-react';

interface TableFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  table?: RestaurantTable | null;
  onSave: (table: Partial<RestaurantTable>) => Promise<boolean> | void;
}

export default function TableFormModal({ isOpen, onClose, table, onSave }: TableFormModalProps) {
  const [name, setName] = useState('');
  const [typeIcon, setTypeIcon] = useState<'umbrella' | 'utensils' | 'sofa' | 'glass' | 'door'>('utensils');
  const [seats, setSeats] = useState('');
  const [shape, setShape] = useState('Rectangle');
  const [status, setStatus] = useState<TableStatus>('available');
  const [location, setLocation] = useState('');
  const [validationError, setValidationError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setValidationError('');
    setSaving(false);
    if (table) {
      setName(table.name);
      setTypeIcon(table.typeIcon);
      setSeats(table.seats.toString());

      const s = (table.shape || '').toUpperCase();
      if (s.includes('RECT')) {
        setShape('Rectangle');
      } else if (s.includes('ROUND') || s.includes('CIRCLE')) {
        setShape('Round');
      } else if (s.includes('SQUARE')) {
        setShape('Square');
      } else {
        setShape(table.shape || 'Rectangle');
      }

      setStatus(table.status);
      setLocation(table.location);
    } else {
      setName('');
      setTypeIcon('utensils');
      setSeats('');
      setShape('Rectangle');
      setStatus('available');
      setLocation('');
    }
  }, [table, isOpen]);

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
    if (saving) return;
    const parsedSeats = seats.trim() === '' ? 4 : Number(seats);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setValidationError('Seats must be a whole number of at least 1.');
      return;
    }
    setValidationError('');
    setSaving(true);
    try {
      const result = await onSave({
        id: table?.id,
        name: name.trim(),
        typeIcon,
        seats: parsedSeats,
        shape,
        status,
        location: location.trim(),
        subLocation: table?.subLocation || '',
        qrCodeUrl: table?.qrCodeUrl || '',
        qrCodeLabel: table?.qrCodeLabel || 'ORDER & PAY',
        paymentStatus: table?.paymentStatus || 'Pay-At-Table: Enabled',
      });
      if (result !== false) {
        onClose();
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-white/80 dark:bg-black/90 backdrop-blur-3xl animate-fadeIn transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-lg glass-modal rounded-3xl border border-white/20 dark:border-white/10 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col animate-scaleIn">
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/20 dark:border-white/10 flex justify-between items-center bg-white/30 dark:bg-white/5">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Grid3X3 className="w-5 h-5 text-orange-500" />
            {table ? `Edit ${table.name}` : 'Add New Table'}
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
        <div className="p-6 flex-1 overflow-y-auto space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Table Name
            </label>
            <input 
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Table P-04"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Seats
              </label>
              <input 
                type="number"
                value={seats}
                onChange={(e) => setSeats(e.target.value)}
                placeholder="4"
                className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Shape
              </label>
              <select
                value={shape}
                onChange={(e) => setShape(e.target.value)}
                className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none cursor-pointer"
              >
                <option value="Rectangle" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Rectangle</option>
                <option value="Square" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Square</option>
                <option value="Round" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Round</option>
                {shape && !['Rectangle', 'Square', 'Round'].includes(shape) && (
                  <option value={shape} className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">{shape}</option>
                )}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TableStatus)}
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none cursor-pointer"
            >
              <option value="available" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Available</option>
              <option value="occupied" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Occupied</option>
              <option value="reserved" className="bg-white dark:bg-gray-800 text-gray-900 dark:text-white">Reserved</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Location
            </label>
            <input 
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Dining Area"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
            />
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
            disabled={saving}
            className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-[0.98] hover:scale-[1.02] text-white rounded-2xl font-medium shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all duration-200 disabled:opacity-60"
          >
            {saving ? 'Saving...' : table ? 'Save Changes' : 'Add Table'}
          </button>
        </div>
      </div>
    </div>
  );
}
