'use client';

import Modal from '../ui/Modal';
import { useState, useEffect } from 'react';
import { ScanBarcode } from 'lucide-react';

export default function ScanModeModal({
  isOpen,
  onClose,
  onScan
}: {
  isOpen: boolean;
  onClose: () => void;
  onScan: (barcode: string) => void;
}) {
  const [barcodeBuffer, setBarcodeBuffer] = useState('');

  useEffect(() => {
    if (!isOpen) {
      setBarcodeBuffer('');
      return;
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore input if user is typing in a text field (unlikely in this modal, but safe)
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) {
        return;
      }

      if (e.key === 'Enter') {
        if (barcodeBuffer.length > 3) {
          e.preventDefault();
          onScan(barcodeBuffer);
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
  }, [isOpen, barcodeBuffer, onScan]);

  if (!isOpen) return null;

  return (
    <Modal title="Scan to add" onClose={onClose}>
      <div className="py-4 text-center">
        <ScanBarcode className="mx-auto h-14 w-14 text-brand" />
        <p className="mt-3">Scan a product. A known barcode opens Add stock, a new one opens Add medicine.</p>
        <p role="status" className="hint mt-2 min-h-5">{barcodeBuffer}</p>
      </div>
    </Modal>
  );
}
