'use client';

export default function SalesTable({ items }: { items: any[] }) {
  if (items.length === 0) {
    return (
      <div className="panel p-10 text-center">
        <h2 className="text-lg font-bold">No sales yet today</h2>
        <p className="hint mt-1">Use New sale to record the first one.</p>
      </div>
    );
  }

  return (
    <div className="panel overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Medicine</th>
            <th>Batch</th>
            <th>Quantity</th>
            <th className="text-right">Unit price</th>
            <th className="text-right">Sold for</th>
            <th className="text-right">Profit</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, idx) => (
            <tr key={`${item.id}-${idx}`}>
              <td className="whitespace-nowrap">{new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</td>
              <td>
                <span className="block font-bold">{item.medicineName}</span>
                <span className="hint">{item.genericFormula}</span>
              </td>
              <td>{item.batchNumber}</td>
              <td>{item.displayQuantity || item.quantity}</td>
              <td className="text-right">Rs. {(item.unitPrice || item.salePrice).toFixed(2)}</td>
              <td className="text-right font-bold">Rs. {item.revenue.toFixed(2)}</td>
              <td className="text-right font-bold text-brand">Rs. {item.profit.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
