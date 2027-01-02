import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { ShellButton, ShellCard, ShellChoice, ShellScreen, shellType } from '@/components/ui/capshell';
import { shareStats } from '@/features/recap/model';
import { updateSampleEntry, updateSampleStat } from '@/features/recap/preview-data';
import { useRecap } from '@/features/recap/use-recap';
import { setShared, setStatShared } from '@/lib/api';
import { showMessage } from '@/lib/confirm';

export default function ReviewScreen() {
  const params = useLocalSearchParams<{ preview?: string }>();
  const preview = __DEV__ && params.preview === '1';
  const { recap, setRecap, error, retry } = useRecap('me', preview);
  const [busy, setBusy] = useState(false);
  async function entryChange(id: string, shared: boolean) {
    if (busy || recap?.status !== 'revealed') return;
    setBusy(true);
    try {
      if (preview) updateSampleEntry(id, shared); else await setShared(id, shared);
      setRecap({ ...recap, entries: recap.entries.map((entry) => entry.id === id ? { ...entry, shared } : entry) });
    } catch (cause) { showMessage('Could not update sharing', cause instanceof Error ? cause.message : undefined); }
    finally { setBusy(false); }
  }
  async function statChange(key: (typeof shareStats)[number]['key'], shared: boolean) {
    if (busy || recap?.status !== 'revealed' || !recap.statShares) return;
    setBusy(true);
    try {
      if (preview) updateSampleStat(key, shared); else await setStatShared(key, shared);
      setRecap({ ...recap, statShares: { ...recap.statShares, [key]: shared } });
    } catch (cause) { showMessage('Could not update sharing', cause instanceof Error ? cause.message : undefined); }
    finally { setBusy(false); }
  }
  return (
    <ShellScreen>
      <Text style={shellType.eyebrow}>RECAP SETTINGS</Text>
      <Text style={shellType.title}>Choose what to share</Text>
      <Text style={shellType.body}>Choose each memory and stat you want friends to see. Voice notes from bad days have their own choice.</Text>
      {error && <><Text style={shellType.body}>{error}</Text><ShellButton label="Try again" onPress={retry} /></>}
      {!error && recap?.status !== 'revealed' && <Text style={shellType.body}>{recap ? 'Available after reveal.' : 'Loading…'}</Text>}
      {recap?.status === 'revealed' && recap.isMine && <>
        <ShellCard>
          <Text style={shellType.heading}>Memories</Text>
          {!recap.entries.length && <Text style={shellType.body}>No memories to share yet.</Text>}
          {recap.entries.map((entry, index) => (
            <View key={entry.id}>
              <ShellChoice label={entry.isBadDay ? `Bad day note ${index + 1}` : `Memory ${index + 1} · ${entry.type}`}
                checked={entry.shared} disabled={busy} onChange={(value) => { void entryChange(entry.id, value); }} />
              {!entry.isBadDay && !!entry.text && <Text style={shellType.body} numberOfLines={2}>{entry.text}</Text>}
              {!!entry.placeName && <Text style={shellType.body}>{entry.placeName}</Text>}
            </View>
          ))}
        </ShellCard>
        <ShellCard>
          <Text style={shellType.heading}>Stats</Text>
          {shareStats.map(({ key, label }) => (
            <ShellChoice key={key} label={label} checked={recap.statShares?.[key] ?? false}
              disabled={busy || !recap.statShares} onChange={(value) => { void statChange(key, value); }} />
          ))}
        </ShellCard>
      </>}
      <ShellButton label="Done" onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
    </ShellScreen>
  );
}
