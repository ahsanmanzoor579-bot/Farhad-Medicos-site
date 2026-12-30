'use client';

import Modal from '../ui/Modal';
import { useState, useEffect } from 'react';
import { addMedicineAndCategory } from '@/app/actions';

const standardTemplates = [
  { name: 'Ponstan 250mg', genericFormula: 'Mefenamic Acid', categoryName: 'Painkillers', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Voltral 50mg', genericFormula: 'Diclofenac Sodium', categoryName: 'Painkillers', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Caflam 50mg', genericFormula: 'Diclofenac Potassium', categoryName: 'Painkillers', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Panadol Advance 500mg', genericFormula: 'Paracetamol', categoryName: 'Painkillers', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Augmentin 625mg', genericFormula: 'Amoxicillin + Clavulanate', categoryName: 'Antibiotics', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Cravit 500mg', genericFormula: 'Levofloxacin', categoryName: 'Antibiotics', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Flagyl 400mg', genericFormula: 'Metronidazole', categoryName: 'Gastrointestinal', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Risek 20mg', genericFormula: 'Omeprazole', categoryName: 'Gastrointestinal', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Nexum 40mg', genericFormula: 'Esomeprazole', categoryName: 'Gastrointestinal', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Arinac Forte', genericFormula: 'Ibuprofen + Pseudoephedrine', categoryName: 'Allergy', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Rigix 10mg', genericFormula: 'Cetirizine', categoryName: 'Allergy', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Surbex Z', genericFormula: 'Multivitamin', categoryName: 'Vitamins', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Glucophage 500mg', genericFormula: 'Metformin HCl', categoryName: 'Diabetes', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Concor 5mg', genericFormula: 'Bisoprolol Fumarate', categoryName: 'Cardiology', stripsPerBox: 10, defaultSellingUnit: 'STRIP' },
  { name: 'Loprin 75mg', genericFormula: 'Aspirin', categoryName: 'Cardiology', stripsPerBox: 10, defaultSellingUnit: 'STRIP' }
];

export default function AddMedicineModal({
  isOpen,
  onClose,
  existingCategories,
  initialBarcode,
  existingMedicines = [],
  onSelectExistingMedicine
}: {
  isOpen: boolean;
  onClose: () => void;
  existingCategories: { id: string; name: string }[];
  initialBarcode?: string;
  existingMedicines?: any[];
  onSelectExistingMedicine?: (medId: string) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Controlled fields state for auto-fill and duplication detection
  const [medicineName, setMedicineName] = useState('');
  const [genericFormula, setGenericFormula] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');
  const [minStockLevel, setMinStockLevel] = useState('10');
  const [rackLocation, setRackLocation] = useState('');
  const [stripsPerBox, setStripsPerBox] = useState('10');
  const [defaultSellingUnit, setDefaultSellingUnit] = useState('BOX');
  const [barcode, setBarcode] = useState('');

  // Reset states or prefill barcode
  useEffect(() => {
    if (isOpen) {
      setMedicineName('');
      setGenericFormula('');
      setSelectedCategory('');
      setNewCategoryName('');
      setMinStockLevel('10');
      setRackLocation('');
      setStripsPerBox('10');
      setDefaultSellingUnit('BOX');
      setBarcode(initialBarcode || '');
      setSearchQuery('');
    }
  }, [isOpen, initialBarcode]);

  // Duplicate Check
  const matchedExisting = existingMedicines.find(m => 
    m.name.toLowerCase().trim() === medicineName.toLowerCase().trim() ||
    (barcode && m.barcode === barcode)
  );

  // Search Results filtering (inventory + standard templates)
  const filteredTemplates = searchQuery.trim() === '' ? [] : standardTemplates.filter(t =>
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    t.genericFormula.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredExisting = searchQuery.trim() === '' ? [] : existingMedicines.filter(m =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    m.genericFormula.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleApplyTemplate = (template: typeof standardTemplates[0]) => {
    setMedicineName(template.name);
    setGenericFormula(template.genericFormula);
    
    // Find category ID matching name or create new category
    const cat = existingCategories.find(c => c.name.toLowerCase() === template.categoryName.toLowerCase());
    if (cat) {
      setSelectedCategory(cat.id);
      setNewCategoryName('');
    } else {
      setSelectedCategory('');
      setNewCategoryName(template.categoryName);
    }

    setStripsPerBox(String(template.stripsPerBox));
    setDefaultSellingUnit(template.defaultSellingUnit);
    setSearchQuery('');
  };

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    
    const finalCategoryName = newCategoryName || existingCategories.find(c => c.id === selectedCategory)?.name || 'General';

    // Client-side validation for stripsPerBox: required, positive integer
    const stripsNum = Number(stripsPerBox.trim());
    if (!Number.isFinite(stripsNum) || !Number.isInteger(stripsNum) || stripsNum < 1) {
      alert('Please enter a valid whole number (>= 1) for "Strips Per Box".');
      return;
    }

    // Optional Initial Batch Stock In fields validation
    const formData = new FormData(e.currentTarget);
    const batchNumber = formData.get('batchNumber') as string;
    const expiryDate = formData.get('expiryDate') as string;
    const purchasePriceRaw = formData.get('purchasePrice');
    const retailPriceRaw = formData.get('retailPrice');
    const quantityRaw = formData.get('quantity');
    const unit = (formData.get('unit') as string) || 'BOX';

    const hasBatchInfo = batchNumber || expiryDate || purchasePriceRaw || retailPriceRaw || quantityRaw;

    let initialBatch = undefined;
    if (hasBatchInfo) {
      if (!batchNumber || !expiryDate || !purchasePriceRaw || !retailPriceRaw || !quantityRaw) {
        alert('Please fill out all batch fields (Batch Number, Expiry Date, Purchase Price, Retail Price, and Quantity) if you want to add stock!');
        return;
      }
      initialBatch = {
        batchNumber,
        expiryDate,
        purchasePrice: Number(purchasePriceRaw),
        retailPrice: Number(retailPriceRaw),
        quantity: Number(quantityRaw),
        unit: unit as 'BOX' | 'STRIP'
      };
    }

    setLoading(true);
    try {
      await addMedicineAndCategory({
        medicineName,
        genericFormula,
        categoryName: finalCategoryName,
        minStockLevel: Number(minStockLevel),
        rackLocation: rackLocation || undefined,
        stripsPerBox: stripsNum,
        defaultSellingUnit: defaultSellingUnit as 'BOX' | 'STRIP',
        barcode: barcode || undefined,
        initialBatch
      });
      onClose();
    } catch (error: any) {
      console.error(error);
      alert('Medicine not saved. Check the fields and your connection, then try again.');
    } finally {
      setLoading(false);
    }
  }

  if (!isOpen) return null;

  const bind = (value: string, set: (v: string) => void) => ({
    value,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => set(e.target.value),
    className: 'field',
  });

  return (
    <Modal title="Add medicine" onClose={onClose} wide>
      <label className="block">
        <span className="label">Find in catalog or your stock</span>
        <input type="search" placeholder="Type a brand or formula to fill the form" {...bind(searchQuery, setSearchQuery)} data-autofocus />
      </label>

      {searchQuery.trim() !== '' && (
        <ul className="panel mt-2 max-h-56 divide-y divide-line overflow-y-auto">
          {filteredExisting.slice(0, 20).map(med => (
            <li key={med.id}>
              <button type="button" onClick={() => onSelectExistingMedicine?.(med.id)} className="flex w-full justify-between gap-3 px-3 py-2 text-left hover:bg-brand-soft">
                <span><b>{med.name}</b> <span className="hint">{med.genericFormula}</span></span>
                <span className="tag tag-warn shrink-0">Already added. Add stock</span>
              </button>
            </li>
          ))}
          {filteredTemplates.map(template => (
            <li key={template.name}>
              <button type="button" onClick={() => handleApplyTemplate(template)} className="flex w-full justify-between gap-3 px-3 py-2 text-left hover:bg-brand-soft">
                <span><b>{template.name}</b> <span className="hint">{template.genericFormula}</span></span>
                <span className="tag tag-ok shrink-0">Use</span>
              </button>
            </li>
          ))}
          {filteredExisting.length === 0 && filteredTemplates.length === 0 && (
            <li className="hint px-3 py-3">No match. Fill in the form below.</li>
          )}
        </ul>
      )}

      {matchedExisting && (
        <div role="alert" className="note tag-warn mt-3">
          <p>&quot;{matchedExisting.name}&quot; is already added. Add a new batch to it so you do not create a duplicate.</p>
          <button type="button" onClick={() => onSelectExistingMedicine?.(matchedExisting.id)} className="btn mt-2">Add stock to it</button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label><span className="label">Medicine name</span><input required name="medicineName" placeholder="Panadol Advance" {...bind(medicineName, setMedicineName)} /></label>
          <label><span className="label">Generic formula</span><input required name="genericFormula" placeholder="Paracetamol 500mg" {...bind(genericFormula, setGenericFormula)} /></label>
          <label>
            <span className="label">Category</span>
            <select name="existingCategory" {...bind(selectedCategory, v => { setSelectedCategory(v); if (v) setNewCategoryName(''); })}>
              <option value="">New category</option>
              {existingCategories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>
            <span className="label">New category name</span>
            <input name="categoryName" disabled={selectedCategory !== ''} {...bind(newCategoryName, v => { setNewCategoryName(v); if (v) setSelectedCategory(''); })} />
          </label>
          <label><span className="label">Strips per box</span><input required name="stripsPerBox" type="number" min="1" step="1" {...bind(stripsPerBox, setStripsPerBox)} /></label>
          <label>
            <span className="label">Usually sold by</span>
            <select name="defaultSellingUnit" {...bind(defaultSellingUnit, setDefaultSellingUnit)}>
              <option value="BOX">Box</option>
              <option value="STRIP">Strip</option>
            </select>
          </label>
          <label><span className="label">Minimum stock (boxes)</span><input required name="minStockLevel" type="number" min="0" step="1" {...bind(minStockLevel, setMinStockLevel)} /></label>
          <label><span className="label">Rack (optional)</span><input name="rackLocation" placeholder="A1, shelf 3" {...bind(rackLocation, setRackLocation)} /></label>
          <label className="sm:col-span-2"><span className="label">Barcode (optional)</span><input name="barcode" {...bind(barcode, setBarcode)} /></label>
        </div>

        <fieldset className="rounded-md border border-line p-3">
          <legend className="px-1 text-sm font-bold">First batch (optional)</legend>
          <div className="grid grid-cols-2 gap-3">
            <label><span className="label">Batch number</span><input name="batchNumber" className="field" /></label>
            <label><span className="label">Expiry date</span><input name="expiryDate" type="date" className="field" /></label>
            <label><span className="label">Buy price per box</span><input name="purchasePrice" type="number" step="0.01" min="0" className="field" /></label>
            <label><span className="label">Sell price per box</span><input name="retailPrice" type="number" step="0.01" min="0" className="field" /></label>
            <label><span className="label">Quantity</span><input name="quantity" type="number" min="1" step="1" className="field" /></label>
            <label>
              <span className="label">Unit</span>
              <select name="unit" className="field"><option value="BOX">Box</option><option value="STRIP">Strip</option></select>
            </label>
          </div>
        </fieldset>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn">Cancel</button>
          <button type="submit" disabled={loading || !!matchedExisting} className="btn btn-primary">{loading ? 'Saving…' : 'Save medicine'}</button>
        </div>
      </form>
    </Modal>
  );
}
