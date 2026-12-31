'use client';

import Modal from '../ui/Modal';
import { useState } from 'react';
import { addBatch } from '@/app/actions';
import { useRouter } from 'next/navigation';

export default function AddBatchModal({
  isOpen,
  onClose,
  medicineId,
  medicineName,
  stripsPerBox = 1
}: {
  isOpen: boolean;
  onClose: () => void;
  medicineId: string;
  medicineName: string;
  stripsPerBox?: number;
}) {
  const stripsPerBoxProp = stripsPerBox || 1;
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    
    const formData = new FormData(e.currentTarget);
    
    try {
      const unit = ((formData.get('unit') as string) || 'BOX') as 'BOX' | 'STRIP';
      const rawQuantity = Number(formData.get('quantity'));
      const rawPurchase = Number(formData.get('purchasePrice'));
      const rawRetail = Number(formData.get('retailPrice'));

      await addBatch({
        medicineId,
        batchNumber: formData.get('batchNumber') as string,
        expiryDate: formData.get('expiryDate') as string,
        purchasePrice: rawPurchase,
        retailPrice: rawRetail,
        quantity: rawQuantity,
        unit,
      });
      router.refresh();
      onClose();
    } catch (error) {
      console.error(error);
      alert('Failed to add batch.');
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const fields = [
    { name: 'batchNumber', label: 'Batch number', type: 'text' },
    { name: 'expiryDate', label: 'Expiry date', type: 'date' },
    { name: 'purchasePrice', label: 'Buy price per box (Rs.)', type: 'number', step: '0.01', min: '0' },
    { name: 'retailPrice', label: 'Sell price per box (Rs.)', type: 'number', step: '0.01', min: '0' },
    { name: 'quantity', label: 'Quantity', type: 'number', step: '1', min: '1' },
  ];

  return (
    <Modal title="Add stock" description={`${medicineName} (${stripsPerBoxProp} strips per box)`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-3">
        {fields.map(({ label, ...input }, i) => (
          <label key={input.name} className="block">
            <span className="label">{label}</span>
            <input required className="field" {...input} data-autofocus={i === 0 || undefined} />
          </label>
        ))}
        <label className="block">
          <span className="label">Unit</span>
          <select name="unit" className="field">
            <option value="BOX">Box</option>
            <option value="STRIP">Strip</option>
          </select>
        </label>
        <div className="col-span-2 flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button type="submit" disabled={loading} className="btn btn-primary">{loading ? 'Adding…' : 'Add stock'}</button>
        </div>
      </form>
    </Modal>
  );
}
