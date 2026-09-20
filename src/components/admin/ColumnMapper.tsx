'use client';

import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';
// Assuming dbFields exists in this location based on requirements
import { dbFields } from '@/lib/admin-mock-data';

const fields = dbFields.map((f: any) => ({
  id: f.field.toLowerCase().replace(/\s+/g, '_'),
  label: f.field,
  required: f.required
}));

interface ColumnMapperProps {
  csvHeaders: string[];
  onMappingComplete: (mapping: Record<string, string>) => void;
}

export default function ColumnMapper({ csvHeaders, onMappingComplete }: ColumnMapperProps) {
  const [mapping, setMapping] = useState<Record<string, string>>({});

  // Auto-match on mount and when headers change
  useEffect(() => {
    const initialMapping: Record<string, string> = {};
    
    fields.forEach(field => {
      // Find a matching header (case insensitive, partial match)
      const match = csvHeaders.find(h => h.toLowerCase().includes(field.id.toLowerCase()));
      if (match) {
        initialMapping[field.id] = match;
      }
    });
    
    setMapping(initialMapping);
  }, [csvHeaders]);

  // Check if mapping is complete (all required fields are mapped)
  useEffect(() => {
    const isComplete = fields
      .filter(f => f.required)
      .every(f => mapping[f.id]);
      
    if (isComplete) {
      onMappingComplete(mapping);
    }
  }, [mapping, onMappingComplete]);

  const handleSelect = (fieldId: string, headerName: string) => {
    setMapping(prev => {
      const newMapping = { ...prev };
      if (headerName) {
        newMapping[fieldId] = headerName;
      } else {
        delete newMapping[fieldId];
      }
      return newMapping;
    });
  };

  const mappedCount = Object.keys(mapping).length;
  const totalFields = fields.length;

  return (
    <div className="w-full">
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="grid grid-cols-3 gap-4 p-4 bg-white/30 dark:bg-white/5 font-medium text-sm text-gray-700 dark:text-gray-300 border-b border-white/20 dark:border-white/10">
          <div>Database Field</div>
          <div className="text-center">Status</div>
          <div>CSV Column</div>
        </div>
        
        <div className="divide-y divide-white/15 dark:divide-white/10">
          {fields.map(field => {
            const isMapped = !!mapping[field.id];
            
            return (
              <div key={field.id} className="grid grid-cols-3 gap-4 p-4 items-center hover:bg-white/20 dark:hover:bg-white/5 transition-colors duration-200">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{field.label}</span>
                  {field.required ? (
                    <span className="text-xs bg-red-500/15 text-red-600 dark:text-red-400 px-1.5 py-0.5 rounded-md backdrop-blur-sm">Required</span>
                  ) : (
                    <span className="text-xs bg-white/40 dark:bg-white/10 text-gray-500 dark:text-gray-400 px-1.5 py-0.5 rounded-md backdrop-blur-sm">Optional</span>
                  )}
                </div>
                
                <div className="flex justify-center">
                  {isMapped ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-amber-500" />
                  )}
                </div>
                
                <div>
                  <select
                    value={mapping[field.id] || ''}
                    onChange={(e) => handleSelect(field.id, e.target.value)}
                    className="w-full glass-input rounded-xl px-3 py-2 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500"
                  >
                    <option value="">-- Select Column --</option>
                    {csvHeaders.map(header => (
                      <option key={header} value={header}>{header}</option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </div>
      </div>
      
      <div className="mt-3 text-sm text-gray-500 dark:text-gray-400">
        {mappedCount} of {totalFields} fields mapped
      </div>
    </div>
  );
}
