import { differenceInDays, format } from 'date-fns';

type BatchAlert = {
  id: string;
  medicineName: string;
  batchNumber: string;
  expiryDate: Date;
};

type LowStockAlert = {
  id: string;
  medicineName: string;
  quantity: number;
};

export default function NotificationsPanel({ batches, lowStockAlerts = [] }: { batches: BatchAlert[], lowStockAlerts?: LowStockAlert[] }) {
  const now = new Date();
  const alerts = batches
    .map(batch => ({ ...batch, daysRemaining: differenceInDays(batch.expiryDate, now) }))
    .sort((a, b) => a.daysRemaining - b.daysRemaining);

  return (
    <ul className="space-y-2">
      {alerts.map(alert => {
        const isExpired = alert.expiryDate <= now;
        return (
          <li key={alert.id} className={`rounded-md border-l-4 px-3 py-2 ${isExpired ? 'border-danger bg-danger-soft' : 'border-warn bg-warn-soft'}`}>
            <p className="font-bold">{alert.medicineName}</p>
            <p className="text-sm">
              Batch {alert.batchNumber} {isExpired ? 'expired on' : `expires in ${alert.daysRemaining} days, on`}{' '}
              {format(alert.expiryDate, 'dd MMM yyyy')}
            </p>
          </li>
        );
      })}
      {lowStockAlerts.map(alert => (
        <li key={alert.id} className="rounded-md border-l-4 border-danger bg-paper px-3 py-2">
          <p className="font-bold">{alert.medicineName}</p>
          <p className="text-sm">Only {alert.quantity} strip{alert.quantity === 1 ? '' : 's'} left. Reorder.</p>
        </li>
      ))}
    </ul>
  );
}
