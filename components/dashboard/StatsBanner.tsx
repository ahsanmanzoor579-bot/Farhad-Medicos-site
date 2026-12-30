type StatsBannerProps = {
  totalUniqueMedicines: number;
  totalStockValue: number;
  shortExpiryCount: number;
  lowStockCount: number;
  dailySell: number;
  dailyProfit: number;
  filterMode: string;
  onFilterChange: (mode: string) => void;
};

const rupees = (n: number) => `Rs. ${n.toLocaleString('en-PK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** One ledger strip: today's money first, then stock. Each figure filters the table below. */
export default function StatsBanner(props: StatsBannerProps) {
  const figures = [
    { label: 'Sold today', value: rupees(props.dailySell), mode: 'sold-today', tone: '' },
    { label: 'Profit today', value: rupees(props.dailyProfit), mode: 'sold-today', tone: 'text-brand' },
    { label: 'Stock value', value: rupees(props.totalStockValue), mode: 'total-stock', tone: '' },
    { label: 'Medicines', value: props.totalUniqueMedicines.toLocaleString(), mode: 'all', tone: '' },
    { label: 'Expiring soon', value: props.shortExpiryCount, mode: 'short-expiry', tone: props.shortExpiryCount ? 'text-warn' : '' },
    { label: 'Low stock', value: props.lowStockCount, mode: 'low-stock', tone: props.lowStockCount ? 'text-danger' : '' },
  ];

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3 xl:grid-cols-6">
      {figures.map(f => {
        const active = props.filterMode === f.mode;
        return (
          <button
            key={f.label}
            onClick={() => props.onFilterChange(f.mode)}
            aria-pressed={active}
            className={`border-b-4 p-4 text-left ${active ? 'border-b-brand bg-brand-soft' : 'border-b-transparent bg-paper hover:bg-brand-soft'}`}
          >
            <span className="hint block">{f.label}</span>
            <span className={`mt-1 block whitespace-nowrap text-lg font-bold sm:text-2xl ${f.tone}`}>{f.value}</span>
          </button>
        );
      })}
    </div>
  );
}
