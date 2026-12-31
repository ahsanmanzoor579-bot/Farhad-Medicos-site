import { test } from 'node:test';
import assert from 'node:assert/strict';
import { connectToDatabase } from './mongodb.ts';

test('a failed connection is retried on the next call, not cached', async () => {
  process.env.MONGODB_URI = 'mongodb://127.0.0.1:1/?serverSelectionTimeoutMS=200';
  const cache = global as { _mongoClientPromise?: Promise<unknown> };
  await assert.rejects(connectToDatabase());
  assert.equal(cache._mongoClientPromise, undefined);
  await assert.rejects(connectToDatabase());
});
