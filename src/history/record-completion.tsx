import { useEffect } from 'react';
import { useGame } from '../game/game-context';
import { history } from './history';
import { makeMatchRecord } from './history-store';

export function RecordCompletion() {
  const { state, match } = useGame();
  useEffect(() => {
    const record = makeMatchRecord(state, match);
    if (record) void history.record(record).catch(() => {
      // A history refresh can retry a failed local or remote write.
    });
  }, [state, match]);
  return null;
}
