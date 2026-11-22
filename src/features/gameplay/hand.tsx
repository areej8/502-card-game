/**
 * Hand: renders the human player's cards in a single row.
 * Cards overlap so the whole hand fits the screen width; if the hand grows too
 * large (e.g. after penalty draws), it scrolls horizontally inside this area
 * only. Newly arrived cards animate in (staggered when dealt together).
 * Legality and press handling come from the parent (engine-driven);
 * this component contains no game rules.
 */
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { PlayingCard } from '../../components/club-ui';
import { cardDimensions } from '../../components/theme';
import type { Card, CardId } from '../../game/types';
import { EnterMotion } from './motion';

const CARD_W = 85 ;
const CARD_H = 124 ;
const SHADOW = 6;
const GAP = 8;
const MIN_STEP = 30;
const DEAL_STAGGER_MS = 70;

type HandProps = {
  cards: readonly Card[];
  selectedId?: CardId | null;
  isPlayable?: (card: Card) => boolean;
  onCardPress?: (card: Card) => void;
};

export function Hand({ cards, selectedId = null, isPlayable = () => true, onCardPress }: HandProps) {
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width - SHADOW);

  // Cards seen in the previous render; anything else is newly dealt or drawn.
  const known = useRef<Set<string>>(new Set());
  const freshIds = cards.filter((c) => !known.current.has(c.id)).map((c) => c.id);
  useEffect(() => {
    if (width > 0) known.current = new Set(cards.map((c) => c.id));
  }, [cards, width]);

  const n = cards.length;
  const naturalStep = CARD_W + GAP;
  const fitStep = n > 1 ? (width - CARD_W) / (n - 1) : 0;
  const step = n <= 1 ? 0 : Math.min(naturalStep, fitStep);
  const needsScroll = n > 1 && fitStep < MIN_STEP;
  const effectiveStep = needsScroll ? MIN_STEP : step;
  const totalWidth = n === 0 ? 0 : CARD_W + (n - 1) * effectiveStep + SHADOW;

  const row = (
    <View style={{ width: totalWidth, height: CARD_H + SHADOW }}>
      {cards.map((card, i) => {
        const playable = isPlayable(card);
        const freshIndex = freshIds.indexOf(card.id);
        return (
          <EnterMotion
            key={card.id}
            delay={freshIds.length > 1 && freshIndex >= 0 ? freshIndex * DEAL_STAGGER_MS : 0}
            fromY={-70}
            style={{
              position: 'absolute',
              left: i * effectiveStep,
              top: card.id === selectedId ? 0 : SHADOW,
              zIndex: i,
            }}
          >
            <PlayingCard
              card={card}
              selected={card.id === selectedId}
              disabled={!playable}
              onPress={playable && onCardPress ? () => onCardPress(card) : undefined}
            />
          </EnterMotion>
        );
      })}
    </View>
  );

  return (
    <View onLayout={onLayout} style={styles.wrap}>
      {width > 0 &&
        (needsScroll ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>{row}</ScrollView>
        ) : (
          <View style={{ alignItems: 'center' }}>{row}</View>
        ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { width: '100%', paddingTop: SHADOW },
});