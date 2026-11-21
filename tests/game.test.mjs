import assert from 'node:assert/strict';
import test from 'node:test';
import { createDeck, drawCards, isOpeningDiscard, openDiscard } from '../src/game/deck.ts';
import { applyAction, getBotDecision, getLegalActions, getPlayableCards, getScoreboard } from '../src/game/index.ts';
import { matchesCard } from '../src/game/rules.ts';
import { cardPoints, scoreRound } from '../src/game/scoring.ts';

const deck = createDeck();
const card = id => {
  const selected = deck.find(candidate => candidate.id === id);
  assert.ok(selected, id);
  return selected;
};
const seats = count => Array.from({ length: count }, (_, index) => ({
  id: String(index), name: 'Player ' + index, kind: 'bot',
}));
function accepted(state, action, random) {
  const result = applyAction(state, action, random);
  assert.equal(result.ok, true, JSON.stringify(action));
  return result;
}
function start(count = 2, seed = 42, random) {
  return accepted(null, { type: 'START_GAME', revision: 0, players: seats(count), seed }, random).state;
}
function fixture(hands, options = {}) {
  const { stock = ['K-spades'], discards = ['9-clubs'], totals = [], ...overrides } = options;
  return {
    ...start(hands.length),
    players: seats(hands.length).map((player, index) => ({
      ...player, hand: hands[index].map(card), total: totals[index] ?? 0, eliminated: false,
    })),
    drawPile: stock.map(card),
    discardPile: discards.map(card),
    ...overrides,
  };
}
const command = (state, action) => ({ revision: state.revision, playerId: state.currentPlayerId, ...action });
const step = (state, type, fields = {}) => accepted(state, command(state, { type, ...fields }));
const play = (state, cardId) => step(state, 'PLAY_CARD', { cardId });
function rejected(state, action, error) {
  const snapshot = JSON.stringify(state);
  const result = applyAction(state, action);
  assert.deepEqual(result, { ok: false, state, error });
  assert.equal(result.state, state);
  assert.equal(JSON.stringify(state), snapshot);
}

test('standard deck contains 52 unique cards', () => {
  assert.equal(deck.length, 52);
  assert.equal(new Set(deck.map(item => item.id)).size, 52);
});

for (const count of [2, 6]) {
  test(count + ' players receive seven cards, with a valid opening and no duplicates', () => {
    const state = start(count);
    assert.deepEqual(state.players.map(player => player.hand.length), Array(count).fill(7));
    assert.equal(state.currentPlayerId, '0');
    assert.ok(isOpeningDiscard(state.discardPile[0]));
    const all = [...state.players.flatMap(player => player.hand), ...state.drawPile, ...state.discardPile];
    assert.equal(all.length, 52);
    assert.equal(new Set(all.map(item => item.id)).size, 52);
  });
}

test('opening moves restricted cards to the bottom in order, with no opening effect', () => {
  const restricted = ['2-clubs', 'J-spades', 'A-clubs', '7-hearts'].map(card);
  const { discard, drawPile } = openDiscard([...restricted, card('8-clubs'), card('9-clubs')]);
  assert.equal(discard.id, '8-clubs');
  assert.deepEqual(drawPile, [card('9-clubs'), ...restricted]);
  const identity = seed => ({ value: 0.999999, seed });
  const state = start(2, 42, identity);
  assert.equal(state.pending, null);
  assert.equal(state.players[0].hand[0].id, 'A-hearts');
  const swapOpeningEight = index => ({
    value: index === 20 ? 14.5 / 21 : 0.999999,
    seed: index - 1,
  });
  const eight = start(2, 51, swapOpeningEight);
  assert.equal(eight.discardPile[0].id, '8-diamonds');
  assert.equal(eight.pending, null);
});

test('normal matching accepts suit and rank, and rejects a mismatch', () => {
  const discard = card('9-clubs');
  assert.ok(matchesCard(card('5-clubs'), discard));
  assert.ok(matchesCard(card('9-hearts'), discard));
  assert.ok(!matchesCard(card('5-hearts'), discard));
  const state = fixture([['5-clubs', '9-hearts', '5-hearts'], ['Q-clubs']]);
  assert.deepEqual(getPlayableCards(state).map(item => item.id), ['5-clubs', '9-hearts']);
  rejected(state, command(state, { type: 'PLAY_CARD', cardId: '5-hearts' }), 'illegal-move');
});

test('a player can draw with a playable card and drawing ends the turn', () => {
  const state = fixture([['5-clubs'], ['Q-clubs']], { stock: ['K-clubs'] });
  const action = command(state, { type: 'DRAW_CARD' });
  const { state: after, events } = accepted(state, action);
  assert.equal(after.currentPlayerId, '1');
  assert.deepEqual(after.players[0].hand.map(item => item.id), ['5-clubs', 'K-clubs']);
  assert.deepEqual(events, [{ type: 'CARDS_DRAWN', playerId: '0', count: 1, requested: 1 }]);
  assert.equal(state.players[0].hand.length, 1);
});

test('Jack demands only a suit and the demand remains until the Jack is covered', () => {
  let state = play(fixture([['J-spades', '3-clubs'], ['4-spades', '5-diamonds', 'J-clubs', '7-hearts']]), 'J-spades').state;
  assert.equal(state.phase, 'choose-suit');
  assert.equal(state.currentPlayerId, '0');
  assert.equal(getLegalActions(state).length, 4);
  rejected(state, command(state, { type: 'CHOOSE_SUIT', suit: '9' }), 'invalid-suit');
  rejected(state, command(state, { type: 'DRAW_CARD' }), 'invalid-phase');
  state = step(state, 'CHOOSE_SUIT', { suit: 'diamonds' }).state;
  assert.deepEqual(getPlayableCards(state).map(item => item.id), ['5-diamonds', 'J-clubs', '7-hearts']);
  assert.equal(step(state, 'DRAW_CARD').state.demandedSuit, 'diamonds');
  assert.equal(play(state, '5-diamonds').state.demandedSuit, null);
  assert.equal(play(fixture([['J-spades'], ['Q-clubs']]), 'J-spades').state.phase, 'round-over');
});

test('wild seven ends the round immediately and scores the remaining winner hand', () => {
  const result = play(fixture([['7-hearts', 'A-spades'], ['Q-clubs']]), '7-hearts');
  assert.equal(result.state.phase, 'round-over');
  assert.equal(result.state.roundResult.winnerId, '0');
  assert.equal(result.state.roundResult.scores[0].points, 100);
  assert.deepEqual(result.events.map(event => event.type), ['CARD_PLAYED', 'ROUND_ENDED']);
});

test('twos stack through four consecutive plays and accepting ends the turn', () => {
  let state = fixture(
    [['2-clubs', '2-spades', '3-clubs'], ['2-hearts', '2-diamonds', '4-clubs']],
    { stock: ['3-spades', '4-spades', '5-spades', '6-spades', '7-spades', '8-spades', '9-spades', '10-spades'] },
  );
  for (const [index, id] of ['2-clubs', '2-hearts', '2-spades', '2-diamonds'].entries()) {
    state = play(state, id).state;
    assert.deepEqual(state.pending, { kind: 'two', count: (index + 1) * 2 });
  }
  const result = step(state, 'ACCEPT_EFFECT');
  assert.equal(result.state.players[0].hand.length, 9);
  assert.equal(result.state.currentPlayerId, '1');
  assert.equal(result.state.pending, null);
});

test('any ace passes the five-card penalty without stacking', () => {
  let state = fixture([['A-spades', 'A-clubs', '3-clubs'], ['A-hearts', '4-clubs']], {
    discards: ['9-spades'], stock: ['3-spades', '4-spades', '5-spades', '6-spades', '7-spades'],
  });
  for (const id of ['A-spades', 'A-hearts', 'A-clubs']) {
    state = play(state, id).state;
    assert.deepEqual(state.pending, { kind: 'ace', count: 5 });
  }
  assert.equal(step(state, 'ACCEPT_EFFECT').state.players[1].hand.length, 6);
  assert.equal(play(fixture([['A-clubs', '3-clubs'], ['4-clubs']]), 'A-clubs').state.pending, null);
});

test('another eight passes the skip; accepting skips without drawing', () => {
  let state = fixture([['8-clubs', '3-clubs'], ['8-hearts', '4-clubs'], ['8-spades', 'K-hearts']]);
  state = play(play(state, '8-clubs').state, '8-hearts').state;
  const result = step(state, 'ACCEPT_EFFECT');
  assert.equal(result.state.currentPlayerId, '0');
  assert.equal(result.state.pending, null);
  assert.equal(result.state.drawPile, state.drawPile);
  assert.deepEqual(result.events, [{ type: 'TURN_SKIPPED', playerId: '2' }]);
});

test('an eight automatically skips a player without an eight, including after a counter', () => {
  const state = fixture([['8-clubs', '3-clubs'], ['8-hearts', '4-clubs'], ['K-hearts']]);
  const first = play(state, '8-clubs');
  assert.equal(first.state.currentPlayerId, '1');
  assert.equal(first.state.pending.kind, 'skip');
  const counter = play(first.state, '8-hearts');
  assert.equal(counter.state.currentPlayerId, '0');
  assert.equal(counter.state.pending, null);
  assert.equal(counter.state.drawPile, state.drawPile);
  assert.deepEqual(counter.events.at(-1), { type: 'TURN_SKIPPED', playerId: '2' });
  const two = fixture([['8-clubs', '3-clubs'], ['K-hearts']]);
  const automatic = play(two, '8-clubs');
  assert.equal(automatic.state.currentPlayerId, '0');
  assert.deepEqual(automatic.events.at(-1), { type: 'TURN_SKIPPED', playerId: '1' });
  rejected(automatic.state, command(automatic.state, { playerId: '1', type: 'ACCEPT_EFFECT' }), 'out-of-turn');
});

test('six-player setup redeals a shuffle with no legal opener and bounds repeated failures', () => {
  const rigged = [...deck];
  const choices = [];
  for (let index = 51; index > 0; index--) {
    const target = index >= 42 ? rigged.findIndex(item => !isOpeningDiscard(item)) : index;
    choices.push((target + 0.5) / (index + 1));
    [rigged[index], rigged[target]] = [rigged[target], rigged[index]];
  }
  assert.throws(() => openDiscard(rigged.slice(42)), /No eligible/);
  for (const [step, expectedCalls] of [
    [seed => choices[seed] ?? 0.999999, 102],
    [seed => choices[seed % 51], 408],
  ]) {
    const random = seed => ({ value: step(seed), seed: seed + 1 });
    const state = start(6, 0, random);
    assert.deepEqual(state, start(6, 0, random));
    assert.equal(state.seed, expectedCalls);
    assert.ok(isOpeningDiscard(state.discardPile[0]));
    assert.ok(state.players.every(player => player.hand.length === 7));
    const cards = [...state.players.flatMap(player => player.hand), ...state.drawPile, ...state.discardPile];
    assert.equal(cards.length, 52);
    assert.equal(new Set(cards.map(item => item.id)).size, 52);
  }
});

for (const pending of [{ kind: 'two', count: 2 }, { kind: 'ace', count: 5 }, { kind: 'skip' }]) {
  test('wilds cannot cancel ' + pending.kind, () => {
    const state = fixture([['J-spades', '7-hearts'], ['4-clubs']], { pending });
    for (const id of ['J-spades', '7-hearts']) {
      rejected(state, command(state, { type: 'PLAY_CARD', cardId: id }), 'illegal-move');
    }
    rejected(state, command(state, { type: 'DRAW_CARD' }), 'illegal-move');
    assert.equal(getBotDecision(state).type, 'ACCEPT_EFFECT');
  });
}

for (const [id, initial, expected] of [
  ['2-clubs', { kind: 'two', count: 2 }, 4], ['A-spades', null, 5],
]) {
  test('finishing with ' + id + ' forces the draw before scoring', () => {
    const stock = ['10-clubs', 'Q-clubs', 'K-clubs', 'Q-hearts', 'K-hearts'];
    const counter = id === '2-clubs' ? '2-spades' : 'A-clubs';
    const state = fixture([[id], [counter]], { stock, pending: initial, discards: ['9-clubs', '9-spades'] });
    const result = play(state, id);
    assert.equal(result.state.phase, 'round-over');
    assert.equal(result.state.roundResult.scores[0].points, 0);
    assert.equal(result.state.roundResult.scores[1].points, expected * 10 + cardPoints(card(counter)));
    assert.equal(result.events[1].type, 'CARDS_DRAWN');
    assert.equal(result.events[1].count, expected);
    rejected(result.state, { type: 'PLAY_CARD', playerId: '1', cardId: counter, revision: result.state.revision }, 'invalid-phase');
  });
}

test('a regular ace can finish while passing a penalty without forcing a final draw', () => {
  const state = fixture([['A-clubs'], ['3-clubs']], { pending: { kind: 'ace', count: 5 } });
  assert.deepEqual(play(state, 'A-clubs').events.map(event => event.type), ['CARD_PLAYED', 'ROUND_ENDED']);
});

test('recycling preserves the top discard and handles insufficient cards', () => {
  const discards = ['3-clubs', '4-clubs', '5-clubs'].map(card);
  const drawPile = ['6-clubs'].map(card);
  const first = drawCards(drawPile, discards, 5, 19);
  assert.deepEqual(first, drawCards(drawPile, discards, 5, 19));
  assert.deepEqual(first.discardPile, [discards[2]]);
  assert.deepEqual(new Set(first.drawn), new Set([drawPile[0], ...discards.slice(0, 2)]));
  assert.deepEqual(first.drawPile, []);

  const empty = fixture([['7-clubs'], ['8-clubs']], { stock: [] });
  const passed = step(empty, 'DRAW_CARD');
  assert.equal(passed.state.currentPlayerId, '1');
  assert.equal(passed.events[0].count, 0);
  const forced = step({ ...empty, pending: { kind: 'ace', count: 5 } }, 'ACCEPT_EFFECT');
  assert.equal(forced.events[0].requested, 5);
  assert.equal(forced.events[0].count, 0);
});

test('drawing the last stock card immediately refills stock and preserves the top discard', () => {
  const state = fixture([['7-clubs'], ['8-clubs']], { stock: ['6-clubs'], discards: ['3-clubs', '4-clubs', '5-clubs'] });
  const result = step(state, 'DRAW_CARD').state;
  assert.equal(result.players[0].hand.at(-1).id, '6-clubs');
  assert.deepEqual(result.discardPile, [card('5-clubs')]);
  assert.deepEqual(new Set(result.drawPile), new Set([card('3-clubs'), card('4-clubs')]));
  assert.deepEqual(result, step(state, 'DRAW_CARD').state);
});

test('a penalty draw spans stock and recycled discards without duplicating cards', () => {
  const state = fixture([['7-clubs'], ['8-clubs']], {
    stock: ['6-clubs'], discards: ['3-clubs', '4-clubs', '5-clubs', '2-clubs'],
    pending: { kind: 'two', count: 2 },
  });
  const result = step(state, 'ACCEPT_EFFECT').state;
  assert.equal(result.players[0].hand.length, 3);
  assert.equal(result.players[0].hand[1].id, '6-clubs');
  assert.deepEqual(result.discardPile, [card('2-clubs')]);
  const all = value => [...value.drawPile, ...value.discardPile, ...value.players.flatMap(player => player.hand)].map(item => item.id).sort();
  assert.deepEqual(all(result), all(state));
  assert.equal(result.drawPile.length, 2);
});

test('stock stays empty without recyclable discards and refills once a card is played', () => {
  const state = fixture([['7-clubs'], ['8-clubs', 'K-clubs']], { stock: ['6-clubs'] });
  const drawn = step(state, 'DRAW_CARD').state;
  assert.deepEqual(drawn.drawPile, []);
  assert.deepEqual(drawn.discardPile, state.discardPile);
  const played = play(drawn, 'K-clubs').state;
  assert.deepEqual(played.drawPile, [card('9-clubs')]);
  assert.deepEqual(played.discardPile, [card('K-clubs')]);
});

test('every card uses the official point chart', () => {
  const values = { A: 20, 2: 30, 3: 5, 4: 5, 5: 5, 6: 5, 7: 5, 8: 30, 9: 5, 10: 10, J: 30, Q: 10, K: 10 };
  for (const item of deck) {
    const expected = ['7-hearts', 'A-spades'].includes(item.id) ? 100 : values[item.rank];
    assert.equal(cardPoints(item), expected, item.id);
  }
});

test('cumulative scoring eliminates at 502, protects the winner, and excludes eliminated seats next round', () => {
  const state = fixture([['7-hearts', 'K-clubs'], ['5-clubs'], ['6-clubs']], { totals: [495, 497, 10] });
  const finished = play(state, '7-hearts').state;
  assert.deepEqual(getScoreboard(finished).map(({ total, eliminated }) => [total, eliminated]), [
    [505, false], [502, true], [15, false],
  ]);
  const next = accepted(finished, { type: 'START_NEXT_ROUND', revision: finished.revision }).state;
  assert.equal(next.round, 2);
  assert.equal(next.currentPlayerId, '2');
  assert.deepEqual(next.players.map(player => player.hand.length), [7, 0, 7]);
  assert.deepEqual(next.players.map(player => player.total), [505, 502, 15]);
  const afterDraw = step(next, 'DRAW_CARD').state;
  assert.equal(step(afterDraw, 'DRAW_CARD').state.currentPlayerId, '2');
  assert.equal(next.roundResult, null);
});

test('all over the threshold gives the lowest total victory, favoring the round winner on a tie', () => {
  const over = fixture([['7-hearts', 'K-clubs'], ['5-clubs'], ['10-clubs']], { totals: [520, 497, 500] });
  const ended = play(over, '7-hearts').state;
  assert.equal(ended.matchWinnerId, '1');
  assert.equal(ended.phase, 'match-over');
  assert.equal(ended.players[0].eliminated, false);
  const tied = fixture([['7-hearts', 'K-clubs'], ['5-clubs'], ['10-clubs']], { totals: [492, 497, 500] });
  assert.equal(play(tied, '7-hearts').state.matchWinnerId, '0');
  const seatTie = fixture([['7-hearts', 'K-clubs'], ['5-clubs'], ['10-clubs']], { totals: [500, 497, 492] });
  assert.equal(play(seatTie, '7-hearts').state.matchWinnerId, '1');
});

test('a match ends once just one player remains eligible', () => {
  const single = play(fixture([['5-clubs'], ['6-clubs']], { totals: [400, 497] }), '5-clubs');
  assert.equal(single.state.matchWinnerId, '0');
  assert.equal(single.events.at(-1).type, 'MATCH_ENDED');
  rejected(single.state, { type: 'START_NEXT_ROUND', revision: single.state.revision }, 'invalid-phase');
});

test('the previous winner starts when tied for the fewest round points', () => {
  const round = fixture([['5-clubs'], ['7-hearts', '6-clubs'], ['9-hearts']], { currentPlayerId: '1' });
  const finished = play(round, '7-hearts').state;
  assert.deepEqual(finished.roundResult.scores.map(score => score.points), [5, 5, 5]);
  assert.equal(accepted(finished, { type: 'START_NEXT_ROUND', revision: finished.revision }).state.currentPlayerId, '1');
});

test('the lowest previous-round points determine the starter even with a higher total', () => {
  const state = fixture([['5-clubs'], ['10-clubs', 'K-clubs']], { totals: [395, 215] });
  const finished = play(state, '5-clubs').state;
  assert.deepEqual(finished.roundResult.scores.map(({ points, total }) => [points, total]), [[0, 395], [20, 235]]);
  assert.equal(accepted(finished, { type: 'START_NEXT_ROUND', revision: finished.revision }).state.currentPlayerId, '0');
});

test('an over-threshold round winner loses protection when another player wins the following round', () => {
  const state = fixture([['7-hearts', 'K-clubs'], ['5-clubs']], { totals: [495, 20] });
  const protectedRound = play(state, '7-hearts').state;
  assert.equal(protectedRound.players[0].eliminated, false);
  const next = accepted(protectedRound, { type: 'START_NEXT_ROUND', revision: protectedRound.revision }).state;
  const nextRound = {
    ...next,
    players: next.players.map((player, index) => ({ ...player, hand: [card(index ? '7-hearts' : '4-clubs')] })),
  };
  const finished = play(nextRound, '7-hearts').state;
  assert.equal(finished.players[0].eliminated, true);
  assert.equal(finished.matchWinnerId, '1');
});

test('round scoring does not rescore previously eliminated players', () => {
  const round = fixture([['3-clubs'], ['6-clubs'], ['A-spades']], { totals: [20, 30, 502] });
  const eliminated = { ...round.players[2], eliminated: true };
  const scored = scoreRound([...round.players.slice(0, 2), eliminated], '0');
  assert.equal(scored.players[2], eliminated);
  assert.deepEqual(scored.result.scores.map(score => score.total), [25, 35]);
});

test('invalid setup, out-of-turn, unknown card and duplicate actions preserve state', () => {
  const setup = { type: 'START_GAME', revision: 0, players: seats(2), seed: 42 };
  for (const players of [seats(1), seats(7), [seats(2)[0], seats(2)[0]]]) {
    rejected(null, { ...setup, players }, 'invalid-setup');
  }
  const state = start();
  rejected(state, { ...setup, revision: state.revision }, 'invalid-phase');
  rejected(state, command(state, { type: 'DRAW_CARD', playerId: '1' }), 'out-of-turn');
  rejected(state, command(state, { type: 'PLAY_CARD', cardId: 'unknown' }), 'invalid-card');
  const action = command(state, { type: 'DRAW_CARD' });
  const after = accepted(state, action).state;
  rejected(after, action, 'stale-action');
  const restart = { ...setup, type: 'RESTART_GAME', revision: after.revision };
  const restarted = accepted(after, restart).state;
  assert.equal(restarted.round, 1);
  assert.equal(restarted.revision, after.revision + 1);
  rejected(restarted, restart, 'stale-action');
  rejected(restarted, action, 'stale-action');
});

test('accepted turns and scoring leave a frozen input unchanged', () => {
  function freeze(value) {
    if (value !== null && typeof value === 'object') {
      Object.values(value).forEach(freeze);
      Object.freeze(value);
    }
    return value;
  }
  const state = freeze(fixture([['2-clubs'], ['Q-clubs']], { stock: ['3-clubs', '4-clubs'] }));
  const snapshot = JSON.stringify(state);
  const result = play(state, '2-clubs').state;
  assert.equal(result.roundResult.scores[1].points, 20);
  assert.equal(JSON.stringify(state), snapshot);
});

test('seeded all-bot matches replay deterministically with only legal actions and conserve the full deck', () => {
  for (const count of [2, 6]) {
    for (const seed of [0, 17, 42, 92]) {
      let state = start(count, seed);
      assert.deepEqual(state, start(count, seed));
      for (let turn = 0; turn < 2000 && state.phase !== 'match-over'; turn++) {
        const action = state.phase === 'round-over'
          ? { type: 'START_NEXT_ROUND', revision: state.revision }
          : getBotDecision(state);
        if (state.phase !== 'round-over') {
          assert.deepEqual(action, getBotDecision(JSON.parse(JSON.stringify(state))));
          assert.ok(getLegalActions(state).some(legal => JSON.stringify(legal) === JSON.stringify(action)));
        }
        state = accepted(state, action).state;
        const cards = [...state.players.flatMap(player => player.hand), ...state.drawPile, ...state.discardPile];
        assert.equal(cards.length, 52);
        assert.equal(new Set(cards.map(item => item.id)).size, 52);
      }
      assert.equal(state.phase, 'match-over');
    }
  }
});
