import { useAudioPlayer } from 'expo-audio';
import { useState } from 'react';
import { Text } from 'react-native';

import { ShellButton, shellType } from '@/components/ui/capshell';

export default function VoiceMemory({ uri }: { uri: string }) {
  const player = useAudioPlayer(uri);
  const [error, setError] = useState(false);
  return <>
    <ShellButton label="Play voice note" onPress={() => {
      setError(false);
      void player.seekTo(0).then(() => player.play()).catch(() => setError(true));
    }} />
    {error && <Text style={shellType.body}>Could not play this voice note.</Text>}
  </>;
}
