import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ComponentRef, type PropsWithChildren } from 'react';
import { Animated, ScrollView, StyleSheet, Text, View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShellButton, shellTheme, shellType } from '@/components/ui/capshell';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { CapsuleArt } from './CapsuleArt';
import { Celebration } from './Celebration';
import { adventureEntries, adventureHighlights, memoryDate } from './adventures';
import { MemoryGallery } from './MemoryGallery';
import { MemoryMedia } from './MemoryMedia';
import { checkinStats, type RevealedRecap } from './model';

type Page = { kind: 'opening' | 'count' | 'adventures' | 'highlight' | 'place' | 'stats' | 'predictions' | 'closing'; entryIndex?: number };
const pageColors: Record<Page['kind'], string> = {
  opening: shellTheme.colors.mint,
  count: shellTheme.colors.lavender,
  adventures: shellTheme.colors.sky,
  highlight: shellTheme.colors.peach,
  place: shellTheme.colors.sky,
  stats: shellTheme.colors.mint,
  predictions: shellTheme.colors.lavender,
  closing: shellTheme.colors.mint,
};

function StoryMotion({ active, children }: PropsWithChildren<{ active: boolean }>) {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!active || reduced) { progress.setValue(1); return; }
    progress.setValue(0);
    const animation = Animated.timing(progress, { toValue: 1, duration: 350, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [active, reduced, progress]);
  return <Animated.View style={[styles.motion, {
    opacity: progress.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] }),
    transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }],
  }]}>{children}</Animated.View>;
}

export function RecapStory({ recap, preview = false, onReport, onBlock }: {
  recap: RevealedRecap; preview?: boolean; onReport?: () => void; onBlock?: () => void;
}) {
  const { width } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [page, setPage] = useState(0);
  const [pageHeight, setPageHeight] = useState(0);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const memories = useMemo(() => adventureEntries(recap.entries), [recap.entries]);
  const highlights = useMemo(() => adventureHighlights(memories), [memories]);
  const pages = useMemo<Page[]>(() => [
    { kind: 'opening' }, { kind: 'count' },
    ...(memories.length ? [{ kind: 'adventures' as const }] : []),
    ...highlights.map((_, entryIndex) => ({ kind: 'highlight' as const, entryIndex })),
    ...(recap.placeCounts.length ? [{ kind: 'place' as const }] : []),
    ...(checkinStats.some(({ key }) => recap.checkinTotals[key] != null) ? [{ kind: 'stats' as const }] : []),
    ...(recap.isMine && recap.predictions.length ? [{ kind: 'predictions' as const }] : []),
    { kind: 'closing' },
  ], [highlights, memories.length, recap]);

  function go(index: number) {
    const next = Math.max(0, Math.min(pages.length - 1, index));
    setPage(next);
    scroll.current?.scrollTo({ x: next * width, animated: true });
  }
  function onScroll(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const next = Math.max(0, Math.min(pages.length - 1, Math.round(event.nativeEvent.contentOffset.x / width)));
    setPage(next);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.top}>
        <View style={styles.progress}>
          {pages.map((_, index) => <View key={index} style={[styles.track, index <= page && styles.current]} />)}
        </View>
        <View style={styles.topRow}>
          <Text style={styles.topLabel}>{preview ? 'CAPSHELL · DESIGN PREVIEW' : 'CAPSHELL · RECAP'}</Text>
          <ShellButton label="Close" secondary onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        </View>
      </View>
      <ScrollView ref={scroll} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        onLayout={(event) => setPageHeight(event.nativeEvent.layout.height)}
        onScroll={onScroll} scrollEventThrottle={32} style={styles.pager}
        contentContainerStyle={styles.pagerContent}>
        {pages.map((item, index) => (
          <View key={`${item.kind}-${index}`} style={{ width, height: pageHeight || 1, backgroundColor: pageColors[item.kind] }}>
            <ScrollView style={styles.slideScroll} contentContainerStyle={styles.slide}
              showsVerticalScrollIndicator={false} nestedScrollEnabled>
            <StoryMotion active={page === index}>
            <Text style={shellType.eyebrow}>{String(index + 1).padStart(2, '0')} / {String(pages.length).padStart(2, '0')}</Text>
            {item.kind === 'opening' && <>
              <Celebration active={page === index && pageHeight > 0}>
                <View style={styles.storyArt}><CapsuleArt level={5} interactive={page === index} /></View>
                <Text style={shellType.eyebrow}>THE SEMESTER REVEAL</Text>
                <Text style={styles.display}>Congratulations on completing {recap.isMine ? 'your' : `${recap.displayName}’s`} semester!</Text>
                <Text style={shellType.body}>Your capsule is open. Let’s revisit the moments that made it yours.</Text>
              </Celebration>
            </>}
            {item.kind === 'count' && <>
              <Text style={styles.number}>{recap.entries.length}</Text>
              <Text style={styles.display}>{recap.entries.length === 1 ? 'Memory kept' : 'Memories kept'}</Text>
              <Text style={shellType.body}>{recap.entries.length === 0
                ? 'An empty capsule leaves room for new memories next time.'
                : 'Every saved moment has a place in this story.'}</Text>
            </>}
            {item.kind === 'adventures' && <>
              <Text style={shellType.eyebrow}>YOUR ADVENTURE STAMPS</Text>
              <Text style={styles.display}>Places in your story</Text>
              {recap.placeCounts.length ? <>
                <View style={styles.stamps}>
                  {recap.placeCounts.slice(0, 6).map((place, i) => <View key={place.placeId} style={[styles.stamp,
                    { backgroundColor: [shellTheme.colors.surface, shellTheme.colors.peach, shellTheme.colors.lavender][i % 3] }]}>
                    <Text style={styles.stampSymbol}>✧</Text>
                    <Text style={styles.stampText}>{place.placeName}</Text>
                  </View>)}
                </View>
                <Text style={shellType.body}>{recap.placeCounts.length} {recap.placeCounts.length === 1 ? 'place appears' : 'places appear'} in this capsule.</Text>
              </> : <Text style={shellType.body}>Your saved moments make a trail through the semester, even without place tags.</Text>}
              <ShellButton label="Browse memory album" secondary onPress={() => setGalleryOpen(true)} />
            </>}
            {item.kind === 'highlight' && item.entryIndex !== undefined && <>
              <Text style={shellType.eyebrow}>MEMORY POSTCARD · {memoryDate(highlights[item.entryIndex].createdAt).toUpperCase()}</Text>
              <Text style={styles.display}>{highlights[item.entryIndex].type === 'video' ? 'A moment in motion' :
                highlights[item.entryIndex].type === 'photo' ? 'A picture to keep' : 'A story to revisit'}</Text>
              <View style={styles.postcard}>
                <MemoryMedia entry={highlights[item.entryIndex]} active={page === index} preview={preview} />
              </View>
            </>}
            {item.kind === 'place' && <>
              <Text style={shellType.eyebrow}>PLACES</Text>
              <Text style={styles.display}>A familiar spot</Text>
              <Text style={styles.number}>{[...recap.placeCounts].sort((a,b) => b.count-a.count)[0].count}</Text>
              <Text style={shellType.heading}>{[...recap.placeCounts].sort((a,b) => b.count-a.count)[0].placeName}</Text>
              <Text style={shellType.body}>Memories tagged at this place.</Text>
            </>}
            {item.kind === 'stats' && <>
              <Text style={shellType.eyebrow}>WEEKLY CHECK-INS</Text>
              <Text style={styles.display}>The semester in numbers</Text>
              {checkinStats.map(({ key, label }) => recap.checkinTotals[key] == null ? null : (
                <View key={key} style={styles.statRow}>
                  <Text style={styles.statLabel}>{label}</Text>
                  <Text style={styles.statValue}>{recap.checkinTotals[key]}</Text>
                </View>
              ))}
              <Text style={shellType.body}>A snapshot of the check-ins you chose to complete.</Text>
            </>}
            {item.kind === 'predictions' && <>
              <Text style={shellType.eyebrow}>WEEK ONE</Text>
              <Text style={styles.display}>Your early predictions</Text>
              {recap.predictions.map((prediction) => (
                <View key={prediction.id} style={styles.statRow}>
                  <Text style={styles.statLabel}>{prediction.question}</Text>
                  <Text style={styles.statValue}>{prediction.answer}</Text>
                </View>
              ))}
            </>}
            {item.kind === 'closing' && <>
              <View style={styles.storyArt}><CapsuleArt level={5} /></View>
              <Text style={styles.display}>Until the next chapter.</Text>
              <Text style={shellType.body}>This capsule is yours to revisit.</Text>
              {!!memories.length && <ShellButton label="Browse memory album" secondary onPress={() => setGalleryOpen(true)} />}
              {recap.isMine && <>
                <ShellButton testID="recap-review" label="Review sharing" onPress={() => router.push({ pathname: '/reveal/review', params: preview ? { preview: '1' } : {} })} />
                <ShellButton label="Compare with a friend" secondary onPress={() => router.push({ pathname: '/reveal/compare', params: preview ? { preview: '1' } : {} })} />
                <ShellButton label="Make a share card" secondary onPress={() => router.push({ pathname: '/reveal/share', params: preview ? { preview: '1' } : {} })} />
              </>}
              {!recap.isMine && <>
                <ShellButton label="Report" secondary onPress={() => onReport?.()} />
                <ShellButton label="Block" secondary onPress={() => onBlock?.()} />
              </>}
            </>}
            </StoryMotion>
            </ScrollView>
          </View>
        ))}
      </ScrollView>
      <View style={styles.footer}>
        <ShellButton label="Back" secondary disabled={page === 0} onPress={() => go(page - 1)} />
        <Text style={styles.pageNumber}>{page + 1} / {pages.length}</Text>
        <ShellButton testID="recap-next" label="Next" disabled={page === pages.length - 1} onPress={() => go(page + 1)} />
      </View>
      <MemoryGallery visible={galleryOpen} entries={memories} preview={preview}
        allowedPlaceIds={recap.isMine ? undefined : recap.placeCounts.map((place) => place.placeId)}
        onClose={() => setGalleryOpen(false)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shellTheme.colors.background },
  top: { paddingHorizontal: 24, paddingTop: 8, gap: 12 },
  progress: { flexDirection: 'row', gap: 3 },
  track: { flex: 1, height: 4, borderRadius: 4, backgroundColor: shellTheme.colors.line },
  current: { backgroundColor: shellTheme.colors.accent },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  topLabel: { ...shellType.eyebrow },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch' },
  slideScroll: { flex: 1 },
  slide: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  motion: { gap: 16 },
  storyArt: { alignSelf: 'center', width: '100%', maxWidth: 280 },
  postcard: { backgroundColor: shellTheme.colors.surface, padding: 12, borderRadius: 22, borderWidth: 1, borderColor: shellTheme.colors.line },
  stamps: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stamp: { flexGrow: 1, flexBasis: '44%', padding: 14, borderRadius: 16, borderWidth: 1, borderColor: shellTheme.colors.line, gap: 4 },
  stampSymbol: { color: shellTheme.colors.accent, fontSize: 24 },
  stampText: { color: shellTheme.colors.ink, fontWeight: '700', fontSize: 16 },
  display: { ...shellType.title, fontSize: 42, lineHeight: 49 },
  number: { ...shellType.title, fontSize: 76, lineHeight: 86, color: shellTheme.colors.accent },
  statRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16,
    paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: shellTheme.colors.line },
  statLabel: { ...shellType.body, flex: 1 },
  statValue: { ...shellType.heading, flexShrink: 1 },
  footer: { padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  pageNumber: { ...shellType.eyebrow },
});
