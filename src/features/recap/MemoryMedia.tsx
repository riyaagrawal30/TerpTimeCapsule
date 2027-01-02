import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { shellTheme, shellType } from '@/components/ui/capshell';
import { hasNativeMediaModule } from '@/lib/native-media';
import type { RecapEntry } from '@/lib/types';
import { sampleMedia } from './preview-data';

// Guard native modules while keeping both players in the main Metro bundle.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Voice = hasNativeMediaModule('ExpoAudio') ? (require('./VoiceMemory') as typeof import('./VoiceMemory')).default : null;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Video = hasNativeMediaModule('ExpoVideo') ? (require('./VideoMemory') as typeof import('./VideoMemory')).default : null;

export function MemoryMedia({ entry, active = true, preview = false }: { entry: RecapEntry; active?: boolean; preview?: boolean }) {
  const sample = preview && entry.id.startsWith('sample-');
  const photo = sample && entry.type === 'photo' ? sampleMedia.photo : entry.mediaUrl ? { uri: entry.mediaUrl } : null;
  const video = sample && entry.type === 'video' ? sampleMedia.video : entry.mediaUrl;
  return (
    <View style={styles.wrap}>
      {photo && entry.type === 'photo' && (
        <Image source={photo} contentFit="cover" style={styles.media} />
      )}
      {video && entry.type === 'video' && (active && Video
        ? <Video uri={video} />
        : <View style={styles.wrap}>
            {sample && <Image source={sampleMedia.videoPoster} contentFit="cover" style={styles.media} />}
            {active && <Text style={shellType.eyebrow}>Video playback needs an updated app build.</Text>}
          </View>)}
      {entry.mediaUrl && entry.type === 'voice' && active && (Voice
        ? <Voice uri={entry.mediaUrl} />
        : <Text style={shellType.eyebrow}>Voice playback needs an updated app build.</Text>)}
      {(!entry.mediaUrl && !sample || (!active && entry.type === 'voice')) && entry.type !== 'text' && (
        <Text style={shellType.eyebrow}>{entry.type} memory</Text>
      )}
      {entry.text ? <Text style={shellType.body}>{entry.text}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 12 },
  media: { width: '100%', height: 220, borderRadius: 20, backgroundColor: shellTheme.colors.dark },
});
