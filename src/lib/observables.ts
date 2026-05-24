import "@logseq/libs";
import { Observable, Subject, debounceTime, merge } from "rxjs";

declare const logseq: any;

/**
 * Lazy-initialised stream that fires on every DB mutation, debounced 500 ms.
 * Subscribers receive `void`; consumers should pull fresh data when they fire.
 */
let _change$: Observable<void> | null = null;

export function changeStream(): Observable<void> {
  if (_change$) return _change$;
  const subject = new Subject<void>();
  try {
    logseq?.DB?.onChanged?.(() => subject.next());
  } catch (err) {
    console.warn("[todo-db] DB.onChanged subscription failed:", err);
  }
  _change$ = subject.pipe(debounceTime(500));
  return _change$;
}

/**
 * Combine the DB-change stream with a wall-clock poller so render loops still
 * advance even if a backend mutation slips past `onChanged`.
 */
export function changeOrTickStream(intervalMs = 5000): Observable<void> {
  return merge(
    changeStream(),
    new Observable<void>((sub) => {
      const id = setInterval(() => sub.next(), intervalMs);
      return () => clearInterval(id);
    }),
  );
}
