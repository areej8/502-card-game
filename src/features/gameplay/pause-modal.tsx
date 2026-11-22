/**
 * PauseModal: Resume / Restart / Quit overlay for Gameplay.
 * Restart and Quit ask for confirmation before discarding progress.
 * Purely presentational: the parent decides what each action does.
 */
import { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import { colors, fonts, NeoButton, surface } from '../../components/club-ui';

type Props = {
  visible: boolean;
  onResume: () => void;
  onRestart: () => void;
  onQuit: () => void;
};

export function PauseModal({ visible, onResume, onRestart, onQuit }: Props) {
  const [confirm, setConfirm] = useState<'restart' | 'quit' | null>(null);

  useEffect(() => {
    if (!visible) setConfirm(null);
  }, [visible]);

  const confirming = confirm !== null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => (confirming ? setConfirm(null) : onResume())}>
      <View style={styles.backdrop}>
        <View>
          <View style={surface.shadow} />
          <View style={[surface.outline, styles.card]}>
            <Text accessibilityRole="header" style={styles.title}>{confirming ? 'ARE YOU SURE?' : 'PAUSED'}</Text>
            {confirming ? (
              <>
                <Text style={styles.body}>
                  {confirm === 'restart' ? 'Restarting discards this match and deals a new one.' : 'Quitting discards this unfinished match.'}
                </Text>
                <NeoButton
                  label={confirm === 'restart' ? 'Yes, restart' : 'Yes, quit'}
                  color={colors.orange}
                  onPress={confirm === 'restart' ? onRestart : onQuit}
                />
                <NeoButton label="Cancel" color={colors.teal} onPress={() => setConfirm(null)} />
              </>
            ) : (
              <>
                <NeoButton label="Resume" color={colors.teal} onPress={onResume} />
                <NeoButton label="Restart" color={colors.yellow} onPress={() => setConfirm('restart')} />
                <NeoButton label="Quit" color={colors.orange} onPress={() => setConfirm('quit')} />
              </>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: '#1A1A1A99', justifyContent: 'center', paddingHorizontal: 32 },
  card: { backgroundColor: colors.cream, padding: 20, gap: 12 },
  title: { fontFamily: fonts.title, fontSize: 28, color: colors.ink, textAlign: 'center' },
  body: { fontFamily: fonts.bold, fontSize: 14, color: colors.ink, textAlign: 'center' },
});