import { useState } from 'react';
import { Text } from 'react-native';

import { ShellButton, shellType } from '@/components/ui/capshell';
import { hasNativeMediaModule } from '@/lib/native-media';

// Keep this in the main Metro bundle. A split bundle can force a reload after Metro restarts.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const Recorder = hasNativeMediaModule('ExpoAudio') ? (require('./bad-day-recorder') as typeof import('./bad-day-recorder')).BadDayButton : null;

export function BadDayButton({ onSaved }: { onSaved: () => void }) {
  const [unavailable, setUnavailable] = useState(false);
  if (!Recorder) {
    return <>
      <ShellButton label="Record a bad day note" secondary onPress={() => setUnavailable(true)} />
      {unavailable && <Text accessibilityLiveRegion="polite" style={shellType.body}>
        Voice recording needs an updated app build. You can still add a text memory.
      </Text>}
    </>;
  }
  return <Recorder onSaved={onSaved} />;
}
