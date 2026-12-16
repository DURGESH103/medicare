/**
 * Sends changes to the API one at a time, in order. The screen updates straight
 * away; the server's answer is applied once nothing else is waiting, so quick
 * taps never make a number jump back.
 */
export function createSyncQueue<T>({
  apply,
  reload,
  onError,
}: {
  apply: (result: T) => void;
  reload: () => Promise<T>;
  onError: (error: unknown) => void;
}) {
  let tail = Promise.resolve();
  let waiting = 0;
  let failed = false;

  return {
    push(task: () => Promise<T | undefined>) {
      waiting += 1;
      tail = tail.then(async () => {
        let result: T | undefined;
        try {
          result = await task();
        } catch (error) {
          failed = true;
          onError(error);
        }
        waiting -= 1;
        if (waiting > 0) return;
        if (failed) {
          // Put back what the server really has.
          failed = false;
          result = await reload().catch(() => undefined);
        }
        if (result !== undefined && waiting === 0) apply(result);
      });
      return tail;
    },
    /** Resolves when every change so far has been sent. */
    settled: () => tail,
  };
}
