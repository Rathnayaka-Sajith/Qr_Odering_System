'use client';

import { useState, useEffect } from 'react';
import { RestaurantTable, TableStatus } from '@/lib/admin-mock-data';
import { X } from 'lucide-react';

interface TableFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  table?: RestaurantTable | null;
  onSave: (table: Partial<RestaurantTable>) => void;
}

export default function TableFormModal({ isOpen, onClose, table, onSave }: TableFormModalProps) {
  const [name, setName] = useState('');
  const [typeIcon, setTypeIcon] = useState<'umbrella' | 'utensils' | 'sofa' | 'glass' | 'door'>('utensils');
  const [seats, setSeats] = useState('');
  const [shape, setShape] = useState('');
  const [status, setStatus] = useState<TableStatus>('available');
  const [location, setLocation] = useState('');
  const [subLocation, setSubLocation] = useState('');

  useEffect(() => {
    if (table) {
      setName(table.name);
      setTypeIcon(table.typeIcon);
      setSeats(table.seats.toString());
      setShape(table.shape);
      setStatus(table.status);
      setLocation(table.location);
      setSubLocation(table.subLocation);
    } else {
      setName('');
      setTypeIcon('utensils');
      setSeats('');
      setShape('');
      setStatus('available');
      setLocation('');
      setSubLocation('');
    }
  }, [table, isOpen]);

  if (!isOpen) return null;

  const handleSave = () => {
    onSave({
      id: table?.id,
      name,
      typeIcon,
      seats: parseInt(seats) || 0,
      shape,
      status,
      location,
      subLocation,
      qrCodeUrl: table?.qrCodeUrl || '/qr/placeholder.png',
      qrCodeLabel: table?.qrCodeLabel || 'ORDER & PAY',
      paymentStatus: table?.paymentStatus || 'Pay-At-Table: Enabled'
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div 
        className="absolute inset-0 bg-white/80 dark:bg-black/90 backdrop-blur-3xl transition-opacity animate-fadeIn" 
        onClick={onClose}
      />
      <div className="relative w-full max-w-md glass-modal h-full flex flex-col transform transition-transform duration-300 translate-x-0 shadow-2xl">
        <div className="p-6 border-b border-white/20 dark:border-white/10 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {table ? `Edit ${table.name}` : 'Add New Table'}
          </h2>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-xl text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 hover:bg-white/20 dark:hover:bg-white/10 transition-colors"
          >
            <X size={22} />
          </button>
        </div>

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
                className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Shape
              </label>
              <input 
                type="text"
                value={shape}
                onChange={(e) => setShape(e.target.value)}
                placeholder="e.g. SQUARE"
                className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
              />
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
              placeholder="e.g. Outdoor Patio"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Sub Location
            </label>
            <input 
              type="text"
              value={subLocation}
              onChange={(e) => setSubLocation(e.target.value)}
              placeholder="e.g. Pergola West"
              className="glass-input w-full px-4 py-2.5 rounded-xl text-gray-900 dark:text-white outline-none"
            />
          </div>
        </div>

        <div className="p-6 border-t border-white/20 dark:border-white/10 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-2.5 border border-white/20 dark:border-white/10 rounded-xl text-gray-700 dark:text-gray-300 font-medium hover:bg-white/40 dark:hover:bg-white/5 transition-all"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex-1 px-4 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl font-medium shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 transition-all"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
