'use client';

import { useState } from 'react';
import Link from 'next/link';
import { mockCsvHeaders } from '@/lib/admin-mock-data';
import CsvUploadZone from '@/components/admin/CsvUploadZone';
import ColumnMapper from '@/components/admin/ColumnMapper';
import { FileSpreadsheet, CheckCircle2 } from 'lucide-react';

type ImportStep = 'upload' | 'mapping' | 'complete';

export default function ImportPage() {
  const [step, setStep] = useState<ImportStep>('upload');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [mappingComplete, setMappingComplete] = useState(false);

  const handleFileUpload = (file: File) => {
    setUploadedFile(file);
    setStep('mapping');
  };

  const resetImport = () => {
    setUploadedFile(null);
    setMappingComplete(false);
    setStep('upload');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import Data</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Upload a CSV file to bulk import menu items.
        </p>
      </div>

      {step === 'upload' && (
        <div className="mt-8">
          <CsvUploadZone onFileUpload={handleFileUpload} uploadedFile={uploadedFile} />
        </div>
      )}

      {step === 'mapping' && uploadedFile && (
        <div className="mt-8 space-y-6">
          <div className="bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-800 p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-lg bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{uploadedFile.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">14 rows detected</p>
              </div>
            </div>
            <button
              onClick={resetImport}
              className="text-sm font-medium text-red-500 hover:text-red-600 transition-colors"
            >
              Remove
            </button>
          </div>

          <ColumnMapper 
            csvHeaders={mockCsvHeaders} 
            onMappingComplete={() => setMappingComplete(true)} 
          />

          <div className="flex justify-end mt-6">
            <button
              disabled={!mappingComplete}
              onClick={() => setStep('complete')}
              className={`px-8 py-3 rounded-xl font-semibold transition-all ${
                mappingComplete
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40'
                  : 'bg-gray-200 dark:bg-gray-800 text-gray-400 cursor-not-allowed'
              }`}
            >
              Review & Import
            </button>
          </div>
        </div>
      )}

      {step === 'complete' && (
        <div className="mt-8 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-12 text-center shadow-sm">
          <div className="w-20 h-20 bg-green-50 dark:bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            14 items imported successfully!
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
            Your menu has been updated with the new items from {uploadedFile?.name}.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={resetImport}
              className="px-6 py-2.5 rounded-xl font-medium text-gray-700 dark:text-gray-200 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors w-full sm:w-auto"
            >
              Import Another
            </button>
            <Link
              href="/dashboard/menu"
              className="px-6 py-2.5 rounded-xl font-medium text-white bg-orange-500 hover:bg-orange-600 transition-colors w-full sm:w-auto"
            >
              View Menu
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
