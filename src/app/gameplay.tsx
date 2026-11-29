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
 * - Music: starts when a match exists and keeps playing through Round Results;
 *   it is stopped on quit (and on Home / Setup).
 * No game rules live here; legality always comes from the engine.
 */
import { Redirect, router, useFocusEffect, useIsFocused } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CardBack, colors, fonts, NeoButton, PlayingCard, ScreenContainer , surface  } from '../components/club-ui';
import { ChatTab } from '../features/gameplay/chat-tab';
import { Hand } from '../features/gameplay/hand';
import { suitSymbol } from '../features/gameplay/match-log';
import { Panel } from '../features/gameplay/panel';
import { ScoresTab } from '../features/gameplay/scores-tab';
import { TabBar, type TabKey } from '../features/gameplay/tab-bar';
import { getBotDecision } from '../game/bots';
import { useGame } from '../game/game-context';
import type { CardId, Suit } from '../game/types';
import { gameplayRedirect, routes } from '../navigation/routes';
import { PauseModal } from '../features/gameplay/pause-modal';
import { EnterMotion } from '../features/gameplay/motion';
import { Layers, Pause, Play } from 'lucide-react-native';
import { hardShadowOffset } from '../components/theme';
import { startMusic } from '../audio/music';

const BOT_DELAY_MS = 900;
const suitColor: Record<Suit, string> = {
  hearts: colors.pink, diamonds: colors.pink, clubs: colors.teal, spades: colors.teal,
};

export default function GameplayScreen() {
  const { state, dispatch, activePlayer, legalActions, playableCards, currentPenalty, topDiscard } = useGame();
  const [tab, setTab] = useState<TabKey>('game');
  const [selection, setSelection] = useState<{ id: CardId; revision: number } | null>(null);
  const selectedId = selection?.revision === state?.revision ? selection?.id : undefined;
  const [paused, setPaused] = useState(false);
  const focused = useIsFocused();
  const hasMatch = !!state;

  // Start music once a match exists. No cleanup on purpose: music must survive
  // navigation to Round Results. quitMatch (and Home / Setup) stop it.
  useEffect(() => {
    if (hasMatch) startMusic();
  }, [hasMatch]);

  const inPlay = state?.phase === 'turn' || state?.phase === 'choose-suit';
  const active = inPlay && !paused && focused;
  const humanTurn = active && activePlayer?.kind === 'human';

  // Android back opens the pause menu during play.
  useFocusEffect(useCallback(() => {
    if (!inPlay) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setPaused(true);
      return true;
    });
    return () => sub.remove();
  }, [inPlay]));

  // Cancel the pending turn on blur, pause, or any accepted transition.
  useFocusEffect(useCallback(() => {
    if (!state || !inPlay || paused || activePlayer?.kind !== 'bot') return;
    const timer = setTimeout(() => {
      const action = getBotDecision(state);
      if (action) dispatch(action);
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
  }, [activePlayer?.kind, dispatch, inPlay, paused, state]));

  const playableIds = useMemo(() => new Set(playableCards.map((c) => c.id)), [playableCards]);

  const destination = gameplayRedirect(state?.phase);
  if (destination) return <Redirect href={destination} />;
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
  const demandedRed = state.demandedSuit === 'hearts' || state.demandedSuit === 'diamonds';

  const gameTab = (
    <View style={styles.gameWrap}>
      {/* Fixed header: stays out of the ScrollView so it never clips */}
      <View style={styles.headerRow}>
        <Text accessibilityRole="header" style={styles.header}>ROUND {state.round}</Text>
        {inPlay ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Pause game" onPress={() => setPaused(true)}>
            {({ pressed }) => (
              <>
                {!pressed && <View style={surface.shadow} />}
                <View style={[surface.outline, styles.pauseBtn, pressed && styles.pressed]}>
                  <Pause size={20} color={colors.ink} />
                </View>
              </>
            )}
          </Pressable>
        ) : null}
      </View>

      <ScrollView contentContainerStyle={styles.gameScroll} showsVerticalScrollIndicator={false}>
        <View style={styles.strip}>
          {state.players.map((p) => (
            <Panel
              key={p.id}
              style={styles.stripCell}
              color={p.id === state.currentPlayerId ? colors.yellow : colors.white}
            >
             <View style={styles.stripInner}>
                <Text style={styles.name} numberOfLines={1}>
                  {p.name}{p.kind === 'human' ? ' (YOU)' : ''}
                </Text>
                <View style={styles.scoreRow}>
                  <Text style={styles.score} adjustsFontSizeToFit numberOfLines={1} minimumFontScale={0.6}>
                    {p.total}
                  </Text>
                  <Text style={styles.small}>PTS</Text>
                </View>
                <View style={styles.chip}>
                  <Text style={styles.chipText}>{p.hand.length} CARDS</Text>
                </View>
</View>
            </Panel>
          ))}
        </View>

        {inPlay ? (
          <View style={styles.pillRow}>
            <Panel color={humanTurn ? colors.orange : colors.teal}>
              <View style={styles.pillInner}>
                <Text accessibilityLiveRegion="polite" style={styles.status}>{status}</Text>
              </View>
            </Panel>
            {penaltyText ? (
              <Panel color={colors.pink}>
                <View style={styles.pillInner}>
                  <Text style={styles.small}>{penaltyText}</Text>
                </View>
              </Panel>
            ) : null}
          </View>
        ) : null}

        {/* Table mat */}
        <View style={styles.matWrap}>
          <View style={surface.shadow} />
          <View style={[surface.outline, styles.mat]}>
            <View style={styles.pile}>
              <CardBack size="small" />
              <Text style={styles.small}>DRAW · {state.drawPile.length}</Text>
            </View>
            <View style={styles.pile}>
              {topDiscard ? (
                <EnterMotion key={topDiscard.id} fromY={-30} fromScale={1.2} duration={200}>
                  <PlayingCard card={topDiscard} size="small" />
                </EnterMotion>
              ) : null}
              {state.demandedSuit ? (
                <View style={styles.suitBadge}>
                  <Text style={[styles.suitText, { color: demandedRed ? colors.red : colors.ink }]}>
                    SUIT {suitSymbol[state.demandedSuit]}
                  </Text>
                </View>
              ) : (
                <Text style={styles.small}>DISCARD</Text>
              )}
            </View>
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
                label={drawLabel}
                color={colors.teal}
                icon={<Layers size={18} color={colors.ink} />}
                disabled={!humanTurn || !drawAction}
                onPress={() => drawAction && dispatch(drawAction)}
              />
            </View>
            <View style={styles.actionCell}>
              <NeoButton
                label="Play"
                color={colors.orange}
                icon={<Play size={18} color={colors.ink} />}
                disabled={!humanTurn || !playAction}
                onPress={() => playAction && dispatch(playAction)}
              />
            </View>
          </View>
        )}

        <Hand
          cards={human?.hand ?? []}
          selectedId={selectedId ?? null}
          isPlayable={(card) => humanTurn && !choosingSuit && playableIds.has(card.id)}
          onCardPress={(card) => setSelection(current =>
            current?.id === card.id && current.revision === state.revision
              ? null
              : { id: card.id, revision: state.revision })}
        />
      </ScrollView>
    </View>
  );
function restartMatch() {
  if (!state) return;
  const players = state.players.map(({ id, name, kind }) => ({ id, name, kind }));
  const seed = Math.floor(Math.random() * 2 ** 31);
  dispatch({ type: 'RESTART_GAME', revision: state.revision, players, seed });
  setPaused(false); // bot timer was already cancelled; the new revision restarts the cycle
}

function quitMatch() {
  router.dismissTo(routes.Home);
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
  gameWrap: { flex: 1, gap: 10 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingRight: 4, paddingBottom: 4 },
  header: { fontFamily: fonts.title, fontSize: 26, color: colors.ink },
  pauseBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.yellow },
  pressed: { transform: [{ translateX: hardShadowOffset }, { translateY: hardShadowOffset }] },
  gameScroll: { flexGrow: 1, gap: 14, paddingRight: 4, paddingBottom: 6 },
  strip: { flexDirection: 'row', gap: 12 },
  stripCell: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 13, color: colors.ink },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  score: { fontFamily: fonts.title, fontSize: 26, color: colors.ink },
  chipText: { fontFamily: fonts.bold, fontSize: 11, color: colors.cream },
  stripInner: { paddingVertical: 10, paddingHorizontal: 12, gap: 6, alignItems: 'flex-start' },
  scoreRow: { flexDirection: 'row', alignItems: 'baseline', gap: 4, maxWidth: '100%' },
  chip: { backgroundColor: colors.ink, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  pillRow: { alignItems: 'center', gap: 8 },
  pillInner: { paddingVertical: 4, paddingHorizontal: 16, alignItems: 'center' },
  status: { fontFamily: fonts.title, fontSize: 14, color: colors.ink, textAlign: 'center' },

  matWrap: { marginRight: 4 },
  mat: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 30, paddingVertical: 12, backgroundColor: colors.decoration },
  pile: { alignItems: 'center', gap: 6 },
  suitBadge: { backgroundColor: colors.white, borderWidth: 2, borderColor: colors.ink, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2 },
  suitText: { fontFamily: fonts.title, fontSize: 13 },
  small: { fontFamily: fonts.bold, fontSize: 12, color: colors.ink, textAlign: 'center' },

  actions: { flexDirection: 'row', gap: 12 },
  actionCell: { flex: 1 },
  suitGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  suitCell: { width: '47%' },
});