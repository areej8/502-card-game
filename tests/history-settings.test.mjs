import assert from 'node:assert/strict';
import test from 'node:test';
import { createFirebaseHistory } from '../src/history/firebase-history.ts';
import { createHistoryService } from '../src/history/history-service.ts';
import { createHistoryStore, makeMatchRecord } from '../src/history/history-store.ts';
import { replayResult } from '../src/results/dev-scenarios.ts';
import { createPreferencesStore } from '../src/settings/preferences-store.ts';
import { memoryStorage } from '../src/storage/key-value.ts';

function finished(scenario = 'win', id = scenario, completedAt = 1_700_000_000_000) {
  return makeMatchRecord(replayResult(scenario), { id, completedAt });
}

test('only a completed human match generates a record with the engine outcome and standings', () => {
  const match = { id: 'sample', completedAt: 1_700_000_000_000 };
  assert.equal(makeMatchRecord(replayResult('protected'), match), null);
  assert.equal(makeMatchRecord(replayResult('win'), { ...match, completedAt: null }), null);
  const state = replayResult('loss');
  const record = makeMatchRecord(state, match);
  assert.equal(record.id, match.id);
  assert.equal(record.completedAt, match.completedAt);
  assert.equal(record.humanId, '0');
  assert.equal(record.score, state.players[0].total);
  assert.equal(record.winnerId, state.matchWinnerId);
  assert.equal(record.outcome, 'loss');
  assert.equal(record.playerCount, 2);
  assert.equal(record.roundCount, state.round);
  assert.equal(record.standings.length, record.playerCount);
});

test('local history persists across store instances and deduplicates overlapping writes', async () => {
  const storage = memoryStorage();
  const store = createHistoryStore(storage);
  const win = finished();
  const loss = finished('loss', 'loss', win.completedAt + 1);
  await Promise.all([store.save(win), store.save(loss), store.save(win)]);
  assert.deepEqual(await createHistoryStore(storage).list(), [loss, win]);
});

test('history keeps local records when cloud fails and retries without losing or duplicating matches', async () => {
  const local = createHistoryStore(memoryStorage());
  const remote = createHistoryStore(memoryStorage());
  const win = finished();
  let offline = true;
  const service = createHistoryService(local, {
    list: async () => { if (offline) throw new Error('Offline'); return remote.list(); },
    save: async record => { if (offline) throw new Error('Offline'); await remote.save(record); },
  });
  await assert.rejects(service.record(win), /Offline/);
  assert.deepEqual(await service.list(), { records: [win], syncFailed: true });
  offline = false;
  assert.deepEqual(await service.list(), { records: [win], syncFailed: false });
  assert.deepEqual(await remote.list(), [win]);
});

test('failed local history writes can be retried after storage recovers', async () => {
  const storage = memoryStorage();
  let failWrite = true;
  const service = createHistoryService(createHistoryStore({
    ...storage,
    async setItem(key, value) {
      if (failWrite) throw new Error('Unavailable');
      await storage.setItem(key, value);
    },
  }));
  const record = finished();
  await assert.rejects(service.record(record), /Unavailable/);
  failWrite = false;
  assert.deepEqual(await service.list(), { records: [record], syncFailed: false });
});

test('Firebase writes use a stable user-scoped document and the anonymous session survives a relaunch', async () => {
  const storage = memoryStorage();
  const record = finished();
  const config = { projectId: 'test-project', apiKey: 'test-key' };
  let signUps = 0;
  let refreshes = 0;
  let document;
  const fetcher = async (url, init) => {
    if (url.startsWith('https://identitytoolkit.googleapis.com/')) {
      signUps++;
      assert.deepEqual(JSON.parse(init.body), { returnSecureToken: true });
      return Response.json({ localId: 'player-uid', idToken: 'signed-in', refreshToken: 'saved-token', expiresIn: '3600' });
    }
    if (url.startsWith('https://securetoken.googleapis.com/')) {
      refreshes++;
      assert.match(init.body, /refresh_token=saved-token/);
      return Response.json({ user_id: 'player-uid', id_token: 'refreshed', refresh_token: 'saved-token', expires_in: '3600' });
    }
    assert.match(url, /\/documents\/users\/player-uid\/matches/);
    if (init.method === 'PATCH') {
      assert.ok(url.endsWith('/' + record.id));
      assert.equal(init.headers.Authorization, 'Bearer signed-in');
      document = JSON.parse(init.body);
      return Response.json(document);
    }
    assert.equal(init.headers.Authorization, 'Bearer refreshed');
    return Response.json({ documents: [document] });
  };
  const adapter = createFirebaseHistory(config, storage, fetcher);
  await Promise.all([adapter.save(record), adapter.save(record)]);
  assert.equal(signUps, 1);
  assert.deepEqual(await createFirebaseHistory(config, storage, fetcher).list(), [record]);
  assert.equal(refreshes, 1);
});

test('preferences round-trip and recover from a failed write', async () => {
  const storage = memoryStorage();
  let failWrite = true;
  const store = createPreferencesStore({
    ...storage,
    async setItem(key, value) {
      if (failWrite) throw new Error('Unavailable');
      await storage.setItem(key, value);
    },
  });
  await store.load();
  assert.deepEqual(store.getSnapshot().preferences, { animations: true, haptics: false });
  await store.set('animations', false);
  assert.equal(store.getSnapshot().error, true);
  failWrite = false;
  await Promise.all([store.set('haptics', true), store.set('animations', false)]);
  assert.equal(store.getSnapshot().error, false);
  const reloaded = createPreferencesStore(storage);
  await reloaded.load();
  assert.deepEqual(reloaded.getSnapshot().preferences, { animations: false, haptics: true });
});
