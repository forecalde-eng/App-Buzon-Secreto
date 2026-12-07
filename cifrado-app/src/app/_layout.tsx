import { Stack } from 'expo-router';

// [ARQ-03, UI-01] Navegación mínima de 3 pantallas con expo-router
export default function RootLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#0F172A' },
        headerTintColor: '#F8FAFC',
        headerTitleStyle: { fontWeight: '600' },
        headerBackTitle: 'Inicio',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Buzón Secreto' }} />
      <Stack.Screen name="enviar" options={{ title: 'Enviar mensaje' }} />
      <Stack.Screen name="recibir" options={{ title: 'Recibir mensaje' }} />
    </Stack>
  );
}
