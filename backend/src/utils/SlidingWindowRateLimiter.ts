import { performance } from "node:perf_hooks";

interface RequestQueue {
  timestamps: number[];
  head: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export class SlidingWindowRateLimiter {
  private readonly queues =
    new Map<string, RequestQueue>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs: number,
    private readonly clock: () => number =
      () => performance.now()
  ) {
    if (
      !Number.isInteger(maxRequests) ||
      maxRequests <= 0 ||
      !Number.isFinite(windowMs) ||
      windowMs <= 0
    ) {
      throw new Error(
        "Invalid rate limiter configuration"
      );
    }
  }

  // REMOVE EXPIRED REQUESTS
  private prune(
    queue: RequestQueue,
    now: number
  ): void {
    const cutoff = now - this.windowMs;

    while (
      queue.head < queue.timestamps.length &&
      queue.timestamps[queue.head]! <= cutoff
    ) {
      queue.head++;
    }

    // COMPACT THE ARRAY WHEN NECESSARY
    if (
      queue.head > 0 &&
      queue.head * 2 >= queue.timestamps.length
    ) {
      queue.timestamps =
        queue.timestamps.slice(queue.head);

      queue.head = 0;
    }
  }

  // CHECK AND RECORD A REQUEST
  consume(key: string): RateLimitResult {
    const now = this.clock();

    let queue = this.queues.get(key);

    if (!queue) {
      queue = {
        timestamps: [],
        head: 0,
      };

      this.queues.set(key, queue);
    }

    // STEP 1: REMOVE EXPIRED REQUESTS
    this.prune(queue, now);

    // STEP 2: COUNT ACTIVE REQUESTS
    const activeCount =
      queue.timestamps.length - queue.head;

    // STEP 3: REJECT IF LIMIT IS REACHED
    if (activeCount >= this.maxRequests) {
      const oldestTimestamp =
        queue.timestamps[queue.head]!;

      const retryAfterMs = Math.max(
        0,
        Math.ceil(
          oldestTimestamp +
            this.windowMs -
            now
        )
      );

      return {
        allowed: false,
        remaining: 0,
        retryAfterMs,
      };
    }

    // STEP 4: RECORD THE NEW REQUEST
    queue.timestamps.push(now);

    return {
      allowed: true,

      remaining:
        this.maxRequests - activeCount - 1,

      retryAfterMs: 0,
    };
  }

  // REMOVE EXPIRED AND INACTIVE USER QUEUES
  cleanup(): void {
    const now = this.clock();

    for (const [key, queue] of this.queues) {
      this.prune(queue, now);

      if (
        queue.head === queue.timestamps.length
      ) {
        this.queues.delete(key);
      }
    }
  }

  // USEFUL FOR MONITORING AND TESTING
  get trackedUsers(): number {
    return this.queues.size;
  }
}