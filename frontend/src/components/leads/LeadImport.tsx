/**
 * Lead Import Modal
 * Drag-and-drop Excel/CSV import with preview and results
 */

import { useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { X, Upload, FileSpreadsheet, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { leadsApi } from '../../services/api';

interface ImportResult {
  total: number;
  imported: number;
  duplicates: number;
  errors: Array<{ row: number; field: string; message: string }>;
}

interface LeadImportProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function LeadImport({ onClose, onSuccess }: LeadImportProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState('');

  const handleFileChange = (f: File) => {
    const ext = f.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext || '')) {
      setError('Please upload an Excel (.xlsx, .xls) or CSV file');
      return;
    }
    setFile(f);
    setError('');
    setResult(null);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFileChange(f);
  }, []);

  const handleImport = async () => {
    if (!file) return;
    setLoading(true);
    setError('');

    try {
      const res = await leadsApi.importFile(file);
      setResult(res.data.data);
      if (res.data.data.imported > 0) {
        setTimeout(onSuccess, 2000);
      }
    } catch (err: { response?: { data?: { message?: string } } } | unknown) {
      const axiosErr = err as { response?: { data?: { message?: string } } };
      setError(axiosErr.response?.data?.message || 'Import failed. Please check your file format.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 20 }}
        className="relative bg-white rounded-2xl shadow-modal w-full max-w-md"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Import Leads</h2>
            <p className="text-xs text-gray-400 mt-0.5">Upload Excel or CSV file</p>
          </div>
          <button onClick={onClose} className="btn-icon text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {!result ? (
            <>
              {/* Drop Zone */}
              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                className={`border-2 border-dashed rounded-xl p-8 text-center transition-all cursor-pointer
                            ${isDragging ? 'border-primary-400 bg-primary-50' : 'border-gray-200 hover:border-gray-300'}`}
                onClick={() => document.getElementById('file-input')?.click()}
              >
                <input
                  id="file-input"
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => e.target.files?.[0] && handleFileChange(e.target.files[0])}
                />
                {file ? (
                  <div className="flex flex-col items-center gap-2">
                    <FileSpreadsheet size={32} className="text-green-500" />
                    <p className="text-sm font-medium text-gray-800">{file.name}</p>
                    <p className="text-xs text-gray-400">{(file.size / 1024).toFixed(1)} KB</p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-2">
                    <Upload size={32} className="text-gray-300" />
                    <p className="text-sm font-medium text-gray-600">Drop your file here</p>
                    <p className="text-xs text-gray-400">or click to browse</p>
                    <p className="text-xs text-gray-300">Supports .xlsx, .xls, .csv</p>
                  </div>
                )}
              </div>

              {/* Expected Columns */}
              <div className="p-3 bg-gray-50 rounded-lg">
                <p className="text-xs font-medium text-gray-600 mb-2">Expected column headers:</p>
                <div className="flex flex-wrap gap-1">
                  {['Doctor Name', 'Clinic Name', 'Specialization', 'Email', 'Phone', 'City', 'State', 'Website', 'Google Rating', 'Reviews'].map((col) => (
                    <span key={col} className="px-2 py-0.5 bg-white border border-gray-200 rounded text-xs text-gray-500">
                      {col}
                    </span>
                  ))}
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-100 rounded-lg flex items-center gap-2 text-sm text-red-600">
                  <AlertCircle size={14} />
                  {error}
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={onClose} className="btn-outline flex-1">Cancel</button>
                <button
                  onClick={handleImport}
                  disabled={!file || loading}
                  className="btn-primary flex-1"
                >
                  {loading ? (
                    <><Loader2 size={14} className="animate-spin" /> Importing...</>
                  ) : (
                    <><Upload size={14} /> Import Leads</>
                  )}
                </button>
              </div>
            </>
          ) : (
            /* Results */
            <div className="space-y-4">
              <div className="flex items-center justify-center w-14 h-14 rounded-full bg-green-100 mx-auto">
                <CheckCircle size={28} className="text-green-500" />
              </div>
              <h3 className="text-center text-base font-semibold text-gray-900">Import Complete!</h3>

              <div className="grid grid-cols-3 gap-3">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                  <p className="text-xl font-bold text-gray-900">{result.total}</p>
                  <p className="text-xs text-gray-400">Total Rows</p>
                </div>
                <div className="text-center p-3 bg-green-50 rounded-lg">
                  <p className="text-xl font-bold text-green-600">{result.imported}</p>
                  <p className="text-xs text-green-500">Imported</p>
                </div>
                <div className="text-center p-3 bg-yellow-50 rounded-lg">
                  <p className="text-xl font-bold text-yellow-600">{result.duplicates}</p>
                  <p className="text-xs text-yellow-500">Duplicates</p>
                </div>
              </div>

              {result.errors.length > 0 && (
                <div className="max-h-40 overflow-y-auto space-y-1">
                  <p className="text-xs font-medium text-red-600">{result.errors.length} errors:</p>
                  {result.errors.map((e, i) => (
                    <p key={i} className="text-xs text-red-500">Row {e.row}: {e.message}</p>
                  ))}
                </div>
              )}

              <button onClick={onClose} className="btn-primary w-full">Done</button>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}
