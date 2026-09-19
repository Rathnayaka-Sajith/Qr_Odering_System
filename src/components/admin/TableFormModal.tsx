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
        className="absolute inset-0 bg-black/50 transition-opacity" 
        onClick={onClose}
      />
      <div className="relative w-full max-w-md bg-white dark:bg-gray-900 h-full shadow-2xl flex flex-col transform transition-transform duration-300 translate-x-0">
        <div className="p-6 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            {table ? `Edit ${table.name}` : 'Add New Table'}
          </h2>
          <button 
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
          >
            <X size={24} />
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
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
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
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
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
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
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
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
            >
              <option value="available">Available</option>
              <option value="occupied">Occupied</option>
              <option value="reserved">Reserved</option>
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
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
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
              className="w-full px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white focus:ring-2 focus:ring-orange-500 outline-none"
            />
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 dark:border-gray-800 flex gap-3">
          <button 
            onClick={onClose}
            className="flex-1 px-4 py-2 border border-gray-300 dark:border-gray-700 rounded-xl text-gray-700 dark:text-gray-300 font-medium hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex-1 px-4 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl font-medium transition-colors"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
