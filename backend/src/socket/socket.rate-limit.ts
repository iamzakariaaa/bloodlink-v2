import {
  SlidingWindowRateLimiter,
} from "../utils/SlidingWindowRateLimiter.js";

// 10 SEND ATTEMPTS PER 10 SECONDS
export const messageSendLimiter =
  new SlidingWindowRateLimiter(
    10,
    10_000
  );

// 20 READ REQUESTS PER 10 SECONDS
export const messageReadLimiter =
  new SlidingWindowRateLimiter(
    20,
    10_000
  );

// 15 ROOM JOINS PER 10 SECONDS
export const conversationJoinLimiter =
  new SlidingWindowRateLimiter(
    15,
    10_000
  );

// PERIODICALLY REMOVE INACTIVE USER QUEUES
const cleanupTimer = setInterval(() => {
  messageSendLimiter.cleanup();

  messageReadLimiter.cleanup();

  conversationJoinLimiter.cleanup();
}, 60_000);

// ALLOW NODE TO EXIT NORMALLY
cleanupTimer.unref();