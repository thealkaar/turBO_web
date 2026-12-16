import { afterEach, describe, expect, it } from 'vitest';
import { createStore } from '../db/store.js';

const originalDatabaseUrl = process.env.DATABASE_URL;
const originalNodeEnv = process.env.NODE_ENV;

afterEach(() => {
  if (originalDatabaseUrl === undefined) delete process.env.DATABASE_URL;
  else process.env.DATABASE_URL = originalDatabaseUrl;

  if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = originalNodeEnv;
});

describe('production store configuration', () => {
  it('requires a database URL instead of creating local JSON storage', async () => {
    delete process.env.DATABASE_URL;
    process.env.NODE_ENV = 'production';

    await expect(createStore()).rejects.toThrow('DATABASE_URL must be configured in production.');
  });

  it('does not fall back to local JSON when PostgreSQL is unavailable', async () => {
    process.env.NODE_ENV = 'production';
    process.env.DATABASE_URL = 'postgresql://test:test@127.0.0.1:1/alkaar';

    await expect(createStore()).rejects.toThrow();
  });
});
