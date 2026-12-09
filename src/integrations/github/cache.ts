import { failure, type ReadOptions, type Result } from "./model";
export const FRESH_MS = 5 * 60_000;
interface Flight<T> {
  controller: AbortController;
  readers: number;
  promise: Promise<Result<T>>;
}
export class ResourceCache<T> {
  private values = new Map<string, Result<T>>();
  private flights = new Map<string, Flight<T>>();
  constructor(private now: () => number) {}
  read(
    key: string,
    load: (signal: AbortSignal) => Promise<T>,
    { signal, force }: ReadOptions,
  ): Promise<Result<T>> {
    if (signal.aborted) return Promise.reject(signal.reason);
    const saved = this.values.get(key);
    if (!force && saved && this.now() - saved.time < FRESH_MS && !saved.warning)
      return Promise.resolve({ ...saved, cached: true });
    let flight = this.flights.get(key);
    if (!flight || flight.controller.signal.aborted) {
      const controller = new AbortController();
      const promise = Promise.resolve()
        .then(async () => {
          controller.signal.throwIfAborted();
          const value = await load(controller.signal);
          controller.signal.throwIfAborted();
          const result = { value, time: this.now(), cached: false };
          this.values.set(key, result);
          return result;
        })
        .catch((error) => {
          if (controller.signal.aborted) throw error;
          if (!saved) throw failure(error);
          const result = { ...saved, cached: true, warning: failure(error) };
          this.values.set(key, result);
          return result;
        })
        .finally(() => {
          if (this.flights.get(key)?.controller === controller)
            this.flights.delete(key);
        });
      flight = { controller, promise, readers: 0 };
      this.flights.set(key, flight);
    }
    return this.join(flight, signal);
  }
  private join(flight: Flight<T>, signal: AbortSignal) {
    flight.readers++;
    return new Promise<Result<T>>((resolve, reject) => {
      const cancel = () => {
        if (--flight.readers === 0) flight.controller.abort();
        reject(signal.reason);
      };
      signal.addEventListener("abort", cancel, { once: true });
      flight.promise.then(resolve, reject).finally(() => {
        signal.removeEventListener("abort", cancel);
        if (!signal.aborted) flight.readers--;
      });
    });
  }
}
