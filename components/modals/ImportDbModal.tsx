'use client';

import Modal from '../ui/Modal';
import { useState } from 'react';
import { Download } from 'lucide-react';
import { importPakistaniMedicines, importCustomMedicines } from '@/app/actions';
import { useRouter } from 'next/navigation';

export default function ImportDbModal({
  isOpen,
  onClose
}: {
  isOpen: boolean;
  onClose: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'default' | 'custom'>('default');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [parsedCount, setParsedCount] = useState<number | null>(null);
  const [pendingData, setPendingData] = useState<any[] | null>(null);
  const [fileName, setFileName] = useState<string>('');
  const router = useRouter();

  if (!isOpen) return null;

  const handleImportDefaults = async () => {
    if (!confirm('This DELETES all current medicines, stock, sales and categories, then loads the default catalog. Continue?')) return;
    setLoading(true);
    setError(null);
    setSuccess(null);
    try {
      await importPakistaniMedicines();
      router.refresh();
      setSuccess('Default Pakistani catalog imported successfully! All base medicines and standard initial batches have been loaded.');
      setTimeout(() => {
        onClose();
        setSuccess(null);
      }, 3000);
    } catch (err: any) {
      setError('Import failed. Unlock Admin Control first, then try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setError(null);
    setSuccess(null);
    setParsedCount(null);
    setPendingData(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        let data: any[] = [];

        if (file.name.endsWith('.json')) {
          data = JSON.parse(text);
          if (!Array.isArray(data)) {
            throw new Error('JSON file must contain an array of medicine objects.');
          }
        } else if (file.name.endsWith('.csv')) {
          data = parseCSV(text);
        } else {
          throw new Error('Unsupported file format. Please upload a .csv or .json file.');
        }

        if (data.length === 0) {
          throw new Error('The uploaded file contains no data.');
        }

        // Validate basic structure of the first item
        const first = data[0];
        if (!first.name || !first.genericFormula || !first.categoryName) {
          throw new Error('Invalid file structure. Make sure each record has "name", "genericFormula", and "categoryName" columns.');
        }

        setPendingData(data);
        setParsedCount(data.length);
      } catch (err: any) {
        setError(err.message || 'Failed to parse the uploaded file. Check formatting.');
        setFileName('');
      }
    };
    reader.readAsText(file);
  };

  const parseCSV = (text: string): any[] => {
    const lines = text.split(/\r?\n/);
    if (lines.length < 2) return [];

    // Clean headers
    const headers = lines[0].split(',').map(h => h.trim().replace(/^["']|["']$/g, ''));
    const results: any[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      // Handle simple CSV cell splits while respecting quotes containing commas
      const values: string[] = [];
      let insideQuote = false;
      let currentVal = '';

      for (let charIndex = 0; charIndex < line.length; charIndex++) {
        const char = line[charIndex];
        if (char === '"' || char === "'") {
          insideQuote = !insideQuote;
        } else if (char === ',' && !insideQuote) {
          values.push(currentVal.trim().replace(/^["']|["']$/g, ''));
          currentVal = '';
        } else {
          currentVal += char;
        }
      }
      values.push(currentVal.trim().replace(/^["']|["']$/g, ''));

      const row: Record<string, any> = {};
      headers.forEach((header, index) => {
        let val: any = values[index] !== undefined ? values[index] : '';

        // Numeric fields conversion
        if (['minStockLevel', 'stripsPerBox', 'purchasePrice', 'retailPrice', 'quantity'].includes(header)) {
          val = val !== '' ? Number(val) : undefined;
        }
        // Force uppercase for Units
        if (header === 'defaultSellingUnit' || header === 'unit') {
          val = val.toUpperCase();
        }
        row[header] = val;
      });

      results.push(row);
    }
    return results;
  };

  const handleImportCustom = async () => {
    if (!pendingData) return;
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      await importCustomMedicines(pendingData);
      router.refresh();
      setSuccess(`Success! Successfully imported ${pendingData.length} medicine records and stock into the database.`);
      setPendingData(null);
      setFileName('');
      setParsedCount(null);
      setTimeout(() => {
        onClose();
        setSuccess(null);
      }, 3000);
    } catch {
      setError('Import failed. Use up to 5000 records, check the file and your connection, then try again.');
    } finally {
      setLoading(false);
    }
  };

  // Inline generator for download templates
  const downloadTemplate = (format: 'csv' | 'json') => {
    let content = '';
    let mimeType = '';
    let filename = '';

    if (format === 'csv') {
      content = 'name,genericFormula,categoryName,minStockLevel,rackLocation,stripsPerBox,defaultSellingUnit,barcode,batchNumber,expiryDate,purchasePrice,retailPrice,quantity,unit\n' +
                'Panadol 500mg,Paracetamol,Painkillers,10,Rack A-1,10,STRIP,8961122000001,B-9981,2027-12-31,180,220,50,BOX\n' +
                'Voltral 50mg,Diclofenac Sodium,Painkillers,15,Rack A-2,20,STRIP,8961122000002,B-9982,2027-10-15,300,380,20,BOX';
      mimeType = 'text/csv;charset=utf-8;';
      filename = 'medicine_import_template.csv';
    } else {
      const template = [
        {
          name: "Panadol 500mg",
          genericFormula: "Paracetamol",
          categoryName: "Painkillers",
          minStockLevel: 10,
          rackLocation: "Rack A-1",
          stripsPerBox: 10,
          defaultSellingUnit: "STRIP",
          barcode: "8961122000001",
          batchNumber: "B-9981",
          expiryDate: "2027-12-31",
          purchasePrice: 180,
          retailPrice: 220,
          quantity: 50,
          unit: "BOX"
        }
      ];
      content = JSON.stringify(template, null, 2);
      mimeType = 'application/json;charset=utf-8;';
      filename = 'medicine_import_template.json';
    }

    const blob = new Blob([content], { type: mimeType });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Modal title="Import medicines" onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        {(['default', 'custom'] as const).map(tab => (
          <button key={tab} aria-pressed={activeTab === tab} onClick={() => { setActiveTab(tab); setError(null); setSuccess(null); }} className={`btn ${activeTab === tab ? 'btn-primary' : ''}`}>
            {tab === 'default' ? 'Default catalog' : 'Your file'}
          </button>
        ))}
      </div>

      {error && <p role="alert" className="note tag-danger mt-3">{error}</p>}
      {success && <p role="status" className="note tag-ok mt-3">{success}</p>}

      {activeTab === 'default' ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm">Loads a catalog of common Pakistani brands with categories and sample batches.</p>
          <p className="note tag-danger">This replaces everything: medicines, stock and sales history are deleted first. Unlock Admin before using it.</p>
          <button onClick={handleImportDefaults} disabled={loading} className="btn btn-danger w-full">
            {loading ? 'Loading catalog…' : 'Delete all and load catalog'}
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <label className="block">
            <span className="label">CSV or JSON file</span>
            <input type="file" accept=".csv,.json" onChange={handleFileChange} className="field py-2" />
          </label>
          {fileName && parsedCount !== null && <p className="hint">{fileName}: {parsedCount} records ready.</p>}
          <div className="flex flex-wrap items-center gap-2">
            <span className="hint">Templates:</span>
            {(['csv', 'json'] as const).map(type => (
              <button key={type} onClick={() => downloadTemplate(type)} className="btn">
                <Download className="h-4 w-4" /> {type.toUpperCase()}
              </button>
            ))}
          </div>
          <button onClick={handleImportCustom} disabled={loading || !pendingData} className="btn btn-primary w-full">
            {loading ? 'Importing…' : pendingData ? `Import ${parsedCount} records` : 'Choose a file first'}
          </button>
        </div>
      )}
    </Modal>
  );
}
