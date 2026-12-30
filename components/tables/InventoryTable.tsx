'use client';

import React, { useState, useMemo } from 'react';
import { Plus, ChevronDown, ChevronRight, ChevronLeft, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { format } from 'date-fns';
import { getMedicineBatches } from '@/app/actions';

type BatchItem = {
  id: string;
  batchNumber: string;
  expiryDate: Date;
  quantity: number;
  purchasePrice: number;
  retailPrice: number;
};

type InventoryItem = {
  id: string;
  name: string;
  genericFormula: string;
  categoryName: string;
  minStockLevel: number;
  rackLocation: string | null;
  totalStockUnits?: number;
  displayStock?: { boxes: number; strips: number };
  stripsPerBox?: number;
  nearestExpiry: Date | null;
  purchasePrice: number;
  retailPrice: number;
  boxPurchasePrice?: number;
  boxRetailPrice?: number;
  profitMargin: number;
  batches?: BatchItem[];
};

const ITEMS_PER_PAGE = 50;

export default function InventoryTable({ 
  items,
  onAddBatch 
}: { 
  items: InventoryItem[],
  onAddBatch: (medicineId: string) => void
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedMedIds, setExpandedMedIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState(1);
  const [loadedBatches, setLoadedBatches] = useState<Record<string, BatchItem[]>>({});
  const [loadingBatches, setLoadingBatches] = useState<Record<string, boolean>>({});

  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const currentTime = mounted ? Date.now() : null;

  // Auto-refresh expanded rows when inventory items change (e.g., after adding a batch)
  React.useEffect(() => {
    Object.keys(expandedMedIds).forEach(async (medId) => {
      if (expandedMedIds[medId]) {
        try {
          const batches = await getMedicineBatches(medId);
          setLoadedBatches(prev => ({ ...prev, [medId]: batches }));
        } catch (e) {
          console.error('Failed to auto-refresh batches:', e);
        }
      }
    });
  }, [items, expandedMedIds]);

  const filteredItems = useMemo(() => 
    items.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.genericFormula.toLowerCase().includes(searchTerm.toLowerCase())
    ), [items, searchTerm]
  );

  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const safeCurrentPage = Math.min(currentPage, totalPages);
  const startIdx = (safeCurrentPage - 1) * ITEMS_PER_PAGE;
  const paginatedItems = filteredItems.slice(startIdx, startIdx + ITEMS_PER_PAGE);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setCurrentPage(1);
  };

  const toggleRow = async (medId: string) => {
    const isCurrentlyExpanded = !!expandedMedIds[medId];
    setExpandedMedIds(prev => ({ ...prev, [medId]: !prev[medId] }));

    // Fetch batches on first expand
    if (!isCurrentlyExpanded && !loadedBatches[medId]) {
      setLoadingBatches(prev => ({ ...prev, [medId]: true }));
      try {
        const batches = await getMedicineBatches(medId);
        setLoadedBatches(prev => ({ ...prev, [medId]: batches }));
      } catch (e) {
        console.error('Failed to load batches:', e);
      }
      setLoadingBatches(prev => ({ ...prev, [medId]: false }));
    }
  };

  // Helper to highlight searched term in text
  const highlightText = (text: string, search: string) => {
    if (!search.trim()) return text;
    const regex = new RegExp(`(${search.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    return (
      <>
        {parts.map((part, i) => 
          regex.test(part) 
            ? <mark key={i} className="rounded bg-warn-soft px-0.5 text-warn">{part}</mark>
            : part
        )}
      </>
    );
  };

  const DAY = 24 * 60 * 60 * 1000;
  const expiryTag = (date: Date | string) => {
    const left = new Date(date).getTime() - (currentTime || 0);
    if (!currentTime) return '';
    return left < 0 ? 'tag tag-danger' : left < 90 * DAY ? 'tag tag-warn' : '';
  };
  const stockText = (quantity: number, perBox: number) => {
    const boxes = Math.floor(quantity / perBox);
    const strips = quantity % perBox;
    return `${boxes} box${boxes === 1 ? '' : 'es'}${strips > 0 ? ` + ${strips} strip${strips === 1 ? '' : 's'}` : ''}`;
  };
  const pageButtons = [
    { label: 'First page', icon: ChevronsLeft, page: 1, off: safeCurrentPage <= 1 },
    { label: 'Previous page', icon: ChevronLeft, page: safeCurrentPage - 1, off: safeCurrentPage <= 1 },
    { label: 'Next page', icon: ChevronRight, page: safeCurrentPage + 1, off: safeCurrentPage >= totalPages },
    { label: 'Last page', icon: ChevronsRight, page: totalPages, off: safeCurrentPage >= totalPages },
  ];

  return (
    <div className="panel overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-3">
        <input
          type="search"
          aria-label="Search medicines"
          placeholder="Search by brand or formula"
          className="field max-w-md"
          value={searchTerm}
          onChange={handleSearchChange}
        />
        <p className="hint">{filteredItems.length.toLocaleString()} medicines</p>
      </div>

      <div className="relative overflow-x-auto">
        <table className="data-table">
          <thead>
            <tr>
              <th>Medicine</th>
              <th>In stock</th>
              <th>Nearest expiry</th>
              <th>Sell price</th>
              <th>Buy price</th>
              <th>Margin</th>
              <th><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {paginatedItems.map(item => {
              const isExpanded = !!expandedMedIds[item.id];
              const perBox = item.stripsPerBox || 1;
              const totalUnits = item.totalStockUnits || 0;
              const isOut = totalUnits === 0;
              const isLow = !isOut && totalUnits <= Math.max(3, (item.minStockLevel || 0) * perBox);
              const expired = !!currentTime && !!item.nearestExpiry && new Date(item.nearestExpiry).getTime() < currentTime;
              // shelf tag: the row edge shows its worst problem
              const edge = isOut || expired ? 'border-l-danger' : isLow ? 'border-l-warn' : 'border-l-transparent';
              const batchList = loadedBatches[item.id] || [];

              return (
                <React.Fragment key={item.id}>
                  <tr onClick={() => toggleRow(item.id)} className="cursor-pointer hover:bg-brand-soft">
                    <td className={`border-l-4 ${edge}`}>
                      <button type="button" aria-expanded={isExpanded} className="flex items-start gap-2 text-left">
                        {isExpanded ? <ChevronDown className="mt-1 h-4 w-4 shrink-0" /> : <ChevronRight className="mt-1 h-4 w-4 shrink-0" />}
                        <span>
                          <span className="block text-base font-bold">{highlightText(item.name, searchTerm)}</span>
                          <span className="hint block">{highlightText(item.genericFormula, searchTerm)}</span>
                          <span className="hint block">
                            {item.categoryName}{item.rackLocation ? `, rack ${item.rackLocation}` : ''}
                          </span>
                        </span>
                      </button>
                    </td>
                    <td>
                      <span className={`tag ${isOut ? 'tag-danger' : isLow ? 'tag-warn' : 'tag-ok'}`}>
                        {isOut ? 'Out of stock' : stockText(totalUnits, perBox)}
                      </span>
                      <span className="hint mt-1 block">Minimum {item.minStockLevel}</span>
                    </td>
                    <td className="whitespace-nowrap">
                      {item.nearestExpiry ? (
                        <span className={expiryTag(item.nearestExpiry)}>{format(item.nearestExpiry, 'dd MMM yyyy')}</span>
                      ) : '-'}
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="block font-bold">Rs. {(item.boxRetailPrice ?? item.retailPrice).toFixed(2)} / box</span>
                      <span className="hint">Rs. {item.retailPrice.toFixed(2)} / strip</span>
                    </td>
                    <td className="whitespace-nowrap">
                      <span className="block">Rs. {(item.boxPurchasePrice ?? item.purchasePrice).toFixed(2)} / box</span>
                      <span className="hint">Rs. {item.purchasePrice.toFixed(2)} / strip</span>
                    </td>
                    <td>{item.profitMargin.toFixed(1)}%</td>
                    <td className="text-right" onClick={e => e.stopPropagation()}>
                      <button onClick={() => onAddBatch(item.id)} className="btn whitespace-nowrap">
                        <Plus className="h-4 w-4" /> Add stock
                      </button>
                    </td>
                  </tr>

                  {isExpanded && (
                    <tr>
                      <td colSpan={7} className="bg-surface">
                        {loadingBatches[item.id] ? (
                          <p className="hint py-3 text-center">Loading batches…</p>
                        ) : batchList.length === 0 ? (
                          <p className="hint py-3 text-center">No batches yet. Use Add stock to record one.</p>
                        ) : (
                          <div className="panel overflow-x-auto">
                            <table className="data-table">
                              <thead>
                                <tr>
                                  <th>Batch</th>
                                  <th>Expiry</th>
                                  <th>Left ({perBox} strips per box)</th>
                                  <th className="text-right">Buy / box</th>
                                  <th className="text-right">Sell / box</th>
                                  <th className="text-right">Profit / box</th>
                                </tr>
                              </thead>
                              <tbody>
                                {batchList.map(batch => (
                                  <tr key={batch.id}>
                                    <td className="font-bold">{batch.batchNumber}</td>
                                    <td>
                                      <span className={expiryTag(batch.expiryDate)}>{format(new Date(batch.expiryDate), 'dd MMM yyyy')}</span>
                                    </td>
                                    <td>{stockText(batch.quantity, perBox)}</td>
                                    <td className="text-right">Rs. {batch.purchasePrice.toFixed(2)}</td>
                                    <td className="text-right">Rs. {batch.retailPrice.toFixed(2)}</td>
                                    <td className="text-right font-bold text-brand">Rs. {(batch.retailPrice - batch.purchasePrice).toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
            {filteredItems.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center">
                  <p className="font-bold">No medicines match</p>
                  <p className="hint">Check the spelling, or add it with Add medicine.</p>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between gap-3 p-3">
          <p className="hint">Page {safeCurrentPage} of {totalPages}</p>
          <div className="flex gap-1.5">
            {pageButtons.map(({ label, icon: Icon, page, off }) => (
              <button key={label} aria-label={label} disabled={off} onClick={() => setCurrentPage(page)} className="btn btn-icon">
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
