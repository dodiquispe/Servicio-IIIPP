/** Fixed-window request limiter for public enumeration endpoints. */
export class WindowRateLimiter {
  private readonly buckets = new Map<string, { count: number; resetAt: number }>();

  constructor(private readonly limit: number, private readonly windowMs: number) {}

  /** Returns false after the caller exceeds the configured window limit. */
  consume(key: string, now = Date.now()): boolean {
    let bucket = this.buckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + this.windowMs };
      this.buckets.set(key, bucket);
    }
    if (bucket.count >= this.limit) return false;
    bucket.count += 1;
    if (this.buckets.size > 10_000) {
      for (const [storedKey, value] of this.buckets) if (value.resetAt <= now) this.buckets.delete(storedKey);
    }
    return true;
  }
}
