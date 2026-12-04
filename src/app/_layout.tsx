
import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // Mantém o cabeçalho próprio das tuas telas
      }}
    />
  );
}