import { useVideoPlayer, VideoView } from 'expo-video';
import { StyleSheet } from 'react-native';

import { shellTheme } from '@/components/ui/capshell';

export default function VideoMemory({ uri }: { uri: string | number }) {
  const player = useVideoPlayer(uri);
  return <VideoView player={player} nativeControls contentFit="contain" style={styles.media} />;
}

const styles = StyleSheet.create({
  media: { width: '100%', height: 220, borderRadius: 20, backgroundColor: shellTheme.colors.dark },
});
