'use client';

import Modal from '../ui/Modal';
import { useState, useEffect } from 'react';
import { MinusCircle, PlusCircle } from 'lucide-react';

export default function PosScannerModal({
  isOpen,
  onClose,
  onScan
}: {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string, mode: 'add' | 'remove') => void;
}) {
  const [barcodeBuffer, setBarcodeBuffer] = useState('');
  const [scanMode, setScanMode] = useState<'add' | 'remove'>('add');
  const [lastScanned, setLastScanned] = useState<{barcode: string, mode: string} | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setBarcodeBuffer('');
      setLastScanned(null);
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;

      // Quick toggle shortcuts
      if (e.key === '+') {
        setScanMode('add');
        return;
      }
      if (e.key === '-') {
        setScanMode('remove');
        return;
      }

      if (e.key === 'Enter') {
        if (barcodeBuffer.length > 3) {
          e.preventDefault();
          onScan(barcodeBuffer, scanMode);
          setLastScanned({ barcode: barcodeBuffer, mode: scanMode });
          
          // Clear last scanned message after 2 seconds
          setTimeout(() => setLastScanned(null), 2000);
        }
        setBarcodeBuffer('');
      } else if (e.key.length === 1) { // Normal character
        setBarcodeBuffer(prev => prev + e.key);
      }
    };

    let timeout: NodeJS.Timeout;
    if (barcodeBuffer.length > 0) {
      timeout = setTimeout(() => {
        setBarcodeBuffer('');
      }, 100); // 100ms timeout for scanner
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeout);
    };
  }, [isOpen, barcodeBuffer, scanMode, onScan]);

  if (!isOpen) return null;

  const modes = [
    { mode: 'add' as const, label: 'Add ( + )', icon: PlusCircle, on: 'btn-primary' },
    { mode: 'remove' as const, label: 'Remove ( - )', icon: MinusCircle, on: 'btn-danger bg-danger-soft' },
  ];

  return (
    <Modal title="Scanner" description="Scan a product. Press + or - to switch mode." onClose={onClose}>
      <div className="grid grid-cols-2 gap-2">
        {modes.map(({ mode, label, icon: Icon, on }) => (
          <button key={mode} aria-pressed={scanMode === mode} onClick={() => setScanMode(mode)} className={`btn ${scanMode === mode ? on : ''}`}>
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      <p role="status" className="note mt-4 min-h-10 text-center">
        {lastScanned ? (lastScanned.mode === 'add' ? 'Sent to the order' : 'Removed from the order') : barcodeBuffer || 'Waiting for a scan…'}
      </p>
    </Modal>
  );
}
