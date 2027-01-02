import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

export function hasNativeMediaModule(name: 'ExpoAudio' | 'ExpoVideo' | 'ExpoSharing') {
  return Platform.OS === 'web' || !!requireOptionalNativeModule(name);
}
