/**
 * Game Setup screen: the player enters a display name, then Start dispatches
 * START_GAME (or RESTART_GAME if a match exists) with 1 human and BOT_COUNT bots.
 */
import { router } from 'expo-router';
import { ArrowUpRight } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';
import { colors, fonts, NeoButton, ScreenContainer, surface } from '../components/club-ui';
import { useGame } from '../game/game-context';
import type { GameAction, PlayerConfig } from '../game/types';
import { liveRoutes } from '../navigation/routes';

const MAX_NAME_LENGTH = 12;
const BOT_NAMES = ['Bot Ace', 'Bot Jack', 'Bot Queen', 'Bot King', 'Bot Joker'];
const BOT_COUNT = 1; // 1 human + 1 bot. Raise later (max 5) for bigger tables.

const errorText: Record<string, string> = {
  'invalid-setup': 'Could not set up the match. Please try again.',
  'stale-action': 'The match changed while starting. Please try again.',
};

export default function GameSetupScreen() {
  const { state, lastTransition, dispatch } = useGame();
  const [name, setName] = useState('');
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const awaitingResult = useRef(false); // blocks double starts

  // React to the engine's answer to our START_GAME / RESTART_GAME.
  useEffect(() => {
    if (!awaitingResult.current || !lastTransition) return;
    awaitingResult.current = false;

    if (lastTransition.ok && lastTransition.state.phase === 'turn') {
      router.replace(liveRoutes.Gameplay);
    } else {
      setStarting(false);
      setError(lastTransition.ok ? 'Unexpected game phase.' : errorText[lastTransition.error] ?? 'Could not start the match.');
    }
  }, [lastTransition]);

  const trimmed = name.trim();
  const canStart = trimmed.length > 0 && !starting;

  function startMatch() {
    if (awaitingResult.current) return;
    if (trimmed.length === 0) {
      setError('Enter a name to play.');
      return;
    }

    const players: PlayerConfig[] = [
      { id: 'human', name: trimmed, kind: 'human' },
      ...Array.from({ length: BOT_COUNT }, (_, i) => ({
        id: `bot-${i + 1}`, name: BOT_NAMES[i], kind: 'bot' as const,
      })),
    ];
    const seed = Math.floor(Math.random() * 2 ** 31);

    // Existing match => RESTART_GAME with its current revision; otherwise START_GAME at 0.
    const action: GameAction = state
      ? { type: 'RESTART_GAME', revision: state.revision, players, seed }
      : { type: 'START_GAME', revision: 0, players, seed };

    awaitingResult.current = true;
    setStarting(true);
    setError(null);
    dispatch(action);
  }

  return (
    <ScreenContainer>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.content}>
          <Text accessibilityRole="header" style={styles.title}>NEW GAME</Text>
          <Text style={styles.subtitle}>YOU VS 1 BOT · 7 CARDS EACH</Text>

          <Text style={styles.label}>YOUR NAME</Text>
          <View>
            <View style={surface.shadow} />
            <TextInput
              accessibilityLabel="Your name"
              value={name}
              onChangeText={(t) => { setName(t); setError(null); }}
              maxLength={MAX_NAME_LENGTH}
              placeholder="Enter your name"
              placeholderTextColor="#1A1A1A80"
              autoCapitalize="words"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={startMatch}
              style={[surface.outline, styles.input]}
            />
          </View>
          {error ? <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text> : null}

          <View style={styles.actions}>
            <NeoButton
              label={starting ? 'Starting…' : 'Start'}
              color={colors.orange}
              icon={<ArrowUpRight size={20} color={colors.ink} />}
              disabled={!canStart}
              onPress={startMatch}
            />
            <NeoButton label="Back" color={colors.teal} disabled={starting} onPress={() => router.back()} />
          </View>
        </View>
      </KeyboardAvoidingView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 23, paddingTop: 28, gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 40, color: colors.ink },
  subtitle: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginBottom: 12 },
  label: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  input: { backgroundColor: colors.white, paddingHorizontal: 14, minHeight: 52, fontFamily: fonts.bold, fontSize: 18, color: colors.ink },
  error: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  actions: { marginTop: 16, gap: 11, paddingRight: 4 },
});