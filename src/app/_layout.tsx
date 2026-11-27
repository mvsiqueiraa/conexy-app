import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  useFonts,
} from '@expo-google-fonts/montserrat';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Carregando } from '@/components/ui';
import { ConfigurarSupabase } from '@/components/configurar-supabase';
import { supabaseConfigurado } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/providers/auth';
import { colors, fonts } from '@/theme';

function Navegacao() {
  const { carregando, session, perfil } = useAuth();
  if (carregando) return <Carregando />;

  const logado = Boolean(session);
  const comPerfil = logado && Boolean(perfil);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.semibold },
        contentStyle: { backgroundColor: colors.background },
        headerShadowVisible: false,
      }}
    >
      <Stack.Protected guard={!logado}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
        <Stack.Screen name="cadastro" options={{ title: 'Criar conta' }} />
      </Stack.Protected>

      <Stack.Protected guard={logado && !comPerfil}>
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={comPerfil}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="frete/[id]" options={{ title: 'Frete' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontesProntas] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {!fontesProntas ? (
        <Carregando />
      ) : !supabaseConfigurado ? (
        <ConfigurarSupabase />
      ) : (
        <AuthProvider>
          <Navegacao />
        </AuthProvider>
      )}
    </SafeAreaProvider>
  );
}
