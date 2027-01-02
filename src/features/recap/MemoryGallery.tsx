import { Image } from 'expo-image';
import { useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShellButton, shellTheme, shellType } from '@/components/ui/capshell';
import type { RecapEntry } from '@/lib/types';
import { memoryDate } from './adventures';
import { MemoryMedia } from './MemoryMedia';
import { sampleMedia } from './preview-data';

export function MemoryGallery({ visible, entries, preview, allowedPlaceIds, onClose }: {
  visible: boolean; entries: RecapEntry[]; preview: boolean; allowedPlaceIds?: string[]; onClose: () => void;
}) {
  const [selected, setSelected] = useState<RecapEntry | null>(null);
  function visiblePlace(entry: RecapEntry) {
    return !allowedPlaceIds || (entry.placeId && allowedPlaceIds.includes(entry.placeId)) ? entry.placeName : null;
  }
  function close() { setSelected(null); onClose(); }
  return <Modal visible={visible} animationType="slide" onRequestClose={selected ? () => setSelected(null) : close}>
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={shellType.heading}>{selected ? 'Memory detail' : 'Memory album'}</Text>
        <ShellButton label="Close" secondary onPress={close} />
      </View>
      {selected ? <ScrollView contentContainerStyle={styles.detail}>
        <ShellButton label="Back to album" secondary onPress={() => setSelected(null)} />
        <Text style={shellType.eyebrow}>{memoryDate(selected.createdAt)} · {selected.type.toUpperCase()}</Text>
        <MemoryMedia entry={selected} preview={preview} />
        {visiblePlace(selected) && <Text style={shellType.body}>{visiblePlace(selected)}</Text>}
      </ScrollView> : <FlatList data={entries} keyExtractor={(entry) => entry.id}
        contentContainerStyle={styles.list} renderItem={({ item }) => {
          const photo = preview && item.id === 'sample-1' ? sampleMedia.photo
            : item.type === 'photo' && item.mediaUrl ? { uri: item.mediaUrl }
            : preview && item.id === 'sample-2' ? sampleMedia.videoPoster : null;
          return <Pressable accessibilityRole="button" onPress={() => setSelected(item)} style={styles.item}>
            {photo ? <Image source={photo} contentFit="cover" style={styles.thumb} />
              : <View style={styles.thumbPlaceholder}><Text style={styles.icon}>{item.type === 'video' ? '▶' : '✎'}</Text></View>}
            <View style={styles.itemText}>
              <Text style={shellType.eyebrow}>{memoryDate(item.createdAt)} · {item.type}</Text>
              <Text numberOfLines={2} style={shellType.body}>{item.text || visiblePlace(item) || 'Saved memory'}</Text>
            </View>
          </Pressable>;
        }} />}
    </SafeAreaView>
  </Modal>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: shellTheme.colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20 },
  list: { padding: 20, gap: 12 },
  detail: { padding: 20, gap: 16 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 10, borderRadius: 18, backgroundColor: shellTheme.colors.surface },
  thumb: { width: 76, height: 76, borderRadius: 12 },
  thumbPlaceholder: { width: 76, height: 76, borderRadius: 12, backgroundColor: shellTheme.colors.lavender, alignItems: 'center', justifyContent: 'center' },
  icon: { color: shellTheme.colors.accent, fontSize: 26 },
  itemText: { flex: 1, gap: 4 },
});
