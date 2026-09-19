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
      <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 overflow-hidden">
        <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 dark:bg-gray-800/50 font-medium text-sm text-gray-700 dark:text-gray-300 border-b border-gray-200 dark:border-gray-800">
          <div>Database Field</div>
          <div className="text-center">Status</div>
          <div>CSV Column</div>
        </div>
        
        <div className="divide-y divide-gray-200 dark:divide-gray-800">
          {fields.map(field => {
            const isMapped = !!mapping[field.id];
            
            return (
              <div key={field.id} className="grid grid-cols-3 gap-4 p-4 items-center">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900 dark:text-gray-100">{field.label}</span>
                  {field.required ? (
                    <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded">Required</span>
                  ) : (
                    <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded">Optional</span>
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
                    className="w-full bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500"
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
      
      <div className="mt-3 text-sm text-gray-500">
        {mappedCount} of {totalFields} fields mapped
      </div>
    </div>
  );
}
