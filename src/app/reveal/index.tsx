import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';

import { ShellButton, ShellCard, ShellScreen, shellTheme, shellType } from '@/components/ui/capshell';
import { RecapStory } from '@/features/recap/RecapStory';
import { useRecap } from '@/features/recap/use-recap';
import { blockUser, reportUser } from '@/lib/api';
import { confirmAction, showMessage } from '@/lib/confirm';
import type { ReportReason } from '@/lib/types';

const reasons: { value: ReportReason; label: string }[] = [
  { value: 'harassment', label: 'Harassment' },
  { value: 'inappropriate_content', label: 'Inappropriate content' },
  { value: 'spam', label: 'Spam' },
  { value: 'other', label: 'Something else' },
];

export default function RevealScreen() {
  const params = useLocalSearchParams<{ userId?: string; preview?: string }>();
  const { userId } = params;
  const preview = __DEV__ && params.preview === '1';
  const { recap, error, retry } = useRecap(userId || 'me', preview);
  const [reportOpen, setReportOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  async function report(reason: ReportReason) {
    if (!userId || busy) return;
    if (preview) { setReportOpen(false); showMessage('Preview only', 'No report was sent.'); return; }
    setBusy(true);
    try {
      await reportUser({ userId, reason });
      setReportOpen(false);
      showMessage('Report sent', 'Thank you for letting the team know.');
    } catch (cause) {
      showMessage('Could not send report', cause instanceof Error ? cause.message : undefined);
    } finally { setBusy(false); }
  }

  async function block() {
    if (!userId || busy) return;
    const confirmed = await confirmAction({
      title: 'Block this person?', message: 'You will no longer be able to see each other’s recaps.',
      confirmLabel: 'Block', destructive: true,
    });
    if (!confirmed) return;
    if (preview) { showMessage('Preview only', 'No account was blocked.'); return; }
    setBusy(true);
    try {
      await blockUser(userId);
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (cause) {
      showMessage('Could not block', cause instanceof Error ? cause.message : undefined);
    } finally { setBusy(false); }
  }

  if (error || !recap || recap.status === 'locked') {
    return (
      <ShellScreen>
        <ShellCard>
          <Text style={shellType.heading}>{error ? 'Could not load recap' : recap ? 'Your capsule is still closed' : 'Opening recap…'}</Text>
          {error && <><Text style={shellType.body}>{error}</Text><ShellButton label="Try again" onPress={retry} /></>}
          {recap?.status === 'locked' && <Text style={shellType.body}>Come back on reveal day to see the story.</Text>}
          <ShellButton label="Go back" secondary onPress={() => router.canGoBack() ? router.back() : router.replace('/')} />
        </ShellCard>
      </ShellScreen>
    );
  }

  return (
    <>
      <RecapStory recap={recap} preview={preview} onReport={() => setReportOpen(true)} onBlock={() => { void block(); }} />
      <Modal visible={reportOpen} transparent animationType="fade" onRequestClose={() => setReportOpen(false)}>
        <View style={styles.overlay}>
          <ShellCard style={styles.dialog}>
            <Text style={shellType.heading}>Report a recap</Text>
            <Text style={shellType.body}>Choose the reason that best describes your concern.</Text>
            {reasons.map((reason) => <ShellButton key={reason.value} label={reason.label} secondary
              disabled={busy} onPress={() => { void report(reason.value); }} />)}
            <ShellButton label="Cancel" secondary onPress={() => setReportOpen(false)} />
          </ShellCard>
        </View>
      </Modal>
    </>
  );
}
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: shellTheme.colors.overlay },
  dialog: { width: '100%', maxWidth: 480, alignSelf: 'center' },
});
