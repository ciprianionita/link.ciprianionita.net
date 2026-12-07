import type { RedisClient } from "@/lib/redis";

type ZEntry = { score: number; member: string };

/** In-memory implementation of RedisClient for tests. */
export class FakeRedis implements RedisClient {
  readonly strings = new Map<string, string>();
  readonly hashes = new Map<string, Map<string, string>>();
  readonly zsets = new Map<string, ZEntry[]>();

  /** All keys currently stored (any type). */
  keys(): string[] {
    return [...this.strings.keys(), ...this.hashes.keys(), ...this.zsets.keys()].sort();
  }

  async get(key: string): Promise<unknown> {
    return this.strings.get(key) ?? null;
  }

  async incr(key: string): Promise<number> {
    const next = Number(this.strings.get(key) ?? 0) + 1;
    this.strings.set(key, String(next));
    return next;
  }

  async hget(key: string, field: string): Promise<unknown> {
    return this.hashes.get(key)?.get(field) ?? null;
  }

  async hgetall(key: string): Promise<Record<string, unknown> | null> {
    const h = this.hashes.get(key);
    return h && h.size > 0 ? Object.fromEntries(h) : null;
  }

  async hset(key: string, fields: Record<string, string>): Promise<number> {
    const h = this.hashes.get(key) ?? new Map<string, string>();
    let added = 0;
    for (const [f, v] of Object.entries(fields)) {
      if (!h.has(f)) added++;
      h.set(f, v);
    }
    this.hashes.set(key, h);
    return added;
  }

  async hsetnx(key: string, field: string, value: string): Promise<number> {
    if (this.hashes.get(key)?.has(field)) return 0;
    await this.hset(key, { [field]: value });
    return 1;
  }

  async hincrby(key: string, field: string, increment: number): Promise<number> {
    const h = this.hashes.get(key) ?? new Map<string, string>();
    const next = Number(h.get(field) ?? 0) + increment;
    h.set(field, String(next));
    this.hashes.set(key, h);
    return next;
  }

  async del(...keys: string[]): Promise<number> {
    let n = 0;
    for (const k of keys) {
      const removed = [this.strings.delete(k), this.hashes.delete(k), this.zsets.delete(k)];
      if (removed.some(Boolean)) n++;
    }
    return n;
  }

  async exists(...keys: string[]): Promise<number> {
    return keys.filter(
      (k) => this.strings.has(k) || this.hashes.has(k) || this.zsets.has(k),
    ).length;
  }

  async zadd(key: string, entry: ZEntry): Promise<number | null> {
    const z = (this.zsets.get(key) ?? []).slice();
    const i = z.findIndex((e) => e.member === entry.member);
    if (i >= 0) z[i] = { ...entry };
    else z.push({ ...entry });
    this.zsets.set(key, z);
    return i >= 0 ? 0 : 1;
  }

  async zrange(
    key: string,
    start: number,
    stop: number,
    opts?: { rev?: boolean },
  ): Promise<unknown[]> {
    const sorted = (this.zsets.get(key) ?? [])
      .slice()
      .sort((a, b) => a.score - b.score || (a.member < b.member ? -1 : 1));
    if (opts?.rev) sorted.reverse();
    const end = stop < 0 ? sorted.length + stop + 1 : stop + 1;
    return sorted.slice(start, end).map((e) => e.member);
  }

  async zrem(key: string, ...members: string[]): Promise<number> {
    const z = this.zsets.get(key) ?? [];
    const kept = z.filter((e) => !members.includes(e.member));
    if (kept.length === 0) this.zsets.delete(key);
    else this.zsets.set(key, kept);
    return z.length - kept.length;
  }
}
