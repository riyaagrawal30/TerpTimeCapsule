import { AudioModule, RecordingPresets, setAudioModeAsync, useAudioRecorder } from 'expo-audio';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { ShellButton, ShellCard, shellTheme, shellType } from '@/components/ui/capshell';
import { addEntry } from '@/lib/api';

export function BadDayButton({ onSaved }: { onSaved: () => void }) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const [open, setOpen] = useState(false);
  const [phase, setPhase] = useState<'idle' | 'recording' | 'ready' | 'busy'>('idle');
  const [uri, setUri] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stop = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    setPhase('busy');
    try {
      await recorder.stop();
      await setAudioModeAsync({ allowsRecording: false });
      setUri(recorder.uri);
      setPhase(recorder.uri ? 'ready' : 'idle');
      if (!recorder.uri) setMessage('No recording was made. Please try again.');
    } catch {
      setPhase('idle');
      setMessage('Could not finish recording. Please try again.');
    }
  }, [recorder]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  async function start() {
    setOpen(true); setMessage(''); setPhase('busy'); setUri(null);
    try {
      const permission = await AudioModule.requestRecordingPermissionsAsync();
      if (!permission.granted) { setMessage('Microphone access is needed to record a voice note.'); setPhase('idle'); return; }
      await setAudioModeAsync({ allowsRecording: true, playsInSilentMode: true });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setPhase('recording');
      timer.current = setTimeout(() => { void stop(); }, 60000);
    } catch {
      setPhase('idle'); setMessage('Could not start recording. Please try again.');
    }
  }

  async function close() {
    if (phase === 'busy') return;
    if (phase === 'recording') {
      if (timer.current) clearTimeout(timer.current);
      try { await recorder.stop(); await setAudioModeAsync({ allowsRecording: false }); } catch { /* already stopped */ }
    }
    setOpen(false); setPhase('idle'); setUri(null); setMessage('');
  }
  async function save() {
    if (!uri) return;
    setPhase('busy');
    try {
      await addEntry({ type: 'voice', mediaUri: uri, isBadDay: true });
      setOpen(false); setPhase('idle'); setUri(null); onSaved();
    } catch (cause) {
      setPhase('ready'); setMessage(cause instanceof Error ? cause.message : 'Could not save. Try again.');
    }
  }
  return (
    <>
      <ShellButton label="Record a bad day note" secondary onPress={() => { void start(); }} />
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => { void close(); }}>
        <View style={styles.overlay}>
          <ShellCard style={styles.dialog}>
            <Text style={shellType.heading}>A quiet moment</Text>
            <Text style={shellType.body}>Leave yourself a voice note, up to one minute. You choose later whether to share it.</Text>
            {!!message && <Text accessibilityLiveRegion="polite" style={shellType.body}>{message}</Text>}
            {phase === 'recording' && <ShellButton label="Stop recording" onPress={() => { void stop(); }} />}
            {phase === 'ready' && <ShellButton label="Save note" onPress={() => { void save(); }} />}
            {phase === 'idle' && <ShellButton label="Try recording" onPress={() => { void start(); }} />}
            <ShellButton label="Cancel" secondary disabled={phase === 'busy'} onPress={() => { void close(); }} />
          </ShellCard>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: shellTheme.colors.overlay },
  dialog: { maxWidth: 480, width: '100%', alignSelf: 'center' },
});
