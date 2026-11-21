import { replayResult } from '../results/dev-scenarios.ts';
import { devMatchPrefix, makeMatchRecord } from './history-store.ts';

export function createDevMatch() {
  const completedAt = Date.now();
  const id = `${devMatchPrefix}${completedAt.toString(36)}-${Math.random().toString(36).slice(2)}-${Math.random().toString(36).slice(2)}`;
  const record = makeMatchRecord(replayResult('win'), { id, completedAt });
  if (!record) throw new Error('The development scenario did not produce a completed match.');
  return record;
}
