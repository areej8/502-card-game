import assert from 'node:assert/strict';
import test from 'node:test';
import { replayResult } from '../src/results/dev-scenarios.ts';
import { applyAction } from '../src/game/index.ts';
import { matchResults, nextRoundAccepted, roundResults, scoreProgress } from '../src/results/result-model.ts';

test('two-player empty-hand finish scores zero for the winner', () => {
  const state = replayResult('emptyHand');
  assert.equal(state.round, 2);
  assert.equal(state.players.length, 2);
  assert.equal(state.phase, 'round-over');
  assert.notEqual(state.discardPile.at(-1).id, '7-hearts');
  assert.equal(state.roundResult.scores.find(score => score.playerId === state.roundResult.winnerId).points, 0);
});

test('7 of Hearts finish retains actual winner points', () => {
  const state = replayResult('hearts');
  assert.equal(state.discardPile.at(-1).id, '7-hearts');
  assert.equal(state.roundResult.scores.find(score => score.playerId === state.roundResult.winnerId).points, 95);
});

test('six-player preview includes protection and a new elimination', () => {
  const state = replayResult('protected');
  assert.equal(state.players.length, 6);
  assert.equal(state.phase, 'round-over');
  const winner = state.roundResult.scores.find(score => score.playerId === state.roundResult.winnerId);
  assert.equal(winner.total, 590);
  assert.equal(winner.eliminated, false);
  assert.ok(state.roundResult.scores.some(score => score.eliminated));
  assert.deepEqual(state, replayResult('protected'));
});

test('terminal previews include both human outcomes', () => {
  for (const [scenario, didWin] of [['win', true], ['loss', false]]) {
    const state = replayResult(scenario);
    assert.equal(state.phase, 'match-over');
    assert.ok(state.matchWinnerId);
    assert.equal(state.matchWinnerId === state.players.find(player => player.kind === 'human').id, didWin);
  }
});

test('round display preserves nonzero points, protection, elimination and capped progress', () => {
  const results = roundResults(replayResult('protected'));
  assert.equal(results.round, 6);
  assert.equal(results.winner.roundPoints, 115);
  assert.equal(results.winner.protected, true);
  assert.equal(scoreProgress(results.winner.total), 1);
  assert.equal(scoreProgress(400), 400 / 502);
  assert.equal(results.players.filter(player => player.newlyEliminated).length, 1);
});

test('navigation requires an accepted next-round event and ignores duplicate and terminal actions', () => {
  const state = replayResult('protected');
  const command = { type: 'START_NEXT_ROUND', revision: state.revision };
  const accepted = applyAction(state, command);
  assert.equal(nextRoundAccepted(accepted, state.revision, state.round), true);
  assert.equal(nextRoundAccepted(applyAction(accepted.state, command), state.revision, state.round), false);
  assert.equal(roundResults(accepted.state), null);
  const terminal = replayResult('win');
  assert.equal(nextRoundAccepted(applyAction(terminal, {
    ...command, revision: terminal.revision,
  }), terminal.revision, terminal.round), false);
});

test('terminal display trusts the engine match winner even when the round winner differs', () => {
  const state = replayResult('loss');
  assert.notEqual(state.roundResult.winnerId, state.matchWinnerId);
  const results = matchResults(state);
  assert.equal(results.didWin, false);
  assert.equal(results.winner.id, state.matchWinnerId);
  assert.equal(results.players[0].id, state.matchWinnerId);
  assert.equal(matchResults(replayResult('hearts')), null);
});
