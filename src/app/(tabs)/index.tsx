import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShellButton, ShellCard, shellTheme } from '@/components/ui/capshell';
import { BadDayButton } from '@/components/ui/bad-day-button';
import { CapsuleArt } from '@/features/recap/CapsuleArt';
import { getCurrentCapsule, getMyFillLevel, getPrompts } from '@/lib/api';
import { APP_NAME, TIME_ZONE } from '@/lib/config';
import type { CurrentCapsule, FillLevel, Prompt } from '@/lib/types';

type HomeData = { capsule: CurrentCapsule; fill: FillLevel; prompt?: Prompt };
type PreviewMode = 'live' | 'sealed' | 'opened';
const previewModes: { id: PreviewMode; label: string }[] = [
  { id: 'live', label: 'Live' }, { id: 'sealed', label: 'Sealed' }, { id: 'opened', label: 'Opened' },
];

function daysUntil(date: string) {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  });
  const dayNumber = (value: Date) => {
    const parts = formatter.formatToParts(value);
    const part = (type: string) => Number(parts.find((item) => item.type === type)?.value);
    return Date.UTC(part('year'), part('month') - 1, part('day')) / 86400000;
  };
  const reveal = new Date(date);
  return Number.isNaN(reveal.getTime()) ? null : Math.max(0, dayNumber(reveal) - dayNumber(new Date()));
}

export default function HomeScreen() {
  const [data, setData] = useState<HomeData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [previewMode, setPreviewMode] = useState<PreviewMode>('live');
  const loadHome = useCallback(async () => {
    setError(null);
    try {
      const [capsule, fill, prompts] = await Promise.all([
        getCurrentCapsule(), getMyFillLevel(), getPrompts(),
      ]);
      setData({ capsule, fill, prompt: prompts.find((prompt) => prompt.weekNumber === capsule.weekNumber) });
    } catch (reason: unknown) {
      setError(reason instanceof Error ? reason.message : 'Could not load Home.');
    }
  }, []);

  useFocusEffect(useCallback(() => {
    void loadHome();
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, [loadHome]));

  const days = data ? daysUntil(data.capsule.revealAt) : null;
  const hours = data ? Math.max(0, Math.ceil((Date.parse(data.capsule.revealAt) - now) / 3600000)) : 0;
  const showingPreview = __DEV__ && previewMode !== 'live';
  const opened = showingPreview ? previewMode === 'opened' : !!data?.capsule.isRevealed;
  const fill: FillLevel = showingPreview ? (opened ? 5 : 3) : (data?.fill ?? 0);

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.brand}>{APP_NAME}</Text>
          <Link href="/settings" asChild>
            <Pressable accessibilityRole="link" style={styles.settings}>
              <Text style={styles.settingsText}>Settings</Text>
            </Pressable>
          </Link>
        </View>
        {__DEV__ && <View style={styles.previewPanel}>
          <View style={styles.previewHeading}>
            <Text style={styles.eyebrow}>DESIGN STUDIO</Text>
            <Text style={styles.previewHint}>Preview only</Text>
          </View>
          <View style={styles.switcher}>
            {previewModes.map(({ id, label }) => (
              <Pressable key={id} accessibilityRole="button" accessibilityState={{ selected: previewMode === id }}
                onPress={() => setPreviewMode(id)} style={[styles.mode, previewMode === id && styles.modeSelected]}>
                <Text style={styles.settingsText}>{label}</Text>
              </Pressable>
            ))}
          </View>
        </View>}
        {error ? (
          <ShellCard>
            <Text style={styles.body}>{error}</Text>
            <ShellButton label="Try again" onPress={() => { void loadHome(); }} />
          </ShellCard>
        ) : !data ? (
          <ActivityIndicator color={shellTheme.colors.accent} />
        ) : (
          <>
            <ShellCard>
              <Text style={styles.eyebrow}>{data.capsule.semesterName}</Text>
              <CapsuleArt level={fill} interactive />
              <Text style={styles.title}>Your capsule</Text>
              <Text style={styles.body}>
                {showingPreview && !opened ? '12 days until reveal' : opened
                  ? 'Your capsule has opened.'
                  : days === null
                    ? 'Reveal date unavailable'
                    : days === 0 ? (hours > 0 ? `${hours} hours until reveal` : 'Reveal day is here') : `${days} days until reveal`}
              </Text>
              <View style={styles.meter}>
                {Array.from({ length: 5 }, (_, index) => (
                  <View key={index} style={[styles.segment, index < fill && styles.filled]} />
                ))}
              </View>
              {opened && (
                <Link href={showingPreview ? { pathname: '/reveal', params: { preview: '1' } } : '/reveal'} asChild>
                  <Pressable accessibilityRole="link" style={styles.settings}>
                    <Text style={styles.settingsText}>Open your recap</Text>
                  </Pressable>
                </Link>
              )}
              {__DEV__ && !opened && (
                <Link href={{ pathname: '/reveal', params: { preview: '1' } }} asChild>
                  <Pressable accessibilityRole="link" style={styles.settings}>
                    <Text style={styles.settingsText}>Preview recap design</Text>
                  </Pressable>
                </Link>
              )}
            </ShellCard>
            {!opened && (showingPreview
              ? <ShellButton label="Record a bad day note · preview" secondary disabled onPress={() => {}} />
              : <BadDayButton onSaved={() => { void loadHome(); }} />)}
            <ShellCard style={styles.weeklyCard}>
              <Text style={styles.eyebrow}>Weekly drop</Text>
              <Text style={styles.subtitle}>
                {data.prompt?.text ?? 'Your next prompt will appear here.'}
              </Text>
              {data.capsule.weekNumber > 0 && (
                <Text style={styles.body}>Week {data.capsule.weekNumber}</Text>
              )}
            </ShellCard>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shellTheme.colors.background },
  content: {
    width: '100%', maxWidth: 680, alignSelf: 'center',
    padding: shellTheme.spacing.lg, paddingBottom: 100, gap: shellTheme.spacing.md,
  },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { color: shellTheme.colors.ink, fontSize: 30, fontWeight: '800' },
  settings: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16, backgroundColor: shellTheme.colors.mint },
  settingsText: { color: shellTheme.colors.ink, fontWeight: '600' },
  eyebrow: { color: shellTheme.colors.muted, fontSize: 14, fontWeight: '700' },
  title: { color: shellTheme.colors.ink, fontFamily: shellTheme.fonts.display, fontSize: 30 },
  subtitle: { color: shellTheme.colors.ink, fontSize: 21, fontWeight: '600' },
  body: { color: shellTheme.colors.muted, fontSize: 16, lineHeight: 23 },
  meter: { flexDirection: 'row', gap: 5, marginTop: 5 },
  segment: { flex: 1, height: 6, borderRadius: 4, backgroundColor: shellTheme.colors.line },
  filled: { backgroundColor: shellTheme.colors.accent },
  previewPanel: { backgroundColor: shellTheme.colors.sky, borderRadius: 20, padding: 12, gap: 8 },
  previewHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  previewHint: { color: shellTheme.colors.muted, fontSize: 12 },
  switcher: { flexDirection: 'row', gap: 6 },
  mode: { flex: 1, alignItems: 'center', paddingVertical: 9, borderRadius: 12 },
  modeSelected: { backgroundColor: shellTheme.colors.surface },
  weeklyCard: { backgroundColor: shellTheme.colors.peach },
});
