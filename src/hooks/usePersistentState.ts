import { useCallback, useEffect, useRef, useState } from 'react';
import { storage, updateStored } from '../core/storage';

type Updater<T> = T | ((previous: T) => T);

/**
 * useState backed by the shared extension storage. Values load asynchronously
 * (`loaded` flips to true), follow changes made by other contexts (background worker,
 * content script, another dashboard tab) and every update is a read-modify-write
 * against the freshest stored value.
 */
export function usePersistentState<T>(
  key: string,
  fallback: T
): [T, (update: Updater<T>) => void, boolean] {
  const fallbackRef = useRef(fallback);
  const [value, setValue] = useState<T>(fallback);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let alive = true;
    storage.get<T>(key).then((stored) => {
      if (!alive) return;
      if (stored !== undefined) setValue(stored);
      setLoaded(true);
    });
    const unsubscribe = storage.subscribe<T>(key, (next) => {
      if (alive) setValue(next === undefined ? fallbackRef.current : next);
    });
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [key]);

  const update = useCallback(
    (next: Updater<T>) => {
      const apply = (current: T): T =>
        typeof next === 'function' ? (next as (previous: T) => T)(current) : next;
      // Optimistic local update, then persist from the freshest stored value.
      setValue((current) => apply(current));
      void updateStored<T>(key, fallbackRef.current, apply).then((saved) => setValue(saved));
    },
    [key]
  );

  return [value, update, loaded];
}
