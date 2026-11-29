import type { KeyValueStorage } from '../storage/key-value.ts';

export type Preferences = Readonly<{ animations: boolean; haptics: boolean }>;
const defaults: Preferences = { animations: true, haptics: false };

export function createPreferencesStore(storage: KeyValueStorage) {
  const key = '502.preferences.v1';
  const listeners = new Set<() => void>();
  let snapshot = { preferences: defaults, ready: false, error: false };
  let writes = Promise.resolve();
  let loading: Promise<void> | undefined;

  function publish(next: typeof snapshot) {
    snapshot = next;
    for (const listener of listeners) listener();
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    load() {
      if (snapshot.ready) return Promise.resolve();
      loading ??= storage.getItem(key).then(raw => {
        const stored = raw ? JSON.parse(raw) : {};
        const preferences = {
          animations: typeof stored?.animations === 'boolean' ? stored.animations : defaults.animations,
          haptics: typeof stored?.haptics === 'boolean' ? stored.haptics : defaults.haptics,
        };
        publish({ preferences, ready: true, error: false });
      }).catch(() => {
        publish({ ...snapshot, ready: false, error: true });
      }).finally(() => { loading = undefined; });
      return loading;
    },
    set<K extends keyof Preferences>(name: K, value: Preferences[K]) {
      if (!snapshot.ready) return Promise.resolve();
      const preferences = { ...snapshot.preferences, [name]: value };
      publish({ preferences, ready: true, error: false });
      const write = writes.then(() => storage.setItem(key, JSON.stringify(preferences)));
      writes = write.catch(() => {
        if (snapshot.preferences === preferences) publish({ ...snapshot, error: true });
      });
      return writes;
    },
  };
}
