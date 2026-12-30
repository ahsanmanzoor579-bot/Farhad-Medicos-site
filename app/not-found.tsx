import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="panel w-full max-w-md p-8">
        <h1 className="text-2xl font-bold">Page not found</h1>
        <p className="hint mt-2">This address does not exist. Stock search is on the main screen.</p>
        <Link href="/" className="btn btn-primary mt-6 w-full">Go to stock</Link>
      </div>
    </main>
  );
}
