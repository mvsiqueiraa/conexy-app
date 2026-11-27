import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextProps,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { nomeStatus } from '@/lib/format';
import type { FreteStatus } from '@/lib/types';
import { colors, fonts, radius, space, type } from '@/theme';

type Variant = keyof typeof type;

export function T({ v = 'body', style, ...rest }: TextProps & { v?: Variant }) {
  return <Text {...rest} style={[type[v], style]} />;
}

export function Screen({
  children,
  scroll = true,
  padded = true,
}: {
  children: ReactNode;
  scroll?: boolean;
  padded?: boolean;
}) {
  const inner = padded ? { padding: space.lg, gap: space.lg } : undefined;
  return (
    <SafeAreaView style={s.screen} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={[inner, { paddingBottom: space.xxl }]} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={[{ flex: 1 }, inner]}>{children}</View>
      )}
    </SafeAreaView>
  );
}

/** Traço cobre da assinatura — usado embaixo de títulos curtos. */
export function Traco() {
  return <View style={s.traco} />;
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  loading,
  disabled,
  style,
}: {
  title: string;
  onPress?: () => void;
  kind?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const off = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={off}
      style={({ pressed }) => [s.btn, s[`btn_${kind}`], off && { opacity: 0.5 }, pressed && { opacity: 0.8 }, style]}
    >
      {loading ? (
        <ActivityIndicator color={kind === 'primary' ? colors.textOnAccent : colors.text} />
      ) : (
        <Text style={[s.btnText, kind === 'primary' && { color: colors.textOnAccent }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Field({ label, hint, ...props }: TextInputProps & { label: string; hint?: string }) {
  return (
    <View style={{ gap: space.xs }}>
      <T v="small" style={{ color: colors.text, fontFamily: fonts.medium }}>
        {label}
      </T>
      <TextInput placeholderTextColor={colors.placeholder} {...props} style={[s.input, props.multiline && { minHeight: 88, textAlignVertical: 'top' }, props.style]} />
      {hint ? <T v="small">{hint}</T> : null}
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  if (onPress)
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [s.card, pressed && { borderColor: colors.link }, style]}>
        {children}
      </Pressable>
    );
  return <View style={[s.card, style]}>{children}</View>;
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && s.chipActive]} accessibilityState={{ selected: active }}>
      <Text style={[s.chipText, active && { color: colors.textOnAccent }]}>{label}</Text>
    </Pressable>
  );
}

const corStatus: Record<FreteStatus, string> = {
  aberto: colors.link,
  em_negociacao: colors.warning,
  confirmado: colors.accent,
  em_transito: colors.accent,
  entregue: colors.success,
  concluido: colors.success,
  cancelado: colors.danger,
};

export function StatusBadge({ status }: { status: FreteStatus }) {
  return (
    <View style={[s.badge, { borderColor: corStatus[status] }]}>
      <View style={[s.dot, { backgroundColor: corStatus[status] }]} />
      <Text style={[s.badgeText, { color: corStatus[status] }]}>{nomeStatus[status]}</Text>
    </View>
  );
}

export function Row({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, flexWrap: 'wrap' }, style]}>{children}</View>;
}

export function Vazio({ titulo, texto }: { titulo: string; texto?: string }) {
  return (
    <View style={{ alignItems: 'center', padding: space.xxl, gap: space.sm }}>
      <T v="subtitle">{titulo}</T>
      {texto ? <T v="small" style={{ textAlign: 'center' }}>{texto}</T> : null}
    </View>
  );
}

export function Carregando() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
      <ActivityIndicator color={colors.accent} size="large" />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  traco: { width: 40, height: 3, borderRadius: 2, backgroundColor: colors.detail },
  btn: { minHeight: 50, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.lg },
  btn_primary: { backgroundColor: colors.accent },
  btn_secondary: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  btn_ghost: { backgroundColor: 'transparent' },
  btn_danger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colors.danger },
  btnText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  input: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
    color: colors.text,
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'transparent',
    padding: space.lg,
    gap: space.sm,
  },
  chip: {
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceMuted,
  },
  chipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  chipText: { fontFamily: fonts.medium, fontSize: 13, color: colors.text },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  dot: { width: 6, height: 6, borderRadius: 3 },
  badgeText: { fontFamily: fonts.semibold, fontSize: 12 },
});
