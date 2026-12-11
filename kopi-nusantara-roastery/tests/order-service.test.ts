import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SIMULATED_SUBMIT_DELAY_MS,
  submitOrder,
} from '../src/lib/order-service';
import { createEmptyOrderValues } from '../src/lib/validation';

describe('submitOrder', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('menyelesaikan simulasi setelah 600 ms', async () => {
    vi.useFakeTimers();
    let settled = false;
    const request = submitOrder(createEmptyOrderValues()).then(() => {
      settled = true;
    });

    await vi.advanceTimersByTimeAsync(SIMULATED_SUBMIT_DELAY_MS - 1);
    expect(settled).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await expect(request).resolves.toBeUndefined();
    expect(settled).toBe(true);
  });
});
