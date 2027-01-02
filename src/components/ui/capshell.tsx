import { useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { shellTheme } from './theme';
export { shellTheme, shellType } from './theme';

export function ShellScreen({ children, scroll = true }: PropsWithChildren<{ scroll?: boolean }>) {
  return (
    <SafeAreaView style={styles.safe}>
      {scroll
        ? <ScrollView contentContainerStyle={styles.content}>{children}</ScrollView>
        : <View style={styles.full}>{children}</View>}
    </SafeAreaView>
  );
}

export function ShellCard({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function ShellButton({ label, onPress, disabled = false, secondary = false, testID }: {
  label: string; onPress: () => void; disabled?: boolean; secondary?: boolean; testID?: string;
}) {
  const reduced = useReducedMotion();
  const [scale] = useState(() => new Animated.Value(1));
  useEffect(() => () => scale.stopAnimation(), [scale]);
  function animate(toValue: number) {
    if (!reduced) Animated.spring(scale, { toValue, friction: 5, tension: 180, useNativeDriver: true }).start();
  }
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
    <Pressable testID={testID} accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled}
      onPress={onPress} onPressIn={() => animate(0.97)} onPressOut={() => animate(1)}
      style={({ pressed }) => [styles.button, secondary && styles.secondary, disabled && styles.disabled, pressed && styles.pressed]}>
      <Text style={[styles.buttonText, secondary && styles.secondaryText]}>{label}</Text>
    </Pressable>
    </Animated.View>
  );
}

export function ShellChoice({ label, checked, onChange, disabled = false, testID }: {
  label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean; testID?: string;
}) {
  return (
    <Pressable testID={testID} accessibilityRole="checkbox" accessibilityState={{ checked, disabled }}
      disabled={disabled} onPress={() => onChange(!checked)}
      style={({ pressed }) => [styles.choice, pressed && styles.pressed]}>
      <Text style={styles.choiceLabel}>{label}</Text>
      <View style={[styles.box, checked && styles.checked]}>
        {checked && <Text style={styles.check}>✓</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shellTheme.colors.background },
  full: { flex: 1 },
  content: { width: '100%', maxWidth: 680, alignSelf: 'center', padding: 24, paddingBottom: 96, gap: 16 },
  card: {
    backgroundColor: shellTheme.colors.surface, borderColor: shellTheme.colors.line, borderWidth: 1,
    borderRadius: shellTheme.radius.card, padding: shellTheme.spacing.lg, gap: shellTheme.spacing.sm,
  },
  button: {
    backgroundColor: shellTheme.colors.accent, borderRadius: shellTheme.radius.button,
    paddingHorizontal: 18, paddingVertical: 14, minHeight: 48, alignItems: 'center', justifyContent: 'center',
  },
  secondary: { backgroundColor: shellTheme.colors.surface, borderWidth: 1, borderColor: shellTheme.colors.line },
  buttonText: { color: shellTheme.colors.white, fontSize: 16, fontWeight: '600', textAlign: 'center' },
  secondaryText: { color: shellTheme.colors.ink },
  choice: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    gap: 12, borderBottomWidth: 1, borderBottomColor: shellTheme.colors.line },
  choiceLabel: { flex: 1, color: shellTheme.colors.ink, fontSize: 16 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: shellTheme.colors.accent,
    alignItems: 'center', justifyContent: 'center' },
  checked: { backgroundColor: shellTheme.colors.accent },
  check: { color: shellTheme.colors.white, fontWeight: '700', fontSize: 16 },
  disabled: { opacity: 0.55 },
  pressed: { opacity: 0.75 },
});
