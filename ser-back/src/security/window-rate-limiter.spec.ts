import { describe, expect, it } from 'vitest';
import { WindowRateLimiter } from './window-rate-limiter.js';

describe('WindowRateLimiter', () => {
  it('allows the configured limit and rejects further attempts in the same window', () => {
    const limiter = new WindowRateLimiter(2, 1000);
    expect(limiter.consume('ip', 10)).toBe(true);
    expect(limiter.consume('ip', 11)).toBe(true);
    expect(limiter.consume('ip', 12)).toBe(false);
  });

  it('starts a fresh window after expiry and separates keys', () => {
    const limiter = new WindowRateLimiter(1, 1000);
    expect(limiter.consume('ip-a', 10)).toBe(true);
    expect(limiter.consume('ip-b', 10)).toBe(true);
    expect(limiter.consume('ip-a', 1010)).toBe(true);
  });
});
