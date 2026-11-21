import { router } from 'expo-router';
import { ArrowRight, ArrowUpRight, Settings } from 'lucide-react-native';
import { Alert, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, NeoButton, surface } from '../components/club-ui';

const cards = [
  { rank: '7', suit: '♥', x: 16, y: 29, angle: '-19deg', color: colors.red },
  { rank: 'J', suit: '♣', x: 70, y: 14, angle: '-6deg', color: colors.ink },
  { rank: 'A', suit: '♠', x: 127, y: 14, angle: '6deg', color: colors.ink },
  { rank: '2', suit: '♦', x: 181, y: 30, angle: '19deg', color: colors.red },
];

function CardFan({ scale }: { scale: number }) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      pointerEvents="none"
      style={[styles.fan, { width: 282 * scale, height: 168 * scale }]}
    >
      {cards.map(({ rank, suit, x, y, angle, color }) => (
        <View key={rank} style={{
          position: 'absolute', left: x * scale, top: y * scale,
          width: 85 * scale, height: 124 * scale, transform: [{ rotate: angle }],
        }}>
          <View style={[surface.shadow, styles.cardCorners]} />
          <View style={[surface.outline, styles.cardCorners, styles.card]}>
            <Text allowFontScaling={false} style={[styles.corner, styles.topCorner, { color, fontSize: 16 * scale, lineHeight: 17 * scale }]}>
              {rank}{'\n'}{suit}
            </Text>
            <Text allowFontScaling={false} style={{ color, fontSize: 47 * scale }}>{suit}</Text>
            <Text allowFontScaling={false} style={[styles.corner, styles.bottomCorner, { color, fontSize: 16 * scale, lineHeight: 17 * scale }]}>
              {rank}{'\n'}{suit}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export default function HomeScreen() {
  const { width } = useWindowDimensions();
  const scale = Math.min(1.12, (width - 52) / 282);

  return (
    <SafeAreaView style={styles.screen}>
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
              onPress={() => router.navigate('/rules')} />
            <NeoButton label="Settings" color={colors.purple} icon={<Settings size={19} color={colors.ink} />}
              onPress={() => Alert.alert('Coming soon', 'Settings are coming soon.')} />
          </View>

          <Text style={styles.footer}>2–6 PLAYERS · 7 CARDS EACH · 502 POINTS</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  scroll: { flexGrow: 1, paddingHorizontal: 23, paddingTop: 28, paddingBottom: 18 },
  content: { flexGrow: 1, width: '100%', maxWidth: 430, alignSelf: 'center', alignItems: 'center', justifyContent: 'space-between', gap: 25 },
  hero: { width: '100%', alignItems: 'center', paddingTop: 10 },
  sticker: { transform: [{ rotate: '-5deg' }] },
  stickerFace: { backgroundColor: colors.yellow, paddingHorizontal: 15 },
  logo: { fontFamily: fonts.title, fontSize: 86, color: colors.ink, includeFontPadding: false },
  club: { marginTop: 12, fontFamily: fonts.title, fontSize: 23, color: colors.ink },
  tagline: { marginTop: 6, textAlign: 'center', fontFamily: fonts.bold, fontSize: 14, color: colors.ink },
  spark: { position: 'absolute', color: '#E5D7AB', fontSize: 22 },
  leftSpark: { left: 2, top: 36 },
  rightSpark: { right: 3, top: 87 },
  fan: { alignSelf: 'center' },
  cardCorners: { borderRadius: 11 },
  card: { flex: 1, backgroundColor: colors.white, alignItems: 'center', justifyContent: 'center' },
  corner: { position: 'absolute', textAlign: 'center', fontFamily: fonts.bold, includeFontPadding: false },
  topCorner: { top: 5, left: 5 },
  bottomCorner: { bottom: 5, right: 5, transform: [{ rotate: '180deg' }] },
  actions: { width: '100%', paddingRight: 4, gap: 11 },
  footer: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center' },
});
