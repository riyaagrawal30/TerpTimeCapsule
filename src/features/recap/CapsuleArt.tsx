import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { shellTheme } from '@/components/ui/theme';
import type { FillLevel } from '@/lib/types';

const images = [
  require('../../../assets/capshell/shell-0.png'),
  require('../../../assets/capshell/shell-1.png'),
  require('../../../assets/capshell/shell-2.png'),
  require('../../../assets/capshell/shell-3.png'),
  require('../../../assets/capshell/shell-4.png'),
  require('../../../assets/capshell/shell-5.png'),
] as const;

export function CapsuleArt({ level, interactive = false }: { level: FillLevel; interactive?: boolean }) {
  const reduced = useReducedMotion();
  const [bounce] = useState(() => new Animated.Value(0));
  const [appear] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (reduced) { appear.setValue(1); return; }
    appear.setValue(0);
    const animation = Animated.spring(appear, { toValue: 1, friction: 6, tension: 65, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [level, reduced, appear]);
  useEffect(() => () => bounce.stopAnimation(), [bounce]);
  function wiggle() {
    if (reduced) return;
    bounce.stopAnimation();
    bounce.setValue(0);
    Animated.sequence([
      Animated.timing(bounce, { toValue: 1, duration: 250, useNativeDriver: true }),
      Animated.timing(bounce, { toValue: 0, duration: 380, useNativeDriver: true }),
    ]).start();
  }
  const art = (
    <View style={styles.frame}>
      <Animated.View style={[styles.art, { transform: [
        { scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) },
        { rotate: bounce.interpolate({ inputRange: [0, 0.3, 0.65, 1], outputRange: ['0deg', '-5deg', '4deg', '0deg'] }) },
      ] }]}>
        <Image source={images[level]} resizeMode="contain" style={styles.image} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[styles.sparkles, {
        opacity: bounce, transform: [{ scale: bounce.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.1] }) }],
      }]}>
        <Text style={styles.sparkleLeft}>✦</Text><Text style={styles.sparkleRight}>✧</Text>
      </Animated.View>
    </View>
  );
  return (
    <View style={styles.stage}>
      {interactive
        ? <Pressable accessibilityRole="button" accessibilityLabel={`Turtle shell, fill level ${level} of 5`}
            accessibilityHint="Tap for a little shell wiggle" onPress={wiggle} style={styles.frame}>{art}</Pressable>
        : <View accessible accessibilityLabel={`Turtle shell, fill level ${level} of 5`} style={styles.frame}>{art}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  stage: { alignItems: 'center', width: '100%' },
  frame: { width: '100%', maxWidth: 360, aspectRatio: 3 / 2 },
  art: { flex: 1 },
  sparkles: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sparkleLeft: { position: 'absolute', top: '23%', left: '12%', fontSize: 24, color: shellTheme.colors.sparkle },
  sparkleRight: { position: 'absolute', top: '30%', right: '11%', fontSize: 28, color: shellTheme.colors.sparkle },
  image: { width: '100%', height: '100%' },
});
