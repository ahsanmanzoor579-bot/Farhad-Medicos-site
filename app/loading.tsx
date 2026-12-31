import Cross from '@/components/ui/Cross';

export default function Loading() {
  return (
    <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-3">
      <Cross className="h-10 w-10 animate-pulse text-brand" />
      <p className="hint">Loading stock and sales…</p>
    </div>
  );
}
