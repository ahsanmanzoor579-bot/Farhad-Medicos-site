// Run: node --test lib/session.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkCredentials, createToken, rateLimit, verifyToken } from './session.ts';

process.env.SESSION_SECRET = 'x'.repeat(32);

test('token verifies only for its role, before expiry, untampered', () => {
  const token = createToken('user', 60, 1000);
  assert.ok(verifyToken(token, 'user', 2000));
  assert.ok(!verifyToken(token, 'admin', 2000));
  assert.ok(!verifyToken(token, 'user', 62_000));
  assert.ok(!verifyToken(token.replace('user', 'admin'), 'admin', 2000));
  assert.ok(!verifyToken('authenticated', 'user'));
});

test('fails closed without configuration', () => {
  assert.ok(!checkCredentials('admin', 'password123', undefined, undefined));
  assert.ok(!checkCredentials({ $ne: null }, 'b', 'a', 'b'));
  assert.ok(checkCredentials('a', 'b', 'a', 'b'));
});

test('rate limit blocks after max and resets', () => {
  for (let i = 0; i < 5; i++) assert.ok(rateLimit('ip', 5, 1000, 0));
  assert.ok(!rateLimit('ip', 5, 1000, 0));
  assert.ok(rateLimit('ip', 5, 1000, 1000));
});
