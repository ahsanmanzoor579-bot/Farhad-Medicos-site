import { connectToDatabase } from '@/lib/mongodb';

// Called daily by the cron in vercel.json: an idle free Atlas cluster gets paused.
export async function GET() {
  try {
    const { db } = await connectToDatabase();
    await db.command({ ping: 1 });
    return Response.json({ ok: true });
  } catch (error) {
    console.error('Database health check failed:', error);
    return Response.json({ ok: false }, { status: 503 });
  }
}
