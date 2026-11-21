import type { ReactNode } from 'react';
import { router } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, fonts, NeoButton, surface } from '../components/club-ui';

const specials = [
  { mark: 'J', name: 'Jack', color: colors.yellow, rule: 'A wild card you can play on any card during normal play. Choose the suit the next player must follow.' },
  { mark: '7♥', name: '7 of Hearts', color: colors.pink, rule: 'A wild card that immediately wins and ends the round. Any cards left in your hand still count toward your score.' },
  { mark: '2', name: 'Two', color: colors.orange, rule: 'The next player draws 2 or plays another 2, adding 2 to the penalty each time.' },
  { mark: 'A♠', name: 'Ace of Spades', color: colors.purple, rule: 'The next player draws 5 or plays any Ace to pass the penalty on. The penalty stays at 5 cards.' },
  { mark: '8', name: 'Eight', color: colors.teal, rule: 'The next player skips their turn unless they respond with another 8, passing the skip on.' },
];

const points = [
  { cards: '7 of Hearts, Ace of Spades', value: 100 },
  { cards: '2, 8, Jack', value: 30 },
  { cards: 'Other Aces', value: 20 },
  { cards: '10, Queen, King', value: 10 },
  { cards: '3, 4, 5, 6, 9, other 7s', value: 5 },
];

function SectionCard({ number, title, children }: {
  number: number;
  title: string;
  children: ReactNode;
}) {
  return (
    <View>
      <View style={surface.shadow} />
      <View style={[surface.outline, styles.section]}>
        <Text accessibilityRole="header" style={styles.sectionTitle}>{number}. {title}</Text>
        {children}
      </View>
    </View>
  );
}

function RuleList({ items }: { items: string[] }) {
  return items.map((item) => (
    <View key={item} style={styles.bullet}>
      <Text accessible={false} style={styles.body}>•</Text>
      <Text style={[styles.body, styles.grow]}>{item}</Text>
    </View>
  ));
}

export default function RulesScreen() {
  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.back}>
        <NeoButton label="Back to Home" color={colors.yellow}
          icon={<ArrowLeft size={20} color={colors.ink} />}
          onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
      </View>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.content}>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>HOW TO PLAY</Text>
            <Text style={styles.subtitle}>THE RULES OF 502</Text>
          </View>

          <SectionCard number={1} title="Goal">
            <Text style={styles.body}>Shed your cards before your opponents. Cards left in your hand count as penalty points. Players are eliminated at 502 points, subject to round-winner protection. The last player standing wins.</Text>
          </SectionCard>

          <SectionCard number={2} title="Setup">
            <RuleList items={[
              'Play with 2–6 players and a standard 52-card deck with no jokers.',
              'Deal 7 cards to each active player.',
              'Start with a neutral discard. A 2, Jack, any Ace, or the 7 of Hearts cannot start the round.',
            ]} />
          </SectionCard>

          <SectionCard number={3} title="Your Turn">
            <RuleList items={[
              'Play one card matching the top discard by suit or value, or draw one card.',
              'You may draw even if you already have a playable card.',
              'Drawing ends your turn immediately, even if you can play the card you drew.',
            ]} />
          </SectionCard>

          <SectionCard number={4} title="Special Cards">
            <Text style={[styles.body, styles.notice]}>Resolve pending penalties first. A Jack or 7 of Hearts cannot cancel a pending 2, Ace, or 8 penalty.</Text>
            {specials.map(({ mark, name, rule, color }) => (
              <View key={name} style={styles.special}>
                <View accessible={false} style={[surface.outline, styles.rank, { backgroundColor: color }]}>
                  <Text accessible={false} style={styles.rankText}>{mark}</Text>
                </View>
                <View style={styles.grow}>
                  <Text style={styles.bold}>{name}</Text>
                  <Text style={styles.body}>{rule}</Text>
                </View>
              </View>
            ))}
          </SectionCard>

          <SectionCard number={5} title="Ending a Round">
            <RuleList items={[
              'Empty your hand to end the round and score 0.',
              'Play the 7 of Hearts to end the round immediately. Score any cards you still hold.',
              'If the final card is a 2 or Ace of Spades, the next player draws the penalty before scoring and cannot counter it.',
              'If the draw pile runs out, reshuffle the discard pile and leave its top card in place.',
            ]} />
          </SectionCard>

          <SectionCard number={6} title="Card Points">
            <View style={[styles.pointRow, styles.tableHeading]}>
              <Text style={[styles.bold, styles.grow]}>CARD</Text>
              <Text style={styles.bold}>POINTS</Text>
            </View>
            {points.map(({ cards, value }) => (
              <View key={cards} style={styles.pointRow}>
                <Text style={[styles.body, styles.grow]}>{cards}</Text>
                <Text accessibilityLabel={`${value} points`} style={styles.bold}>{value}</Text>
              </View>
            ))}
          </SectionCard>

          <SectionCard number={7} title="Elimination">
            <RuleList items={[
              'Add each round’s penalty points to your total. Players at 502 or more are eliminated.',
              'The round winner is protected from elimination that round, even at 502 or more.',
              'The last remaining player wins. If everyone crosses 502 together, the lowest total wins, subject to the round winner’s protection.',
            ]} />
          </SectionCard>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  back: { width: '100%', maxWidth: 590, alignSelf: 'center', paddingTop: 12, paddingBottom: 10, paddingHorizontal: 23 },
  scroll: { paddingHorizontal: 23, paddingTop: 19, paddingBottom: 30 },
  content: { width: '100%', maxWidth: 544, alignSelf: 'center', paddingRight: 4, gap: 17 },
  heading: { marginBottom: 5 },
  title: { fontFamily: fonts.title, fontSize: 37, color: colors.ink },
  subtitle: { fontFamily: fonts.bold, fontSize: 15, color: colors.ink, letterSpacing: 1 },
  section: { backgroundColor: colors.white, padding: 15, gap: 10 },
  sectionTitle: { fontFamily: fonts.title, fontSize: 18, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 15, lineHeight: 22, color: colors.ink },
  bold: { fontFamily: fonts.bold, fontSize: 15, lineHeight: 22, color: colors.ink },
  grow: { flex: 1 },
  bullet: { flexDirection: 'row', gap: 8 },
  notice: { backgroundColor: colors.cream, borderRadius: 8, padding: 10, fontFamily: fonts.bold },
  special: { flexDirection: 'row', alignItems: 'flex-start', gap: 11, paddingVertical: 4 },
  rank: { width: 46, minHeight: 46, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  rankText: { fontFamily: fonts.bold, fontSize: 17, color: colors.ink },
  pointRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12, paddingHorizontal: 8 },
  tableHeading: { backgroundColor: colors.cream, borderRadius: 8, paddingVertical: 6 },
});
