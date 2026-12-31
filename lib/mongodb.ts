import { MongoClient, type Db } from 'mongodb';

// Kept on `global` so dev hot reloads reuse the connection.
const cache = global as typeof globalThis & { _mongoClientPromise?: Promise<MongoClient> };

export async function connectToDatabase(): Promise<{ client: MongoClient; db: Db }> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Please add your MONGODB_URI environment variable to your .env file');

  // A failed connect must not stay cached, or the app stays down until a restart.
  cache._mongoClientPromise ??= new MongoClient(uri).connect().catch((error) => {
    cache._mongoClientPromise = undefined;
    throw error;
  });
  const client = await cache._mongoClientPromise;
  return { client, db: client.db() };
}
