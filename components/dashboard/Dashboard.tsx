'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import StatsBanner from './StatsBanner';
import NotificationsPanel from './NotificationsPanel';
import InventoryTable from '../tables/InventoryTable';
import SalesTable from '../tables/SalesTable';
import AddMedicineModal from '../modals/AddMedicineModal';
import AddBatchModal from '../modals/AddBatchModal';
import ScanModeModal from '../modals/ScanModeModal';
import PointOfSale from '../pos/PointOfSale';
import ImportDbModal from '../modals/ImportDbModal';
import AdminModal from '../modals/AdminModal';
import Modal from '../ui/Modal';
import Cross from '../ui/Cross';
import { Bell, Database, LogOut, PlusCircle, ScanBarcode, Settings, ShoppingBag } from 'lucide-react';

type DashboardProps = {
  stats: any;
  inventory: any[];
  categories: any[];
  todaySales: any[];
};

export default function Dashboard({ stats, inventory, categories, todaySales }: DashboardProps) {
  const [isAddMedicineOpen, setIsAddMedicineOpen] = useState(false);
  const [isPosOpen, setIsPosOpen] = useState(false);
  const [isScanModeOpen, setIsScanModeOpen] = useState(false);
  const [scannedBarcodeForNew, setScannedBarcodeForNew] = useState<string | undefined>(undefined);
  const [activeBatchModalMedId, setActiveBatchModalMedId] = useState<string | null>(null);
  const [isImportDbOpen, setIsImportDbOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [isOverrideEnabled, setIsOverrideEnabled] = useState(false);
  const [overrideStatsToZero, setOverrideStatsToZero] = useState(false);
  const [customStats, setCustomStats] = useState({
    uniqueMedicines: '0',
    shortExpiry: '0',
    lowStock: '0',
    stockValue: '0',
    dailySell: '0',
    dailyProfit: '0'
  });
  const [filterMode, setFilterMode] = useState<string>('all');

  const [lowStockThreshold, setLowStockThreshold] = useState<number>(3);
  const [expiryAlertMonths, setExpiryAlertMonths] = useState<number>(6);
  const [posQuickCashNotes, setPosQuickCashNotes] = useState<string[]>(['50', '100', '500', '1000', '5000']);
  
  // Load settings from localStorage on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedLowStock = localStorage.getItem('lowStockThreshold');
      if (savedLowStock) setLowStockThreshold(Number(savedLowStock));

      const savedExpiryMonths = localStorage.getItem('expiryAlertMonths');
      if (savedExpiryMonths) setExpiryAlertMonths(Number(savedExpiryMonths));

      const savedCashNotes = localStorage.getItem('posQuickCashNotes');
      if (savedCashNotes) {
        try {
          setPosQuickCashNotes(JSON.parse(savedCashNotes));
        } catch (e) {
          console.error('Failed to parse cash notes', e);
        }
      }
    }
  }, []);

  const updateLowStockThreshold = (val: number) => {
    setLowStockThreshold(val);
    localStorage.setItem('lowStockThreshold', String(val));
  };

  const updateExpiryAlertMonths = (val: number) => {
    setExpiryAlertMonths(val);
    localStorage.setItem('expiryAlertMonths', String(val));
  };

  const updatePosQuickCashNotes = (notes: string[]) => {
    setPosQuickCashNotes(notes);
    localStorage.setItem('posQuickCashNotes', JSON.stringify(notes));
  };

  const handleExportDatabase = () => {
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(inventory, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `farhad_medicos_backup_${new Date().toISOString().split('T')[0]}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (err) {
      console.error(err);
      alert("Failed to export database backup.");
    }
  };

  const router = useRouter();

  const activeMedName = activeBatchModalMedId 
    ? inventory.find(m => m.id === activeBatchModalMedId)?.name || ''
    : '';
  const activeMedStripsPerBox = activeBatchModalMedId
    ? inventory.find(m => m.id === activeBatchModalMedId)?.stripsPerBox || 1
    : 1;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const handleScanBarcode = (barcode: string) => {
    setIsScanModeOpen(false);
    
    // Check if product exists in inventory
    const existingMed = inventory.find(m => m.barcode === barcode);
    
    if (existingMed) {
      // Product exists, open Add Batch modal
      setActiveBatchModalMedId(existingMed.id);
    } else {
      // Product doesn't exist, open Add Medicine modal with pre-filled barcode
      setScannedBarcodeForNew(barcode);
      setIsAddMedicineOpen(true);
    }
  };

  const filteredInventory = inventory.filter(item => {
    if (filterMode === 'all' || filterMode === 'total-stock' || filterMode === 'sold-today') return true;
    
    if (filterMode === 'short-expiry') {
      if (!item.nearestExpiry) return false;
      const now = new Date();
      const alertDate = new Date();
      alertDate.setMonth(now.getMonth() + expiryAlertMonths);
      return new Date(item.nearestExpiry) > now && new Date(item.nearestExpiry) <= alertDate;
    }
    
    if (filterMode === 'low-stock') {
      const totalUnits = item.totalStockUnits || 0;
      const stripsPerBox = item.stripsPerBox || 1;
      const thresholdUnits = lowStockThreshold * stripsPerBox;
      return totalUnits > 0 && totalUnits <= thresholdUnits;
    }
    
    return true;
  });

  const dynamicLowStockCount = inventory.filter(item => {
    const totalUnits = item.totalStockUnits || 0;
    const stripsPerBox = item.stripsPerBox || 1;
    const thresholdUnits = lowStockThreshold * stripsPerBox;
    return totalUnits > 0 && totalUnits <= thresholdUnits;
  }).length;

  const dynamicShortExpiryCount = inventory.filter(item => {
    if (!item.nearestExpiry) return false;
    const now = new Date();
    const alertDate = new Date();
    alertDate.setMonth(now.getMonth() + expiryAlertMonths);
    const itemExpiry = new Date(item.nearestExpiry);
    return itemExpiry > now && itemExpiry <= alertDate;
  }).length;

  const displayedStats = {
    totalUniqueMedicines: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.uniqueMedicines) || 0)) 
      : stats.totalUniqueMedicines,
    totalStockValue: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.stockValue) || 0)) 
      : stats.totalStockValue,
    shortExpiryCount: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.shortExpiry) || 0)) 
      : dynamicShortExpiryCount,
    lowStockCount: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.lowStock) || 0)) 
      : dynamicLowStockCount,
    dailySell: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.dailySell) || 0)) 
      : stats.dailySell,
    dailyProfit: isOverrideEnabled 
      ? (overrideStatsToZero ? 0 : (Number(customStats.dailyProfit) || 0)) 
      : stats.dailyProfit,
  };

  const dynamicUrgentBatches = inventory.flatMap(item => {
    if (!item.batches) return [];
    return item.batches
      .filter((b: any) => {
        const expiry = new Date(b.expiryDate);
        const now = new Date();
        const alertDate = new Date();
        alertDate.setMonth(now.getMonth() + expiryAlertMonths);
        return expiry <= alertDate;
      })
      .map((b: any) => ({
        id: b.id || b._id,
        medicineName: item.name,
        batchNumber: b.batchNumber,
        expiryDate: new Date(b.expiryDate)
      }));
  });

  const dynamicLowStockAlerts = inventory
    .filter(item => {
      const totalUnits = item.totalStockUnits || 0;
      const stripsPerBox = item.stripsPerBox || 1;
      const thresholdUnits = lowStockThreshold * stripsPerBox;
      return totalUnits > 0 && totalUnits <= thresholdUnits;
    })
    .map(item => ({
      id: `ls-${item.id}`,
      medicineName: item.name,
      quantity: item.totalStockUnits || 0
    }));

  const totalAlerts = isOverrideEnabled && overrideStatsToZero 
    ? 0 
    : (dynamicUrgentBatches.length + dynamicLowStockAlerts.length);

  return (
    <div className="min-h-screen">
      <div className="print:hidden">
        <header className="bg-brand text-on-brand">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-4 py-3 [&_.btn]:px-3">
            <div className="mr-auto flex items-center gap-3">
              <Cross />
              <div>
                <h1 className="text-xl font-bold leading-tight">Farhad Medicos</h1>
                <p className="text-sm">Thana Road, Wari</p>
              </div>
            </div>
            <button onClick={() => setIsPosOpen(true)} className="btn"><ShoppingBag className="h-4 w-4" /> New sale</button>
            <button onClick={() => { setScannedBarcodeForNew(undefined); setIsAddMedicineOpen(true); }} className="btn"><PlusCircle className="h-4 w-4" /> Add medicine</button>
            <button onClick={() => setIsScanModeOpen(true)} className="btn"><ScanBarcode className="h-4 w-4" /> Scan</button>
            <button onClick={() => setIsImportDbOpen(true)} className="btn"><Database className="h-4 w-4" /> Import</button>
            <button onClick={() => setIsNotificationsOpen(true)} className="btn">
              <Bell className="h-4 w-4" /> Alerts
              {totalAlerts > 0 && <span className="tag tag-danger">{totalAlerts}</span>}
            </button>
            <button onClick={() => setIsAdminOpen(true)} className="btn">
              <Settings className="h-4 w-4" /> Admin{isOverrideEnabled && <span className="tag tag-warn">Override on</span>}
            </button>
            <button onClick={handleLogout} className="btn btn-icon" aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
          </div>
        </header>

        <main className="mx-auto max-w-7xl space-y-4 p-4">
          <StatsBanner {...displayedStats} filterMode={filterMode} onFilterChange={setFilterMode} />
          {filterMode === 'sold-today' ? (
            <SalesTable items={todaySales} />
          ) : (
            <InventoryTable items={filteredInventory} onAddBatch={(medId) => setActiveBatchModalMedId(medId)} />
          )}
        </main>
      </div>

      {isNotificationsOpen && (
        <Modal title="Alerts" description={`${totalAlerts} need attention`} onClose={() => setIsNotificationsOpen(false)}>
          {totalAlerts === 0 ? (
            <p className="hint">No expired, expiring or low-stock items.</p>
          ) : (
            <NotificationsPanel batches={dynamicUrgentBatches} lowStockAlerts={dynamicLowStockAlerts} />
          )}
        </Modal>
      )}

      {/* Modals & Sub-Screens */}
      <PointOfSale 
        isOpen={isPosOpen}
        onClose={() => setIsPosOpen(false)}
        inventory={inventory}
        posQuickCashNotes={posQuickCashNotes}
      />
      <AddMedicineModal 
        isOpen={isAddMedicineOpen} 
        onClose={() => {
          setIsAddMedicineOpen(false);
          setScannedBarcodeForNew(undefined);
        }} 
        existingCategories={categories}
        initialBarcode={scannedBarcodeForNew}
        existingMedicines={inventory}
        onSelectExistingMedicine={(medId) => {
          setIsAddMedicineOpen(false);
          setActiveBatchModalMedId(medId);
        }}
      />
      
      <AddBatchModal
        isOpen={!!activeBatchModalMedId}
        onClose={() => setActiveBatchModalMedId(null)}
        medicineId={activeBatchModalMedId || ''}
        medicineName={activeMedName}
        stripsPerBox={activeMedStripsPerBox}
      />

      <ScanModeModal
        isOpen={isScanModeOpen}
        onClose={() => setIsScanModeOpen(false)}
        onScan={handleScanBarcode}
      />
      <ImportDbModal
        isOpen={isImportDbOpen}
        onClose={() => setIsImportDbOpen(false)}
      />

      {isAdminOpen && (
        <AdminModal
          onClose={() => setIsAdminOpen(false)}
          onExport={handleExportDatabase}
          override={{ enabled: isOverrideEnabled, setEnabled: setIsOverrideEnabled, toZero: overrideStatsToZero, setToZero: setOverrideStatsToZero, stats: customStats, setStats: setCustomStats }}
          lowStockThreshold={lowStockThreshold}
          onLowStockThreshold={updateLowStockThreshold}
          expiryAlertMonths={expiryAlertMonths}
          onExpiryAlertMonths={updateExpiryAlertMonths}
          cashNotes={posQuickCashNotes}
          onCashNotes={updatePosQuickCashNotes}
        />
      )}
    </div>
  );
}
