import { router, useLocalSearchParams } from 'expo-router';
import { File, Paths } from 'expo-file-system';
import { useRef, useState, type ComponentRef } from 'react';
import { PixelRatio, Platform, Share, StyleSheet, Text, View } from 'react-native';
import { captureRef, releaseCapture } from 'react-native-view-shot';

import { ShellButton, ShellCard, ShellChoice, ShellScreen, shellTheme, shellType } from '@/components/ui/capshell';
import { CapsuleArt } from '@/features/recap/CapsuleArt';
import { shareValues } from '@/features/recap/model';
import { useRecap } from '@/features/recap/use-recap';
import { hasNativeMediaModule } from '@/lib/native-media';
import type { StatKey } from '@/lib/types';

export default function ShareScreen() {
  const params = useLocalSearchParams<{ preview?: string }>();
  const { recap, error, retry } = useRecap('me', __DEV__ && params.preview === '1');
  const card = useRef<ComponentRef<typeof View>>(null);
  const [selected, setSelected] = useState<StatKey[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [savedUri, setSavedUri] = useState<string | null>(null);
  const values = recap?.status === 'revealed' && recap.isMine ? shareValues(recap) : [];
  const chosen = values.filter(({ key }) => selected.includes(key));

  async function save() {
    if (!card.current || !chosen.length || busy) return;
    setBusy(true);
    setMessage('');
    let capture: string | null = null;
    try {
      const ratio = Platform.OS === 'web' ? 1 : PixelRatio.get();
      capture = await captureRef(card.current as unknown as Parameters<typeof captureRef>[0], {
        format: 'png', result: Platform.OS === 'web' ? 'data-uri' : 'tmpfile',
        width: 1080 / ratio, height: 1920 / ratio, quality: 1,
      });
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = capture;
        link.download = 'CapShell-recap.png';
        link.click();
        setMessage('Your 1080 × 1920 card was sent to your downloads.');
      } else {
        const source = new File(capture.startsWith('file://') ? capture : `file://${capture}`);
        const bytes = await source.bytes();
        const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        if (bytes.byteLength < 24 || header.getUint32(16) !== 1080 || header.getUint32(20) !== 1920) {
          throw new Error('The exported image has an unexpected size. Please try again.');
        }
        const destination = new File(Paths.document, `CapShell-recap-${Date.now()}.png`);
        await source.copy(destination);
        setSavedUri(destination.uri);
        setMessage('Card saved to this app’s documents. Use Share image to export it.');
      }
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : 'Could not save the card. Try again.');
    } finally {
      if (capture && Platform.OS !== 'web') releaseCapture(capture);
      setBusy(false);
    }
  }

  async function share() {
    if (!savedUri) return;
    try {
      if (Platform.OS === 'ios') {
        await Share.share({ url: savedUri });
        return;
      }
      // Some installed builds do not contain ExpoSharing. Load it only when needed.
      if (!hasNativeMediaModule('ExpoSharing')) {
        setMessage('Sharing is unavailable in this app build. Your card is still saved.');
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const Sharing = require('expo-sharing') as typeof import('expo-sharing');
      if (!await Sharing.isAvailableAsync()) { setMessage('Sharing is unavailable on this device.'); return; }
      await Sharing.shareAsync(savedUri, { mimeType: 'image/png', UTI: 'public.png' });
    } catch { setMessage('Sharing is unavailable in this app build. Your card is still saved.'); }
  }

  return (
    <ShellScreen>
      <Text style={shellType.eyebrow}>SHARE CARD</Text>
      <Text style={shellType.title}>Make it yours</Text>
      <Text style={shellType.body}>Pick the stats to include. The card never includes a friend’s name or photo.</Text>
      {error && <><Text style={shellType.body}>{error}</Text><ShellButton label="Try again" onPress={retry} /></>}
      {!error && recap?.status !== 'revealed' && <Text style={shellType.body}>{recap ? 'Available after reveal.' : 'Loading…'}</Text>}
      {recap?.status === 'revealed' && recap.isMine && <>
        <ShellCard>
          {values.map(({ key, label }) => <ShellChoice key={key} testID={`share-${key}`} label={label}
            checked={selected.includes(key)} onChange={(on) => {
              setSelected((old) => on ? [...old, key] : old.filter((item) => item !== key));
              setSavedUri(null); setMessage('');
            }} />)}
        </ShellCard>
        <View ref={card} collapsable={false} style={styles.preview}>
          <Text style={styles.cardBrand}>CapShell</Text>
          <CapsuleArt level={5} />
          <Text style={styles.cardTitle}>Semester recap</Text>
          {chosen.length ? chosen.map(({ key, label, value }) => (
            <View key={key} style={styles.stat}>
              <Text style={styles.cardLabel}>{label}</Text><Text style={styles.cardValue}>{value}</Text>
            </View>
          )) : <Text style={styles.cardLabel}>Choose a stat to preview your card.</Text>}
        </View>
        <ShellButton testID="save-recap-card" label={busy ? 'Saving…' : 'Save 1080 × 1920 image'} disabled={!chosen.length || busy} onPress={() => { void save(); }} />
        {savedUri && <ShellButton label="Share image" secondary onPress={() => { void share(); }} />}
      </>}
      {!!message && <Text accessibilityLiveRegion="polite" style={shellType.body}>{message}</Text>}
      <ShellButton label="Back" secondary onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
    </ShellScreen>
  );
}
const styles = StyleSheet.create({
  preview: { width: '100%', maxWidth: 310, aspectRatio: 9 / 16, alignSelf: 'center',
    backgroundColor: shellTheme.colors.dark, borderRadius: 20, padding: 18, justifyContent: 'center', gap: 5 },
  cardBrand: { color: shellTheme.colors.mint, fontSize: 14, fontWeight: '800', letterSpacing: 1 },
  cardTitle: { fontFamily: shellTheme.fonts.display, color: shellTheme.colors.surface, fontSize: 26 },
  stat: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4,
    borderBottomWidth: 1, borderBottomColor: shellTheme.colors.muted, paddingVertical: 3 },
  cardLabel: { color: shellTheme.colors.surface, fontSize: 12, flex: 1 },
  cardValue: { color: shellTheme.colors.mint, fontWeight: '700', fontSize: 16 },
});
