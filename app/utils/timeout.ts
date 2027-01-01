export class TimeoutError extends Error {
  constructor(message = "Operation timed out") {
    super(message);
    this.name = "TimeoutError";
  }
}

/**
 * Reject if `promise` does not settle within `ms`. The underlying operation
 * may keep running in the background, so callers that support cancellation
 * should also pass an AbortSignal (see scan.tsx / company.ts).
 */
export const withTimeout = async <T,>(promise: PromiseLike<T>, ms: number): Promise<T> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      Promise.resolve(promise),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new TimeoutError()), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
};

export const isTimeoutError = (error: unknown): boolean =>
  error instanceof TimeoutError ||
  (error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError"));
