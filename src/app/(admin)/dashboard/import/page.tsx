'use client';

import { useState } from 'react';
import Link from 'next/link';
import { parseMenuCsv } from '@/lib/menu-csv';
import { dbFields } from '@/lib/admin-data';
import { SkeletonBlock, SkeletonStatus } from '@/components/admin/AdminSkeleton';
import CsvUploadZone from '@/components/admin/CsvUploadZone';
import ColumnMapper from '@/components/admin/ColumnMapper';
import { FileSpreadsheet, CheckCircle2 } from 'lucide-react';

type ImportStep = 'upload' | 'mapping' | 'complete';

export default function ImportPage() {
  const [step, setStep] = useState<ImportStep>('upload');
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const mappingComplete = dbFields.every(f => !f.required || mapping[f.field.toLowerCase().replace(/\s+/g, '_')]);
  const [error, setError] = useState('');
  const [readingFile, setReadingFile] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState(0);

  const handleFileUpload = async (file: File) => {
    setError('');
    setReadingFile(true);
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error('Choose a CSV file.');
      const { headers, rows } = parseMenuCsv(await file.text());
      setCsvHeaders(headers);
      setCsvRows(rows);
      setUploadedFile(file);
      setStep('mapping');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the file.');
    } finally {
      setReadingFile(false);
    }
  };

  const handleImportSubmit = async () => {
    setError('');
    setImporting(true);
    try {
      const items = csvRows.map((row) => ({
        name: row[mapping['item_name']] || '',
        price: row[mapping['price']] || '',
        category: row[mapping['category']] || 'Main Course',
        description: row[mapping['description']] || '',
        soldOut: row[mapping['status']] || '',
        image: row[mapping['image_url']] || '',
      }));

      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items }),
      });

      const data = await res.json();
      if (!res.ok || data.importedCount !== items.length) {
        throw new Error(data.error || 'Could not confirm that the menu items were saved.');
      }
      setImportedCount(data.importedCount);
      setStep('complete');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not confirm the import.');
    } finally {
      setImporting(false);
    }
  };

  const resetImport = () => {
    setUploadedFile(null);
    setCsvHeaders([]);
    setCsvRows([]);
    setMapping({});
    setError('');
    setImportedCount(0);
    setStep('upload');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fadeIn">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Import Data</h1>
        <p className="text-gray-500 dark:text-gray-400 mt-1">
          Upload a CSV file to bulk import menu items.
        </p>
      </div>

      {error && <p role="alert" className="text-red-600">{error}</p>}
      {step === 'upload' && (
        <div className="mt-8 animate-slideUp">
          {readingFile ? (
            <SkeletonStatus label="Reading CSV file">
              <div className="glass-card flex min-h-80 flex-col items-center justify-center gap-4 rounded-3xl p-8 sm:min-h-[360px]">
                <SkeletonBlock className="size-16" />
                <SkeletonBlock className="h-6 w-52 max-w-full" />
                <SkeletonBlock className="h-4 w-40" />
                <SkeletonBlock className="h-11 w-36" />
              </div>
            </SkeletonStatus>
          ) : <CsvUploadZone onFileUpload={handleFileUpload} uploadedFile={uploadedFile} />}
        </div>
      )}

      {step === 'mapping' && uploadedFile && (
        <div className="mt-8 space-y-6 animate-slideUp">
          <div className="glass-card rounded-2xl border border-white/20 dark:border-white/10 p-4 flex items-center justify-between gap-4 transition-all duration-300 hover:scale-[1.02]">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-orange-50 dark:bg-orange-500/10 flex items-center justify-center">
                <FileSpreadsheet className="w-5 h-5 text-orange-500" />
              </div>
              <div>
                <p className="font-medium text-gray-900 dark:text-white">{uploadedFile.name}</p>
                <p className="text-sm text-gray-500 dark:text-gray-400">{csvRows.length} rows detected</p>
              </div>
            </div>
            <button
              onClick={resetImport}
              disabled={importing}
              className="text-sm font-medium text-red-500 hover:text-red-600 transition-colors"
            >
              Remove
            </button>
          </div>

          <ColumnMapper csvHeaders={csvHeaders} onMappingComplete={setMapping} />

          <div className="flex justify-end mt-6">
            <button
              disabled={!mappingComplete || importing}
              aria-busy={importing}
              onClick={handleImportSubmit}
              className={`px-8 py-3 rounded-2xl font-semibold transition-all duration-300 ${
                mappingComplete && !importing
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 text-white shadow-lg shadow-orange-500/25 hover:shadow-orange-500/40 hover:scale-[1.02] active:scale-[0.98]'
                  : 'bg-gray-200/50 dark:bg-gray-800/50 text-gray-400 cursor-not-allowed'
              }`}
            >
              {importing ? (
                <>
                  <span role="status" className="sr-only">Importing menu items</span>
                  <SkeletonBlock className="h-6 w-32" />
                </>
              ) : 'Review & Import'}
            </button>
          </div>
        </div>
      )}

      {step === 'complete' && (
        <div className="mt-8 glass-card rounded-2xl border border-white/20 dark:border-white/10 p-12 text-center shadow-xl animate-scaleIn">
          <div className="w-20 h-20 bg-green-500/10 dark:bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="w-10 h-10 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            {importedCount} items imported successfully!
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-8 max-w-md mx-auto">
            Your menu has been updated with the new items from {uploadedFile?.name}.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={resetImport}
              disabled={importing}
              className="px-6 py-2.5 rounded-2xl font-medium text-gray-700 dark:text-gray-200 border border-white/20 dark:border-white/10 hover:bg-white/40 dark:hover:bg-white/10 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] w-full sm:w-auto"
            >
              Import Another
            </button>
            <Link
              href="/dashboard/menu"
              className="px-6 py-2.5 rounded-2xl font-medium text-white bg-orange-500 hover:bg-orange-600 shadow-lg shadow-orange-500/25 hover:scale-[1.02] active:scale-[0.98] transition-all duration-300 w-full sm:w-auto"
            >
              View Menu
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
