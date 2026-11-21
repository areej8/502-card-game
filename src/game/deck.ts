import { ranks, suits, type Card, type Player, type RandomStep } from './types.ts';

export function createDeck(): Card[] {
  return suits.flatMap(suit => ranks.map(rank => ({ id: `${rank}-${suit}`, rank, suit })));
}

export const seededRandom: RandomStep = seed => {
  const next = (seed + 0x6d2b79f5) >>> 0;
  let bits = Math.imul(next ^ (next >>> 15), next | 1);
  bits ^= bits + Math.imul(bits ^ (bits >>> 7), bits | 61);
  return { seed: next, value: ((bits ^ (bits >>> 14)) >>> 0) / 0x100000000 };
};

export function shuffle(cards: readonly Card[], seed: number, random: RandomStep = seededRandom) {
  const shuffled = [...cards];
  for (let index = shuffled.length - 1; index > 0; index--) {
    const step = random(seed);
    if (!Number.isFinite(step.value) || step.value < 0 || step.value >= 1 || !Number.isSafeInteger(step.seed)) {
      throw new RangeError('Random step must return a value in [0, 1) and an integer seed.');
    }
    seed = step.seed;
    const target = Math.floor(step.value * (index + 1));
    [shuffled[index], shuffled[target]] = [shuffled[target], shuffled[index]];
  }
  return { cards: shuffled, seed };
}

export function deal(cards: readonly Card[], players: readonly Player[]) {
  const activeCount = players.filter(player => !player.eliminated).length;
  let seat = 0;
  const dealt = players.map(player => {
    if (player.eliminated) return { ...player, hand: [] };
    const hand = Array.from({ length: 7 }, (_, index) => cards[index * activeCount + seat]);
    seat++;
    return { ...player, hand };
  });
  return { players: dealt, rest: cards.slice(activeCount * 7) };
}

export function isOpeningDiscard(card: Card): boolean {
  return card.rank !== '2' && card.rank !== 'J' && card.rank !== 'A' && card.id !== '7-hearts';
}

export function openDiscard(cards: readonly Card[]) {
  const index = cards.findIndex(isOpeningDiscard);
  if (index < 0) throw new Error('No eligible opening discard.');
  return { discard: cards[index], drawPile: [...cards.slice(index + 1), ...cards.slice(0, index)] };
}

export function replenish(drawPile: readonly Card[], discardPile: readonly Card[], seed: number, random: RandomStep) {
  if (drawPile.length || discardPile.length < 2) return { drawPile, discardPile, seed };
  const recycled = shuffle(discardPile.slice(0, -1), seed, random);
  return { drawPile: recycled.cards, discardPile: discardPile.slice(-1), seed: recycled.seed };
}

export function drawCards(drawPile: readonly Card[], discardPile: readonly Card[], count: number, seed: number, random: RandomStep = seededRandom) {
  const drawn = drawPile.slice(0, count);
  let piles = replenish(drawPile.slice(count), discardPile, seed, random);
  if (drawn.length < count) {
    const needed = count - drawn.length;
    drawn.push(...piles.drawPile.slice(0, needed));
    piles = { ...piles, drawPile: piles.drawPile.slice(needed) };
  }
  return { drawn, ...piles };
}
