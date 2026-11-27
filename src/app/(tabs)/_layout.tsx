import Ionicons from '@expo/vector-icons/Ionicons';
import type { ColorValue } from 'react-native';
import { Tabs } from 'expo-router';
import { useAuth } from '@/providers/auth';
import { colors, fonts } from '@/theme';

type Icone = keyof typeof Ionicons.glyphMap;
const icone = (nome: Icone) => ({ color, size }: { color: ColorValue; size: number }) => (
  <Ionicons name={nome} color={color as string} size={size} />
);

export default function TabsLayout() {
  const { perfil } = useAuth();
  const empresa = perfil?.papel === 'empresa';

  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.background },
        headerTintColor: colors.text,
        headerTitleStyle: { fontFamily: fonts.semibold },
        headerShadowVisible: false,
        tabBarStyle: { backgroundColor: colors.background, borderTopColor: colors.surface },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.medium },
        sceneStyle: { backgroundColor: colors.background },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: empresa ? 'Meus fretes' : 'Fretes', tabBarIcon: icone('cube-outline') }}
      />
      <Tabs.Screen
        name="publicar"
        options={{ title: 'Publicar', tabBarIcon: icone('add-circle-outline'), href: empresa ? undefined : null }}
      />
      <Tabs.Screen
        name="propostas"
        options={{ title: 'Propostas', tabBarIcon: icone('swap-horizontal-outline'), href: empresa ? null : undefined }}
      />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person-circle-outline') }} />
    </Tabs>
  );
}
