'use client';

import { useEffect } from 'react';

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Next.js Caught Error:', error);
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="panel w-full max-w-md p-8">
        <h2 className="text-2xl font-bold">This page did not load</h2>
        <p className="hint mt-2">Check the internet connection, then try again. Saved records are not affected.</p>
        {error.digest && <p className="hint mt-2">Error reference: {error.digest}</p>}
        <button onClick={() => reset()} className="btn btn-primary mt-6 w-full">Try again</button>
      </div>
    </main>
  );
}
