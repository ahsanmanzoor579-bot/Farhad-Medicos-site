'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { X, ScanBarcode, Printer, Trash2 } from 'lucide-react';
import Modal from '../ui/Modal';
import PosScannerModal from '../modals/PosScannerModal';
import { checkoutSale } from '@/app/actions';
import ReceiptPrinter from './ReceiptPrinter';

export default function PointOfSale({
  isOpen,
  onClose,
  inventory,
  posQuickCashNotes = ['50', '100', '500', '1000', '5000']
}: {
  isOpen: boolean;
  onClose: () => void;
  inventory: any[];
  posQuickCashNotes?: string[];
}) {
  const [cart, setCart] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(false);
  const [barcodeBuffer, setBarcodeBuffer] = useState('');
  const [tenderedAmount, setTenderedAmount] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [cashierName, setCashierName] = useState('Admin');
  const [receiptId, setReceiptId] = useState('');
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [listModalContent, setListModalContent] = useState<{title: string, items: string[]} | null>(null);
  const [isPosScannerOpen, setIsPosScannerOpen] = useState(false);
  const [pendingItem, setPendingItem] = useState<any | null>(null);
  const [stripInput, setStripInput] = useState('1');
  const [pendingUnit, setPendingUnit] = useState<'BOX' | 'STRIP'>('STRIP');
  const [batchSelectionItem, setBatchSelectionItem] = useState<{ medName: string; batches: any[] } | null>(null);
  const [activeCategory, setActiveCategory] = useState('All');
  
  const receiptRef = useRef<HTMLDivElement>(null);

  // Extract category names dynamically from inventory
  const categoriesList = ['All', ...Array.from(new Set(inventory.map(med => med.categoryName || 'General').filter(Boolean)))];

  // Compute unique out-of-stock and low-stock names
  const outOfStockNames = Array.from(new Set(inventory.filter(med => med.totalStockUnits === 0).map(med => med.name)));

  const lowStockNames = Array.from(new Set(inventory.filter(med => med.totalStockUnits > 0 && med.totalStockUnits <= 3).map(med => med.name)));

  // Available batches for POS (only items with stock)
  const availableItems = inventory.flatMap(med => {
    if (!med.batches || med.batches.length === 0) {
      const stripsPerBox = med.stripsPerBox || 1;
      const boxPrice = med.retailPrice || 0;
      const stripPrice = boxPrice / stripsPerBox;
      return [{
        ...med,
        batchId: `empty-${med.id}`,
        batchNumber: '-',
        batchQuantity: 0,
        batchPrice: stripPrice,
        boxPrice: boxPrice,
        barcode: med.barcode
      }];
    }
    return med.batches.map((b: any) => {
      const stripsPerBox = med.stripsPerBox || 1;
      const boxPrice = b.retailPrice || 0;
      const stripPrice = boxPrice / stripsPerBox;
      return {
        ...med,
        batchId: b.id,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        // batchQuantity is total smallest-units (strips)
        batchQuantity: b.quantity,
        batchPrice: stripPrice,
        boxPrice: boxPrice,
        stripsPerBox: stripsPerBox,
        defaultSellingUnit: med.defaultSellingUnit || 'BOX',
        barcode: med.barcode
      };
    });
  });

  const filteredItems = availableItems.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.genericFormula.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.barcode && item.barcode.includes(searchTerm));
    
    if (activeCategory === 'All') return matchesSearch;
    return matchesSearch && item.categoryName === activeCategory;
  }).slice(0, 50);

  const addToCart = useCallback((item: any) => {
    if (item.batchQuantity <= 0) {
      setAlertMessage(`"${item.name}" is out of stock and cannot be added!`);
      return;
    }
    
    const existingIndex = cart.findIndex(i => i.batchId === item.batchId);
    if (existingIndex > -1) {
      const existing = cart[existingIndex];
      const stripsPerBox = existing.stripsPerBox || 1;
      const maxInUnit = existing.unit === 'BOX' ? Math.floor(existing.batchQuantity / stripsPerBox) : existing.batchQuantity;
      
      if (existing.quantity >= maxInUnit) {
        setAlertMessage(`Cannot add more. Stock limit of ${maxInUnit} ${existing.unit === 'BOX' ? 'box(es)' : 'strip(s)'} reached!`);
        return;
      }
      
      setCart(prev => prev.map((cItem, idx) => 
        idx === existingIndex ? { ...cItem, quantity: cItem.quantity + 1 } : cItem
      ));
      return;
    }
    
    setPendingItem(item);
    setStripInput('1');
    setPendingUnit(item.defaultSellingUnit === 'BOX' ? 'BOX' : 'STRIP');
  }, [cart]);

  const handleBarcodeAdd = useCallback((barcode: string) => {
    const matches = availableItems.filter(i => i.barcode === barcode && i.batchQuantity > 0);
    if (matches.length === 0) {
      setAlertMessage(`No active stock found for scanned barcode: ${barcode}`);
      return;
    }
    
    const uniquePrices = Array.from(new Set(matches.map(m => m.boxPrice)));
    if (matches.length > 1 && uniquePrices.length > 1) {
      setBatchSelectionItem({ medName: matches[0].name, batches: matches });
    } else {
      addToCart(matches[0]);
    }
  }, [availableItems, addToCart]);

  // USB Barcode Scanner Listener
  useEffect(() => {
    if (!isOpen || isPosScannerOpen) return;
    
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      // Ignore if user is typing in the search input directly, unless it's a very fast scanner input.
      // But for safety, we just capture fast inputs anywhere or if Enter is pressed after some chars.
      if (e.key === 'Enter') {
        if (barcodeBuffer.length > 3) {
          e.preventDefault();
          handleBarcodeAdd(barcodeBuffer);
          setSearchTerm(''); // clear search if they happened to focus it
        }
        setBarcodeBuffer('');
      } else if (e.key.length === 1) { // Normal character
        setBarcodeBuffer(prev => prev + e.key);
      }
    };

    // Buffer timeout to clear accidentally typed characters
    let timeout: NodeJS.Timeout;
    if (barcodeBuffer.length > 0) {
      timeout = setTimeout(() => {
        setBarcodeBuffer('');
      }, 100); // 100ms is usually enough for scanner (they type < 50ms per char)
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      clearTimeout(timeout);
    };
  }, [isOpen, isPosScannerOpen, barcodeBuffer, handleBarcodeAdd]);

  const removeFromCart = (batchId: string) => {
    setCart(prev => prev.filter(i => i.batchId !== batchId));
  };

  const handlePosScan = (barcode: string, mode: 'add' | 'remove') => {
    if (mode === 'add') {
      handleBarcodeAdd(barcode);
    } else {
      const cartItem = cart.find(i => i.barcode === barcode);
      if (cartItem) {
        removeFromCart(cartItem.batchId);
      } else {
        setAlertMessage(`No matching item in cart to remove!`);
      }
    }
  };

  const updateQuantity = (batchId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(batchId);
      return;
    }
    setCart(prev => prev.map(i => {
      if (i.batchId === batchId) {
        // For items in cart, `quantity` is stored in the selected unit (BOX or STRIP)
        const stripsPerBox = i.stripsPerBox || 1;
        // compute max allowed in that unit
        const maxInUnit = i.unit === 'BOX' ? Math.floor(i.batchQuantity / stripsPerBox) : i.batchQuantity;
        if (qty > maxInUnit) {
          setAlertMessage(`Cannot add more. Only ${maxInUnit} available in selected unit!`);
          return i;
        }
        return { ...i, quantity: qty };
      }
      return i;
    }));
  };

  const subtotal = cart.reduce((sum, item) => {
    return sum + item.quantity * (item.unitPrice || item.batchPrice || 0);
  }, 0);
  const discountAmount = subtotal * ((Number(discountPercent) || 0) / 100);
  const total = subtotal - discountAmount;
  const changeDue = Math.max(0, (Number(tenderedAmount) || 0) - total);

  const handleCheckout = async (printReceipt: boolean = true) => {
    if (cart.length === 0) return;
    setLoading(true);
    try {
      await checkoutSale(cart.map(i => ({
        medicineId: i.id,
        batchId: i.batchId,
        // convert quantity to smallest unit (strips) for server
        quantity: i.unit === 'BOX' ? i.quantity * (i.stripsPerBox || 1) : i.quantity,
        unit: i.unit
      })), Math.min(100, Math.max(0, Number(discountPercent) || 0)));
      
      const newId = 'REC-' + Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
      setReceiptId(newId);

      setTimeout(() => {
        if (printReceipt) {
          window.print();
        }
        setCart([]);
        setTenderedAmount('');
        setLoading(false);
      }, 200);
      
    } catch (error) {
      console.error(error);
      setAlertMessage('Sale not saved. Check the stock left, then try again.');
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  const cannotPay = cart.length === 0 || loading || (tenderedAmount !== '' && Number(tenderedAmount) < total);
  const pendingMax = pendingItem
    ? (pendingUnit === 'BOX' ? Math.floor(pendingItem.batchQuantity / (pendingItem.stripsPerBox || 1)) : pendingItem.batchQuantity)
    : 0;

  const confirmQuantity = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Number(stripInput);
    const stripsPerBox = pendingItem.stripsPerBox || 1;
    if (!Number.isInteger(qty) || qty < 1 || qty > pendingMax) return;
    const stripUnitPrice = pendingItem.batchPrice || pendingItem.retailPrice || 0;
    const unitPrice = pendingUnit === 'BOX' ? stripUnitPrice * stripsPerBox : stripUnitPrice;
    setCart(prev => [...prev, { ...pendingItem, quantity: qty, unit: pendingUnit, stripsPerBox, stripPrice: stripUnitPrice, unitPrice }]);
    setPendingItem(null);
    setStripInput('1');
    setPendingUnit('STRIP');
  };

  return (
    <>
      <div className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-surface md:flex-row md:overflow-hidden print:hidden">
        {/* Products */}
        <section className="flex min-w-0 flex-1 flex-col md:overflow-hidden">
          <header className="flex flex-wrap items-center gap-3 bg-brand px-4 py-3 text-on-brand">
            <h2 className="mr-auto text-xl font-bold">New sale</h2>
            <button onClick={() => setListModalContent({ title: 'Low stock', items: lowStockNames })} className="btn">
              Low stock: {lowStockNames.length}
            </button>
            <button onClick={() => setListModalContent({ title: 'Out of stock', items: outOfStockNames })} className="btn">
              Out of stock: {outOfStockNames.length}
            </button>
            <button onClick={onClose} className="btn btn-icon" aria-label="Close sale screen"><X className="h-5 w-5" /></button>
          </header>

          <div className="space-y-3 border-b border-line bg-paper p-3">
            <div className="flex gap-2">
              <input
                type="search"
                aria-label="Search item or scan barcode"
                placeholder="Search item or scan barcode"
                className="field min-h-12 text-lg"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && searchTerm.trim().length > 0) {
                    const term = searchTerm.trim().toLowerCase();
                    const matches = availableItems.filter(i =>
                      (i.barcode === searchTerm.trim() || i.name.toLowerCase() === term) &&
                      i.batchQuantity > 0
                    );

                    if (matches.length === 0) {
                      setAlertMessage(`No active stock found for "${searchTerm.trim()}".`);
                      return;
                    }

                    const uniquePrices = Array.from(new Set(matches.map(m => m.boxPrice)));
                    if (matches.length > 1 && uniquePrices.length > 1) {
                      setBatchSelectionItem({ medName: matches[0].name, batches: matches });
                    } else {
                      addToCart(matches[0]);
                    }
                    setSearchTerm('');
                  }
                }}
                autoFocus
              />
              <button onClick={() => setIsPosScannerOpen(true)} className="btn min-h-12">
                <ScanBarcode className="h-5 w-5" /> Scanner
              </button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {categoriesList.map(cat => (
                <button key={cat} aria-pressed={activeCategory === cat} onClick={() => setActiveCategory(cat)} className={`btn whitespace-nowrap ${activeCategory === cat ? 'btn-primary' : ''}`}>
                  {cat} <span className="font-normal">{availableItems.filter(i => (cat === 'All' || i.categoryName === cat) && i.batchQuantity > 0).length}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-3">
            <div className="grid grid-cols-[repeat(auto-fill,minmax(12rem,1fr))] gap-2">
              {filteredItems.map(item => {
                const none = item.batchQuantity <= 0;
                const expired = !!item.expiryDate && new Date(item.expiryDate).getTime() < Date.now();
                return (
                  <button
                    key={item.batchId}
                    onClick={() => addToCart(item)}
                    className={`panel flex flex-col border-l-4 p-3 text-left hover:bg-brand-soft ${none ? 'border-l-danger opacity-60' : expired ? 'border-l-danger' : item.batchQuantity <= 3 ? 'border-l-warn' : 'border-l-brand'}`}
                  >
                    <span className="font-bold leading-snug">{item.name}</span>
                    <span className="hint line-clamp-1">{item.genericFormula}</span>
                    <span className="mt-2 text-lg font-bold">Rs. {(item.boxPrice ?? ((item.batchPrice || 0) * (item.stripsPerBox || 1))).toFixed(2)} <span className="hint font-normal">box</span></span>
                    <span className="hint">Rs. {(item.batchPrice || 0).toFixed(2)} strip</span>
                    <span className="hint mt-1">Batch {item.batchNumber}, {none ? 'out of stock' : `${item.batchQuantity} strips`}</span>
                    {expired && <span className="tag tag-danger mt-1 self-start">Expired</span>}
                  </button>
                );
              })}
            </div>
            {filteredItems.length === 0 && <p className="hint py-10 text-center">Nothing matches. Check the spelling or pick another category.</p>}
          </div>
        </section>

        {/* Order */}
        <section aria-label="Current order" className="flex w-full flex-col border-l border-line bg-paper md:w-96">
          <h2 className="border-b border-line px-4 py-3 text-lg font-bold">Order ({cart.length})</h2>
          <ul className="min-h-24 flex-1 divide-y divide-line overflow-y-auto">
            {cart.map(item => (
              <li key={item.batchId} className="px-4 py-3">
                <div className="flex justify-between gap-3">
                  <span className="font-bold">{item.name}</span>
                  <span className="font-bold">Rs. {((item.unitPrice || item.batchPrice || 0) * item.quantity).toFixed(2)}</span>
                </div>
                <p className="hint">Rs. {(item.unitPrice || item.batchPrice || 0).toFixed(2)} per {item.unit === 'BOX' ? 'box' : 'strip'}</p>
                <div className="mt-2 flex items-center gap-1.5">
                  <button aria-label={`One less ${item.name}`} onClick={() => updateQuantity(item.batchId, item.quantity - 1)} className="btn btn-icon">-</button>
                  <span className="w-10 text-center font-bold">{item.quantity}</span>
                  <button aria-label={`One more ${item.name}`} onClick={() => updateQuantity(item.batchId, item.quantity + 1)} className="btn btn-icon">+</button>
                  <button aria-label={`Remove ${item.name}`} onClick={() => removeFromCart(item.batchId)} className="btn btn-icon btn-danger ml-auto"><Trash2 className="h-4 w-4" /></button>
                </div>
              </li>
            ))}
            {cart.length === 0 && <li className="hint px-6 py-10 text-center">Scan a barcode or pick an item to start the order.</li>}
          </ul>

          <div className="space-y-2 border-t border-line p-4">
            <div className="grid grid-cols-3 gap-2">
              <label><span className="hint block">Cashier</span><input className="field" value={cashierName} onChange={e => setCashierName(e.target.value)} /></label>
              <label><span className="hint block">Discount %</span><input className="field" type="number" min="0" max="100" placeholder="0" value={discountPercent} onChange={e => setDiscountPercent(e.target.value)} /></label>
              <label><span className="hint block">Cash given</span><input className="field" type="number" min="0" placeholder="0.00" value={tenderedAmount} onChange={e => setTenderedAmount(e.target.value)} /></label>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {posQuickCashNotes.map(noteStr => {
                const note = Number(noteStr);
                if (isNaN(note)) return null;
                return (
                  <button key={noteStr} onClick={() => setTenderedAmount(String((Number(tenderedAmount) || 0) + note))} className="btn min-w-14 flex-1 px-2">+{note}</button>
                );
              })}
              <button onClick={() => setTenderedAmount(total.toFixed(2))} className="btn flex-1 px-2">Exact</button>
              <button onClick={() => setTenderedAmount('')} className="btn flex-1 px-2">Clear</button>
            </div>
            <div className="flex justify-between border-t border-line pt-2">
              <span className="hint">Change</span>
              <span className="font-bold">Rs. {changeDue.toFixed(2)}</span>
            </div>
            <div className="flex items-end justify-between">
              <span className="hint">
                Total due
                {Number(discountPercent) > 0 && <s className="ml-2">Rs. {subtotal.toFixed(2)}</s>}
              </span>
              <span className="text-4xl font-bold">Rs. {total.toFixed(2)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button onClick={() => handleCheckout(false)} disabled={cannotPay} className="btn min-h-12">{loading ? 'Saving…' : 'Save sale'}</button>
              <button onClick={() => handleCheckout(true)} disabled={cannotPay} className="btn btn-primary min-h-12">
                <Printer className="h-4 w-4" /> {loading ? 'Saving…' : 'Save and print'}
              </button>
            </div>
          </div>
        </section>
      </div>

      <ReceiptPrinter 
        ref={receiptRef} 
        cart={cart} 
        total={total} 
        tendered={Number(tenderedAmount) || 0}
        change={changeDue}
        cashier={cashierName}
        receiptId={receiptId}
        discount={discountAmount}
        items={cart.length}
      />

      {pendingItem && (
        <Modal
          title="How many?"
          description={pendingItem.name}
          onClose={() => setPendingItem(null)}
        >
          <form onSubmit={confirmQuantity} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label>
                <span className="label">Quantity</span>
                <input className="field min-h-12 text-xl" type="number" min="1" max={pendingMax} step="1" value={stripInput} onChange={e => setStripInput(e.target.value)} onFocus={e => e.target.select()} data-autofocus />
              </label>
              <label>
                <span className="label">Unit</span>
                <select className="field min-h-12" value={pendingUnit} onChange={e => setPendingUnit(e.target.value as any)}>
                  <option value="STRIP">Strip</option>
                  <option value="BOX">Box</option>
                </select>
              </label>
            </div>
            <p className="hint">Available: {Math.floor(pendingItem.batchQuantity / (pendingItem.stripsPerBox || 1))} boxes ({pendingItem.batchQuantity} strips)</p>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPendingItem(null)} className="btn">Cancel</button>
              <button type="submit" className="btn btn-primary">Add to order</button>
            </div>
          </form>
        </Modal>
      )}

      {listModalContent && (
        <Modal title={listModalContent.title} description={`${listModalContent.items.length} medicines`} onClose={() => setListModalContent(null)}>
          {listModalContent.items.length > 0 ? (
            <ul className="divide-y divide-line">
              {listModalContent.items.map(name => <li key={name} className="py-2 font-bold">{name}</li>)}
            </ul>
          ) : (
            <p className="hint">Nothing here.</p>
          )}
        </Modal>
      )}

      {batchSelectionItem && (
        <Modal title="Which batch?" description={batchSelectionItem.medName} onClose={() => setBatchSelectionItem(null)}>
          <ul className="space-y-2">
            {[...batchSelectionItem.batches]
              .sort((a, b) => new Date(a.expiryDate).getTime() - new Date(b.expiryDate).getTime())
              .map((batch, _, sorted) => {
                const left = new Date(batch.expiryDate).getTime() - Date.now();
                const sellFirst = batch === sorted.find(b => new Date(b.expiryDate).getTime() > Date.now());
                return (
                  <li key={batch.batchId}>
                    <button onClick={() => { addToCart(batch); setBatchSelectionItem(null); }} className="panel flex w-full justify-between gap-3 p-3 text-left hover:bg-brand-soft">
                      <span>
                        <span className="block font-bold">
                          Batch {batch.batchNumber}
                          {sellFirst && <span className="tag tag-ok ml-2">Sell first</span>}
                          {left < 0 ? <span className="tag tag-danger ml-2">Expired</span> : left < 90 * 24 * 60 * 60 * 1000 && <span className="tag tag-warn ml-2">Near expiry</span>}
                        </span>
                        <span className="hint block">Expires {new Date(batch.expiryDate).toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })}, {batch.batchQuantity} strips left</span>
                      </span>
                      <span className="text-right">
                        <span className="block font-bold">Rs. {batch.boxPrice.toFixed(2)} box</span>
                        <span className="hint">Rs. {batch.batchPrice.toFixed(2)} strip</span>
                      </span>
                    </button>
                  </li>
                );
              })}
          </ul>
        </Modal>
      )}

      {alertMessage && (
        <Modal title="Check this" onClose={() => setAlertMessage(null)}>
          <p role="alert">{alertMessage}</p>
          <button onClick={() => setAlertMessage(null)} className="btn btn-primary mt-4 w-full">OK</button>
        </Modal>
      )}

      <PosScannerModal
        isOpen={isPosScannerOpen}
        onClose={() => setIsPosScannerOpen(false)}
        onScan={handlePosScan}
      />
    </>
  );
}
