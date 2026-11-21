import { router } from 'expo-router';
import { ArrowRight, ArrowUpRight, History, Settings } from 'lucide-react-native';
import { Alert, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { colors, fonts, NeoButton, PlayingCard, ScreenContainer, surface } from '../components/club-ui';
import type { Card } from '../game/types';
import { liveRoutes } from '../navigation/routes';

const DevResultPreview = __DEV__ ? (require('../results/dev-preview') as typeof import('../results/dev-preview')).DevResultPreview : null;

const cards = [
  { card: { id: '7-hearts', rank: '7', suit: 'hearts' }, x: 16, y: 29, angle: '-19deg' },
  { card: { id: 'J-clubs', rank: 'J', suit: 'clubs' }, x: 70, y: 14, angle: '-6deg' },
  { card: { id: 'A-spades', rank: 'A', suit: 'spades' }, x: 127, y: 14, angle: '6deg' },
  { card: { id: '2-diamonds', rank: '2', suit: 'diamonds' }, x: 181, y: 30, angle: '19deg' },
] satisfies { card: Card; x: number; y: number; angle: string }[];

function CardFan({ scale }: { scale: number }) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      style={[styles.fan, { width: 282 * scale, height: 168 * scale }]}
    >
      {cards.map(({ card, x, y, angle }) => (
        <PlayingCard key={card.id} card={card} scale={scale} style={{
          position: 'absolute', left: x * scale, top: y * scale,
          transform: [{ rotate: angle }],
        }} />
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const scale = Math.min(1.12, (width - 52) / 282);

  return (
    <ScreenContainer>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          <View style={styles.hero}>
            <Text importantForAccessibility="no" style={[styles.spark, styles.leftSpark]}>✳</Text>
            <Text importantForAccessibility="no" style={[styles.spark, styles.rightSpark]}>✧</Text>
            <View style={styles.sticker}>
              <View style={surface.shadow} />
              <View style={[surface.outline, styles.stickerFace]}>
                <Text accessibilityRole="header" accessibilityLabel="502 Card Club" maxFontSizeMultiplier={1.2} style={styles.logo}>502</Text>
              </View>
            </View>
            <Text accessible={false} style={styles.club}>CARD CLUB</Text>
            <Text style={styles.tagline}>PLAY SMART. DROP FAST.{ '\n' }LAST PLAYER STANDING WINS.</Text>
          </View>

          <CardFan scale={scale} />

          <View style={styles.actions}>
            <NeoButton label="Play" color={colors.orange} icon={<ArrowUpRight size={20} color={colors.ink} />}
              onPress={() => Alert.alert('Coming soon', 'Gameplay is coming soon.')} />
            <NeoButton label="Rules" color={colors.teal} icon={<ArrowRight size={20} color={colors.ink} />}
              onPress={() => router.navigate(liveRoutes.Rules)} />
            <NeoButton label="History" color={colors.yellow} icon={<History size={19} color={colors.ink} />}
              onPress={() => router.navigate(liveRoutes.History)} />
            <NeoButton label="Settings" color={colors.purple} icon={<Settings size={19} color={colors.ink} />}
              onPress={() => router.navigate(liveRoutes.Settings)} />
            {DevResultPreview && <DevResultPreview />}
          </View>

          <Text style={styles.footer}>2–6 PLAYERS · 7 CARDS EACH · 502 POINTS</Text>
        </View>
      </ScrollView>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: 23, paddingTop: 28, paddingBottom: 18 },
  content: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center', alignItems: 'center', justifyContent: 'space-between', gap: 25 },
  hero: { width: '100%', alignItems: 'center', paddingTop: 10 },
  sticker: { transform: [{ rotate: '-5deg' }] },
  stickerFace: { backgroundColor: colors.yellow, paddingHorizontal: 15 },
  logo: { fontFamily: fonts.title, fontSize: 86, color: colors.ink, includeFontPadding: false },
  club: { marginTop: 12, fontFamily: fonts.title, fontSize: 23, color: colors.ink },
  tagline: { marginTop: 6, textAlign: 'center', fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  spark: { position: 'absolute', color: colors.decoration, fontSize: 22 },
  leftSpark: { left: 2, top: 36 },
  rightSpark: { right: 3, top: 87 },
  fan: { alignSelf: 'center' },
  actions: { width: '100%', paddingRight: 4, gap: 11 },
  footer: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center' },
});
