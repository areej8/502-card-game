/**
 * Gameplay screen: renders the live match from the engine and sends the
 * engine's own legal actions back through the shared GameProvider.
 * Three tabs (Game / Scores / Chat) keep the table uncluttered. Tab state,
 * card selection and bot scheduling all live here, so switching tabs never
 * interrupts the match.
 * - Human turn: select a legal card then PLAY, or DRAW / ACCEPT the penalty.
 * - Jack: shows a four-suit picker while phase === 'choose-suit'.
 * - Bot turns: a cancellable timer asks getBotDecision for ONE action per
 *   revision, and is cancelled on unmount or any state change.
 * No game rules live here; legality always comes from the engine.
 */
import { router , useFocusEffect } from 'expo-router';
import { useCallback , useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CardBack, colors, fonts, NeoButton, PlayingCard, ScreenContainer } from '../components/club-ui';
import { ChatTab } from '../features/gameplay/chat-tab';
import { Hand } from '../features/gameplay/hand';
import { suitSymbol, useRecordMatchLog } from '../features/gameplay/match-log';
import { Panel } from '../features/gameplay/panel';
import { ScoresTab } from '../features/gameplay/scores-tab';
import { TabBar, type TabKey } from '../features/gameplay/tab-bar';
import { getBotDecision } from '../game/bots';
import { useGame } from '../game/game-context';
import type { CardId, Suit } from '../game/types';
import { routes } from '../navigation/routes';
import { BackHandler, Pressable } from 'react-native';
import { PauseModal } from '../features/gameplay/pause-modal';
import { EnterMotion } from '../features/gameplay/motion';

const BOT_DELAY_MS = 900;
const suitColor: Record<Suit, string> = {
  hearts: colors.pink, diamonds: colors.pink, clubs: colors.teal, spades: colors.teal,
};

export default function GameplayScreen() {
  const { state, dispatch, activePlayer, legalActions, playableCards, currentPenalty, topDiscard } = useGame();
  const [tab, setTab] = useState<TabKey>('game');
  const [selectedId, setSelectedId] = useState<CardId | null>(null);
const [paused, setPaused] = useState(false);
const [focused, setFocused] = useState(true);

// Pause bots when another screen is on top of Gameplay.
useFocusEffect(useCallback(() => {
  setFocused(true);
  return () => setFocused(false);
}, []));

// Android back button opens the pause menu instead of leaving mid-match.
useFocusEffect(useCallback(() => {
  const sub = BackHandler.addEventListener('hardwareBackPress', () => {
    setPaused(true);
    return true;
  });
  return () => sub.remove();
}, []));
  useRecordMatchLog();

  const stateRef = useRef(state);
  stateRef.current = state;

  const inPlay = state?.phase === 'turn' || state?.phase === 'choose-suit';
  const active = inPlay && !paused && focused;
  const humanTurn = active && activePlayer?.kind === 'human';
  const botRevision = active && activePlayer?.kind === 'bot' ? state!.revision : null;
    // Route guard: no match => Home (never dispatches a restart).
  useEffect(() => {
    if (!state) router.replace(routes.Home);
  }, [state]);

  // Clear selection whenever the engine accepts an action.
  useEffect(() => {
    setSelectedId(null);
  }, [state?.revision]);

  // Round or match ended: bring the player back to the Game tab.
  useEffect(() => {
    if (state?.phase === 'round-over' || state?.phase === 'match-over') setTab('game');
  }, [state?.phase]);

  // Bot scheduling: one cancellable timer per revision.
  useEffect(() => {
    if (botRevision === null) return;
    const timer = setTimeout(() => {
      const latest = stateRef.current;
      if (!latest || latest.revision !== botRevision) return; // stale, ignore
      const action = getBotDecision(latest);
      if (action) dispatch(action);
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [botRevision, dispatch]);

  const playableIds = useMemo(() => new Set(playableCards.map((c) => c.id)), [playableCards]);

  if (!state) return null;

  const human = state.players.find((p) => p.kind === 'human');

  const playAction = selectedId
    ? legalActions.find((a) => a.type === 'PLAY_CARD' && a.cardId === selectedId)
    : undefined;
  const drawAction = legalActions.find((a) => a.type === 'DRAW_CARD' || a.type === 'ACCEPT_EFFECT');
  const suitActions = legalActions.flatMap((a) => (a.type === 'CHOOSE_SUIT' ? [a] : []));
  const choosingSuit = humanTurn && state.phase === 'choose-suit';

  let drawLabel = 'Draw';
  if (currentPenalty?.kind === 'two') drawLabel = `Take ${currentPenalty.count}`;
  if (currentPenalty?.kind === 'ace') drawLabel = 'Take 5';
  if (currentPenalty?.kind === 'skip') drawLabel = 'Skip turn';

  let penaltyText: string | null = null;
  if (currentPenalty?.kind === 'two') penaltyText = `+${currentPenalty.count} CARDS · PLAY A 2 TO PASS`;
  if (currentPenalty?.kind === 'ace') penaltyText = '+5 CARDS · PLAY AN ACE TO PASS';
  if (currentPenalty?.kind === 'skip') penaltyText = 'SKIP · PLAY AN 8 TO PASS';

  let status = '';
  if (choosingSuit) status = 'CHOOSE A SUIT';
  else if (humanTurn) status = 'YOUR TURN';
  else if (inPlay) status = `${activePlayer?.name ?? 'BOT'} IS THINKING…`.toUpperCase();

  const gameTab = (
    <ScrollView contentContainerStyle={styles.gameScroll} showsVerticalScrollIndicator={false}>
      <View style={styles.headerRow}>
  <Text style={styles.header}>ROUND {state.round}</Text>
  {inPlay ? (
    <Pressable accessibilityRole="button" accessibilityLabel="Pause game" onPress={() => setPaused(true)} style={styles.pauseBtn}>
      <Text style={styles.pauseText}>II</Text>
    </Pressable>
  ) : null}
</View>

      <View style={styles.strip}>
        {state.players.map((p) => (
          <Panel
            key={p.id}
            style={styles.stripCell}
            color={p.id === state.currentPlayerId ? colors.yellow : colors.white}
          >
          <View style={styles.stripInner}>
            <Text style={styles.small} numberOfLines={1}>
              {p.name}{p.kind === 'human' ? ' (YOU)' : ''}
            </Text>
            <View style={styles.scoreRow}>
              <Text style={styles.score}>{p.total}</Text>
              <Text style={styles.small}>PTS</Text>
            </View>
            <Text style={styles.small}>{p.hand.length} CARDS</Text>
          </View>
          </Panel>
        ))}
      </View>

      {inPlay ? (
        <Panel color={humanTurn ? colors.orange : colors.teal} style={styles.banner}>
          <View style={styles.bannerInner}>
            <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>
            {penaltyText ? <Text style={styles.small}>{penaltyText}</Text> : null}
          </View>
        </Panel>
      ) : null}

      <View style={styles.table}>
        <View style={styles.pile}>
          <CardBack />
          <Text style={styles.small}>DRAW · {state.drawPile.length}</Text>
        </View>
        <View style={styles.pile}>
          {topDiscard ? (
              <EnterMotion key={topDiscard.id} fromY={-30} fromScale={1.2} duration={200}>
                <PlayingCard card={topDiscard} />
              </EnterMotion>
            ) : null}
          <Text style={styles.small}>
            {state.demandedSuit ? `SUIT: ${suitSymbol[state.demandedSuit]}` : 'DISCARD'}
          </Text>
        </View>
      </View>

      {choosingSuit ? (
        <View style={styles.suitGrid}>
          {suitActions.map((a) => (
            <View key={a.suit} style={styles.suitCell}>
              <NeoButton label={`${suitSymbol[a.suit]} ${a.suit}`} color={suitColor[a.suit]} onPress={() => dispatch(a)} />
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.actions}>
          <View style={styles.actionCell}>
            <NeoButton
              label="Play"
              color={colors.orange}
              disabled={!humanTurn || !playAction}
              onPress={() => playAction && dispatch(playAction)}
            />
          </View>
          <View style={styles.actionCell}>
            <NeoButton
              label={drawLabel}
              color={colors.teal}
              disabled={!humanTurn || !drawAction}
              onPress={() => drawAction && dispatch(drawAction)}
            />
          </View>
        </View>
      )}

      <Hand
        cards={human?.hand ?? []}
        selectedId={selectedId}
        isPlayable={(card) => humanTurn && !choosingSuit && playableIds.has(card.id)}
        onCardPress={(card) => setSelectedId((cur) => (cur === card.id ? null : card.id))}
      />

      {/* TEMP: stand-in until RoundResults / GameOver screens exist. Remove when wiring routes. */}
      {state.phase === 'round-over' && state.roundResult ? (
        <View style={styles.temp}>
          <Text style={styles.status}>ROUND OVER · WINNER: {state.players.find((p) => p.id === state.roundResult!.winnerId)?.name}</Text>
          <NeoButton label="Next round" color={colors.yellow}
            onPress={() => dispatch({ type: 'START_NEXT_ROUND', revision: state.revision })} />
        </View>
      ) : null}
      {state.phase === 'match-over' ? (
        <View style={styles.temp}>
          <Text style={styles.status}>MATCH OVER · WINNER: {state.players.find((p) => p.id === state.matchWinnerId)?.name}</Text>
          <NeoButton label="Home" color={colors.yellow} onPress={() => router.replace(  routes.Home)} />
        </View>
      ) : null}
    </ScrollView>
  );
function restartMatch() {
  if (!state) return;
  const players = state.players.map(({ id, name, kind }) => ({ id, name, kind }));
  const seed = Math.floor(Math.random() * 2 ** 31);
  dispatch({ type: 'RESTART_GAME', revision: state.revision, players, seed });
  setPaused(false); // bot timer was already cancelled; the new revision restarts the cycle
}

function quitMatch() {
  setPaused(false);
  router.replace(routes.Home); // unmount cancels any timer; nothing is recorded as completed
}
  return (
    <ScreenContainer>
      <View style={styles.content}>
        <View style={styles.body}>
          {tab === 'game' ? gameTab : tab === 'scores' ? <ScoresTab /> : <ChatTab />}
        </View>
        <TabBar active={tab} onChange={setTab} yourTurn={!!humanTurn} />
        <PauseModal visible={paused} onResume={() => setPaused(false)} onRestart={restartMatch} onQuit={quitMatch} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, width: '100%', maxWidth: 430, alignSelf: 'center', paddingHorizontal: 20, paddingTop: 12, paddingBottom: 12, gap: 12 },
  body: { flex: 1 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  pauseBtn: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow, borderWidth: 3, borderColor: colors.ink, borderRadius: 12 },
  pauseText: { fontFamily: fonts.title, fontSize: 20, color: colors.ink },
  gameScroll: { flexGrow: 1, gap: 12, paddingRight: 4 },
  header: { fontFamily: fonts.title, fontSize: 24, color: colors.ink },
  strip: { flexDirection: 'row', gap: 12 },
  stripCell: { flex: 1 },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4 },
  stripInner: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 6 },
  score: { fontFamily: fonts.title, fontSize: 28, color: colors.ink },
  banner: { width: '100%' },
  bannerInner: { alignItems: 'center', paddingVertical: 8, paddingHorizontal: 10, gap: 2 },
  table: { flexDirection: 'row', justifyContent: 'center', gap: 32, paddingVertical: 4 },
  pile: { alignItems: 'center', gap: 6 },
  small: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink, textAlign: 'center' },
  status: { fontFamily: fonts.title, fontSize: 18, color: colors.ink, textAlign: 'center' },
  actions: { flexDirection: 'row', gap: 12 },
  actionCell: { flex: 1 },
  suitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suitCell: { width: '47%' },
  temp: { gap: 8, paddingTop: 8 },
});