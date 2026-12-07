import { Redis } from "@upstash/redis";

/** Only the Redis commands used by lib/links.ts and lib/stats.ts. */
export interface RedisClient {
  get(key: string): Promise<unknown>;
  incr(key: string): Promise<number>;
  hget(key: string, field: string): Promise<unknown>;
  hgetall(key: string): Promise<Record<string, unknown> | null>;
  hset(key: string, fields: Record<string, string>): Promise<number>;
  hsetnx(key: string, field: string, value: string): Promise<number>;
  hincrby(key: string, field: string, increment: number): Promise<number>;
  del(...keys: string[]): Promise<number>;
  exists(...keys: string[]): Promise<number>;
  zadd(key: string, entry: { score: number; member: string }): Promise<number | null>;
  zrange(key: string, start: number, stop: number, opts?: { rev?: boolean }): Promise<unknown[]>;
  zrem(key: string, ...members: string[]): Promise<number>;
}

let client: RedisClient | undefined;

/** Lazily created so importing this module never throws when env vars are missing. */
export function getRedis(): RedisClient {
  client ??= Redis.fromEnv();
  return client;
}
