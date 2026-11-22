import assert from 'node:assert/strict';
import { access } from 'node:fs/promises';
import test from 'node:test';
import { applyAction } from '../src/game/index.ts';
import { createHistoryStore, makeMatchRecord } from '../src/history/history-store.ts';
import { gameplayRedirect, routes } from '../src/navigation/routes.ts';
import { nextRoundAccepted } from '../src/results/result-model.ts';
import { memoryStorage } from '../src/storage/key-value.ts';
import { replayResult } from './fixtures/result-scenarios.ts';

test('every registered destination has an Expo Router screen', async () => {
  await Promise.all(Object.values(routes).map(path =>
    access(new URL(`../src/app${path === '/' ? '/index' : path}.tsx`, import.meta.url))));
});

test('gameplay hands off completed rounds and matches, and replay preserves completed history', async () => {
  const round = replayResult('hearts');
  assert.equal(gameplayRedirect(), routes.Home);
  assert.equal(gameplayRedirect('choose-suit'), null);
  assert.equal(gameplayRedirect(round.phase), routes.RoundResults);

  const next = applyAction(round, { type: 'START_NEXT_ROUND', revision: round.revision });
  assert.equal(nextRoundAccepted(next, round.revision, round.round), true);
  assert.equal(gameplayRedirect(next.state.phase), null);

  const finished = replayResult('loss');
  assert.equal(gameplayRedirect(finished.phase), routes.GameOver);
  const identity = { id: 'integration-match', completedAt: 1_700_000_000_000 };
  const record = makeMatchRecord(finished, identity);
  assert.equal(record.winnerId, finished.matchWinnerId);
  const storage = memoryStorage();
  await createHistoryStore(storage).save(record);

  const replay = applyAction(finished, {
    type: 'RESTART_GAME', revision: finished.revision,
    players: finished.players.map(({ id, name, kind }) => ({ id, name, kind })), seed: 11,
  });
  assert.equal(replay.ok, true);
  assert.equal(gameplayRedirect(replay.state.phase), null);
  assert.equal(replay.state.round, 1);
  assert.ok(replay.state.players.every(player => player.total === 0 && !player.eliminated));
  assert.equal(makeMatchRecord(replay.state, identity), null);
  assert.deepEqual(await createHistoryStore(storage).list(), [record]);
});
