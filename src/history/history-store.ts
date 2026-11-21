import type { GameState } from '../game/types.ts';
import { matchResults } from '../results/result-model.ts';
import type { KeyValueStorage } from '../storage/key-value.ts';

export type MatchRecord = Readonly<{
  id: string;
  completedAt: number;
  humanId: string;
  humanName: string;
  winnerId: string;
  winnerName: string;
  score: number;
  outcome: 'win' | 'loss';
  playerCount: number;
  roundCount: number;
  standings: NonNullable<ReturnType<typeof matchResults>>['players'];
}>;

export const devMatchPrefix = 'dev-test-';

export function makeMatchRecord(
  state: GameState | null,
  match: { id: string; completedAt: number | null } | null,
): MatchRecord | null {
  const result = matchResults(state);
  if (!state || !result?.human || !match || match.completedAt === null) return null;
  return {
    id: match.id,
    completedAt: match.completedAt,
    humanId: result.human.id,
    humanName: result.human.name,
    winnerId: result.winner.id,
    winnerName: result.winner.name,
    score: result.human.total,
    outcome: result.didWin ? 'win' : 'loss',
    playerCount: result.players.length,
    roundCount: state.round,
    standings: result.players,
  };
}

export function isMatchRecord(value: unknown): value is MatchRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Partial<MatchRecord>;
  return typeof record.id === 'string' && /^[a-z0-9-]{1,100}$/.test(record.id) &&
    [record.humanId, record.humanName, record.winnerId, record.winnerName].every(field => typeof field === 'string') &&
    [record.completedAt, record.score, record.playerCount, record.roundCount].every(Number.isSafeInteger) &&
    typeof record.completedAt === 'number' && record.completedAt > 0 && record.completedAt <= 8.64e15 &&
    (record.outcome === 'win' || record.outcome === 'loss') && Array.isArray(record.standings) &&
    record.standings.every(player => player && typeof player.id === 'string' && typeof player.name === 'string' &&
      Number.isSafeInteger(player.total) && typeof player.eliminated === 'boolean');
}

export function newestFirst(records: readonly MatchRecord[]) {
  return [...records].sort((a, b) => b.completedAt - a.completedAt || b.id.localeCompare(a.id));
}

export function createHistoryStore(storage: KeyValueStorage) {
  const key = '502.history.v1';
  let writes = Promise.resolve();

  async function read(): Promise<MatchRecord[]> {
    const raw = await storage.getItem(key);
    const records: unknown = raw === null ? [] : JSON.parse(raw);
    if (!Array.isArray(records) || !records.every(isMatchRecord)) throw new Error('Invalid local match history.');
    return records;
  }

  return {
    async list() {
      await writes;
      return newestFirst(await read());
    },
    save(record: MatchRecord) {
      const write = writes.then(async () => {
        const records = await read();
        if (!records.some(item => item.id === record.id)) {
          await storage.setItem(key, JSON.stringify([...records, record]));
        }
      });
      writes = write.catch(() => {});
      return write;
    },
  };
}
