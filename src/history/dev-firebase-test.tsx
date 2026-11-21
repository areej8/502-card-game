import { useRef, useState } from 'react';
import { View } from 'react-native';
import { colors, NeoButton } from '../components/club-ui';
import { spacing } from '../components/theme';
import { ResultNote } from '../results/result-view';
import { createDevMatch } from './dev-match';
import { history } from './history';
import type { DevWriteResult } from './history-service';
import type { MatchRecord } from './history-store';

export function DevFirebaseTest() {
  const active = useRef(false);
  const [lastRecord, setLastRecord] = useState<MatchRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<DevWriteResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(retry = false) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setResult(null);
    setError(null);
    try {
      const record = retry && lastRecord ? lastRecord : createDevMatch();
      setLastRecord(record);
      setResult(await history.recordDevTest(record));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not run the development test.');
    } finally {
      active.current = false;
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: spacing.small }}>
      <ResultNote>Writes a development test match to this device and the configured Firebase project.</ResultNote>
      <NeoButton label="TEST FIREBASE (DEV)" color={colors.yellow} disabled={busy} onPress={() => void run()} />
      <View accessibilityLiveRegion="polite" style={{ gap: spacing.small }}>
        {busy && <ResultNote>Saving development test…</ResultNote>}
        {error && <ResultNote>{error}</ResultNote>}
        {result && <>
          <ResultNote>Test ID · {lastRecord?.id}</ResultNote>
          <ResultNote>Local · {result.local === 'saved' ? 'Saved on this device' : 'Save failed'}</ResultNote>
          <ResultNote>Remote · {result.remote === 'confirmed' ? 'Confirmed by Firestore' :
            result.remote === 'skipped' ? 'Skipped after local failure' :
              result.remote === 'unconfigured' ? 'Firebase is unconfigured' : 'Write unconfirmed'}</ResultNote>
          <ResultNote>{result.remote === 'confirmed' ? result.path : result.details}</ResultNote>
        </>}
      </View>
      {result && result.remote !== 'confirmed' && (
        <NeoButton label="Retry same test" color={colors.white} disabled={busy} onPress={() => void run(true)} />
      )}
    </View>
  );
}
