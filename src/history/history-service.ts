import { newestFirst, type MatchRecord } from './history-store.ts';

type HistoryAdapter = {
  list(): Promise<MatchRecord[]>;
  save(record: MatchRecord): Promise<void>;
};

// Existing installations may still contain records from the retired test control.
const isRegularMatch = (record: MatchRecord) => !record.id.startsWith('dev-test-');

export function createHistoryService(local: HistoryAdapter, remote?: HistoryAdapter) {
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
    list() {
      refreshing ??= refresh().finally(() => { refreshing = undefined; });
      return refreshing;
    },
  };
}
