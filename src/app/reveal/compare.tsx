import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { ShellButton, ShellCard, ShellScreen, shellTheme, shellType } from '@/components/ui/capshell';
import { shareStats } from '@/features/recap/model';
import { sampleComparison, sampleFriend } from '@/features/recap/preview-data';
import { compareWith, getFriends } from '@/lib/api';
import type { ComparisonRow, Friend } from '@/lib/types';

export default function CompareScreen() {
  const params = useLocalSearchParams<{ preview?: string }>();
  const preview = __DEV__ && params.preview === '1';
  const [friends, setFriends] = useState<Friend[] | null>(null);
  const [selected, setSelected] = useState<Friend | null>(null);
  const [rows, setRows] = useState<ComparisonRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    const request = selected ? (preview ? Promise.resolve(sampleComparison()) : compareWith(selected.userId)).then((result) => {
      if (active) setRows(result);
    }) : (preview ? Promise.resolve({ friends: [sampleFriend] }) : getFriends()).then((result) => { if (active) setFriends(result.friends); });
    request.catch((cause: unknown) => {
      if (active) setError(cause instanceof Error ? cause.message : 'Could not load comparison.');
    });
    return () => { active = false; };
  }, [selected, revision, preview]);

  return (
    <ShellScreen>
      <Text style={shellType.eyebrow}>SIDE BY SIDE</Text>
      <Text style={shellType.title}>Compare capsules</Text>
      {error && <><Text style={shellType.body}>{error}</Text><ShellButton label="Try again" onPress={() => { setError(null); setRevision((v) => v + 1); }} /></>}
      {!selected && !error && <ShellCard>
        <Text style={shellType.heading}>Choose a friend</Text>
        {!friends && <Text style={shellType.body}>Loading friends…</Text>}
        {friends?.length === 0 && <Text style={shellType.body}>No friends are available to compare yet.</Text>}
        {friends?.map((friend) => <ShellButton key={friend.userId} label={friend.displayName} secondary
          onPress={() => { setRows(null); setSelected(friend); }} />)}
      </ShellCard>}
      {selected && !error && <ShellCard>
        <Text style={shellType.heading}>Shared stats</Text>
        <View style={styles.row}><Text style={styles.label}>Stat</Text><Text style={styles.number}>You</Text><Text style={styles.number}>{selected.displayName}</Text></View>
        {!rows && <Text style={shellType.body}>Loading comparison…</Text>}
        {rows?.length === 0 && <Text style={shellType.body}>There are no shared stats to compare yet.</Text>}
        {rows?.map((row) => (
          <View key={`${row.stat}-${row.placeName ?? ''}`} style={styles.row}>
            <Text style={styles.label}>{row.placeName ?? shareStats.find((stat) => stat.key === row.stat)?.label ?? row.stat}</Text>
            <Text style={styles.number}>{row.mine}</Text><Text style={styles.number}>{row.theirs}</Text>
          </View>
        ))}
        <ShellButton label="View friend’s recap" secondary onPress={() => router.push({ pathname: '/reveal', params: { userId: selected.userId, ...(preview ? { preview: '1' } : {}) } })} />
        <ShellButton label="Choose another friend" secondary onPress={() => { setSelected(null); setRows(null); }} />
      </ShellCard>}
      <ShellButton label="Back" secondary onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
    </ShellScreen>
  );
}
const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: shellTheme.colors.line },
  label: { flex: 1, color: shellTheme.colors.ink, fontSize: 15 },
  number: { width: 70, textAlign: 'center', color: shellTheme.colors.accent, fontWeight: '700' },
});
