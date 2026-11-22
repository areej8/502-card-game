import { Bungee_400Regular } from '@expo-google-fonts/bungee';
import { SpaceGrotesk_500Medium, SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { colors } from '../components/theme';
import { RecordMatchLog } from '../features/gameplay/match-log';
import { GameProvider } from '../game/game-context';
import { RecordCompletion } from '../history/record-completion';
import { useEffect } from 'react';
import { startMusic } from '../audio/music';

export default function RootLayout() {
  const [loaded, error] = useFonts({ Bungee_400Regular, SpaceGrotesk_500Medium, SpaceGrotesk_700Bold });

    useEffect(() => {
    startMusic();
  }, []);
  
  if (!loaded && !error) {
    return <View style={{ flex: 1, backgroundColor: colors.cream }} />;
  }

  return (
    <GameProvider>
      <RecordMatchLog />
      <RecordCompletion />
      <StatusBar style="dark" />
      <Stack screenOptions={{
        headerShown: false,
        animation: 'none',
        contentStyle: { backgroundColor: colors.cream },
      }} />
    </GameProvider>
  );
}
