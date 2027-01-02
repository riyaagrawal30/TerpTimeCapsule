import { useEffect, useState, type PropsWithChildren } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

import { shellTheme } from '@/components/ui/capshell';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const colors = [shellTheme.colors.accent, shellTheme.colors.gold, shellTheme.colors.lavender, shellTheme.colors.peach];
const particles = Array.from({ length: 24 }, (_, i) => ({
  x: Math.cos(i * 2.4) * (70 + (i % 5) * 25),
  y: Math.sin(i * 2.4) * (55 + (i % 4) * 18) - 35,
  color: colors[i % colors.length],
  star: i % 4 === 0,
  turn: i % 2 ? '180deg' : '-180deg',
}));

export function Celebration({ active, children }: PropsWithChildren<{ active: boolean }>) {
  const reduced = useReducedMotion();
  const [burst] = useState(() => new Animated.Value(0));
  const [replay, setReplay] = useState(0);
  useEffect(() => {
    burst.setValue(0);
    if (!active || reduced) return;
    const animation = Animated.timing(burst, { toValue: 1, duration: 1500, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, burst, replay]);

  return <View style={styles.stage}>
    {active && !reduced && <View pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={styles.layer}>
      {particles.map((particle, i) => <Animated.View key={i} style={[styles.particle, {
        opacity: burst.interpolate({ inputRange: [0, 0.08, 0.68, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: burst.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, particle.x * 0.8, particle.x] }) },
          { translateY: burst.interpolate({ inputRange: [0, 0.55, 1], outputRange: [0, particle.y, particle.y + 85] }) },
          { rotate: burst.interpolate({ inputRange: [0, 1], outputRange: ['0deg', particle.turn] }) },
        ],
      }]}>
        {particle.star ? <Text style={[styles.star, { color: particle.color }]}>✦</Text>
          : <View style={[styles.confetti, { backgroundColor: particle.color }]} />}
      </Animated.View>)}
    </View>}
    {children}
    {!reduced && <Pressable accessibilityRole="button" onPress={() => setReplay((n) => n + 1)} style={styles.replay}>
      <Text style={styles.replayText}>↻ Replay confetti</Text>
    </Pressable>}
  </View>;
}

const styles = StyleSheet.create({
  stage: { gap: 12, position: 'relative' },
  layer: { position: 'absolute', top: 90, left: 0, right: 0, height: 1, alignItems: 'center' },
  particle: { position: 'absolute' },
  confetti: { width: 7, height: 13, borderRadius: 2 },
  star: { fontSize: 18 },
  replay: { alignSelf: 'flex-start', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 18, backgroundColor: shellTheme.colors.surface },
  replayText: { color: shellTheme.colors.accent, fontWeight: '700', fontSize: 13 },
});
