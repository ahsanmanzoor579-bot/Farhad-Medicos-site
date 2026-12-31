'use client';

import { useState } from 'react';
import Modal from '../ui/Modal';
import { clearAllSystemData, clearStockAndSalesData, unlockAdmin } from '@/app/actions';

type CustomStats = {
  uniqueMedicines: string;
  shortExpiry: string;
  lowStock: string;
  stockValue: string;
  dailySell: string;
  dailyProfit: string;
};

const STAT_LABELS: Record<keyof CustomStats, string> = {
  uniqueMedicines: 'Medicines',
  shortExpiry: 'Expiring soon',
  lowStock: 'Low stock',
  stockValue: 'Stock value (Rs.)',
  dailySell: 'Sold today (Rs.)',
  dailyProfit: 'Profit today (Rs.)',
};

export default function AdminModal({
  onClose,
  onExport,
  override,
  lowStockThreshold,
  onLowStockThreshold,
  expiryAlertMonths,
  onExpiryAlertMonths,
  cashNotes,
  onCashNotes,
}: {
  onClose: () => void;
  onExport: () => void;
  override: {
    enabled: boolean;
    setEnabled: (v: boolean) => void;
    toZero: boolean;
    setToZero: (v: boolean) => void;
    stats: CustomStats;
    setStats: (v: CustomStats) => void;
  };
  lowStockThreshold: number;
  onLowStockThreshold: (v: number) => void;
  expiryAlertMonths: number;
  onExpiryAlertMonths: (v: number) => void;
  cashNotes: string[];
  onCashNotes: (v: string[]) => void;
}) {
  // Unlocked state is only for the view; every wipe re-checks the admin cookie on the server.
  const [unlocked, setUnlocked] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const unlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const result = await unlockAdmin(username, password);
    setPassword('');
    if (result.ok) setUnlocked(true);
    else setError(result.error || 'Access denied.');
  };

  const wipe = async (question: string, action: () => Promise<void>) => {
    if (!confirm(question)) return;
    try {
      await action();
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert('Nothing was confirmed deleted. Unlock Admin again and retry.');
    }
  };

  if (!unlocked) {
    return (
      <Modal title="Admin" description="Settings, backup and data reset" onClose={onClose}>
        <form onSubmit={unlock} className="space-y-3">
          {error && <p role="alert" className="note tag-danger">{error}</p>}
          <label className="block"><span className="label">Admin username</span><input className="field" autoComplete="off" value={username} onChange={e => setUsername(e.target.value)} required data-autofocus /></label>
          <label className="block"><span className="label">Admin password</span><input className="field" type="password" value={password} onChange={e => setPassword(e.target.value)} required /></label>
          <button type="submit" className="btn btn-primary w-full">Unlock</button>
        </form>
      </Modal>
    );
  }

  return (
    <Modal title="Admin" description="Stays unlocked for 15 minutes" onClose={onClose}>
      <div className="space-y-6">
        <section className="space-y-3">
          <h3 className="font-bold">Alerts and sales</h3>
          <label className="block">
            <span className="label">Low stock at {lowStockThreshold} box(es)</span>
            <input type="range" min="1" max="20" value={lowStockThreshold} onChange={e => onLowStockThreshold(Number(e.target.value))} className="w-full accent-brand" />
          </label>
          <label className="block">
            <span className="label">Warn {expiryAlertMonths} month(s) before expiry</span>
            <input type="range" min="1" max="24" value={expiryAlertMonths} onChange={e => onExpiryAlertMonths(Number(e.target.value))} className="w-full accent-brand" />
          </label>
          <label className="block">
            <span className="label">Quick cash notes, comma separated</span>
            <input
              className="field"
              defaultValue={cashNotes.join(', ')}
              onBlur={e => onCashNotes(e.target.value.split(',').map(s => s.trim()).filter(s => s && !isNaN(Number(s))))}
            />
          </label>
        </section>

        <section className="space-y-3">
          <h3 className="font-bold">Screen figures</h3>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={override.enabled} onChange={e => override.setEnabled(e.target.checked)} />
            Show typed figures instead of real ones
          </label>
          {override.enabled && (
            <>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={override.toZero} onChange={e => override.setToZero(e.target.checked)} />
                Show zero everywhere
              </label>
              {!override.toZero && (
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(STAT_LABELS) as (keyof CustomStats)[]).map(key => (
                    <label key={key}>
                      <span className="label">{STAT_LABELS[key]}</span>
                      <input className="field" type="number" value={override.stats[key]} onChange={e => override.setStats({ ...override.stats, [key]: e.target.value })} />
                    </label>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="font-bold">Backup</h3>
          <p className="hint">Downloads medicines and batches as a JSON file. Sales history is not included.</p>
          <button onClick={onExport} className="btn w-full">Download backup</button>
        </section>

        <section className="space-y-2 rounded-md border border-danger p-3">
          <h3 className="font-bold text-danger">Delete data</h3>
          <p className="hint">Cannot be undone. Download a backup first.</p>
          <button
            onClick={() => wipe('Delete ALL stock batches and sales? The medicine list stays. This cannot be undone.', clearStockAndSalesData)}
            className="btn btn-danger w-full"
          >
            Delete stock and sales
          </button>
          <button
            onClick={() => wipe('Delete ALL medicines, batches, sales and categories? This cannot be undone.', clearAllSystemData)}
            className="btn btn-danger w-full"
          >
            Delete everything
          </button>
        </section>
      </div>
    </Modal>
  );
}
