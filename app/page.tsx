import { redirect } from 'next/navigation';
import { requireSession } from '@/lib/auth';
import Dashboard from '@/components/dashboard/Dashboard';
import { getDashboardData, getInventoryData, getCategories, getTodaySalesDetails } from './actions';

// Disable page static cache caching to always get real-time MongoDB data on reload
export const revalidate = 0;
export const dynamic = 'force-dynamic';

export default async function Home() {
  // outside the try below, which would swallow the redirect
  await requireSession().catch(() => redirect('/login'));

  try {
    const [stats, inventory, categories, todaySales] = await Promise.all([
      getDashboardData(),
      getInventoryData(),
      getCategories(),
      getTodaySalesDetails(),
    ]);

    return (
      <Dashboard stats={stats} inventory={inventory} categories={categories} todaySales={todaySales} />
    );
  } catch (error) {
    console.warn('MongoDB connection failed:', error);

    return (
      <main className="flex min-h-screen items-center justify-center p-4">
        <div className="panel w-full max-w-lg p-8">
          <h1 className="text-2xl font-bold">Cannot reach the database</h1>
          <p className="hint mt-2">
            Check the internet connection, that <code>MONGODB_URI</code> is set on the server, and that the MongoDB
            Atlas cluster is running. Then reload.
          </p>
        </div>
      </main>
    );
  }
}
