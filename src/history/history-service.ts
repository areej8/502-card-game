import { devMatchPrefix, newestFirst, type MatchRecord } from './history-store.ts';

type HistoryAdapter = {
  list(): Promise<MatchRecord[]>;
  save(record: MatchRecord): Promise<void>;
};

type RemoteHistoryAdapter = {
  list(): Promise<MatchRecord[]>;
  save(record: MatchRecord): Promise<void | string>;
};

export type DevWriteResult =
  | { local: 'failed'; remote: 'skipped'; details: string }
  | { local: 'saved'; remote: 'unconfigured' | 'failed'; details: string }
  | { local: 'saved'; remote: 'confirmed'; path: string };

const isRegularMatch = (record: MatchRecord) => !record.id.startsWith(devMatchPrefix);
const errorDetails = (error: unknown) => error instanceof Error ? error.message : 'Unknown error.';

export function createHistoryService(local: HistoryAdapter, remote?: RemoteHistoryAdapter) {
  const pendingLocal = new Map<string, MatchRecord>();
  let refreshing: Promise<{ records: MatchRecord[]; syncFailed: boolean }> | undefined;

  async function saveLocal(record: MatchRecord) {
    pendingLocal.set(record.id, record);
    await local.save(record);
    pendingLocal.delete(record.id);
  }

  async function refresh() {
    await Promise.all([...pendingLocal.values()].map(saveLocal));
    const localRecords = (await local.list()).filter(isRegularMatch);
    if (!remote) return { records: localRecords, syncFailed: false };
    try {
      const remoteRecords = (await remote.list()).filter(isRegularMatch);
      const byId = new Map(remoteRecords.map(record => [record.id, record]));
      const writes = await Promise.allSettled(localRecords.filter(record => !byId.has(record.id)).map(record => remote.save(record)));
      for (const record of localRecords) byId.set(record.id, record);
      return {
        records: newestFirst([...byId.values()]),
        syncFailed: writes.some(write => write.status === 'rejected'),
      };
    } catch {
      return { records: localRecords, syncFailed: true };
    }
  }

  return {
    cloudConfigured: !!remote,
    async record(record: MatchRecord) {
      await saveLocal(record);
      await remote?.save(record);
    },
    async recordDevTest(record: MatchRecord): Promise<DevWriteResult> {
      if (isRegularMatch(record)) throw new Error('Development test ID required.');
      try {
        await local.save(record);
      } catch (error) {
        return { local: 'failed', remote: 'skipped', details: errorDetails(error) };
      }
      if (!remote) {
        return {
          local: 'saved', remote: 'unconfigured',
          details: 'Set EXPO_PUBLIC_FIREBASE_PROJECT_ID and EXPO_PUBLIC_FIREBASE_API_KEY, then restart Expo.',
        };
      }
      try {
        const path = await remote.save(record);
        if (!path) throw new Error('Firebase did not return a document path.');
        return { local: 'saved', remote: 'confirmed', path };
      } catch (error) {
        return { local: 'saved', remote: 'failed', details: errorDetails(error) };
      }
    },
    list() {
      refreshing ??= refresh().finally(() => { refreshing = undefined; });
      return refreshing;
    },
  };
}
