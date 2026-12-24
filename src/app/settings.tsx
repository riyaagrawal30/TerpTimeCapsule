// Settings: account, blocked people, privacy policy, sign out, delete account. Owner: Theeksha.
// Uses the template's shared text, colors and spacing until Lily's components/ui exists.

import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  deleteAccount,
  getBlockedPeople,
  getCurrentCapsule,
  setTestCapsule,
  signOut,
  unblockUser,
  useSession,
} from '@/lib/api';
import { PRIVACY_POLICY, PRIVACY_POLICY_UPDATED } from '@/lib/privacy-policy';
import type { BlockedPerson, CurrentCapsule } from '@/lib/types';

type Load<T> = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; data: T };

export default function SettingsScreen() {
  const session = useSession();
  const theme = useTheme();
  const [blocked, setBlocked] = useState<Load<BlockedPerson[]>>({ status: 'loading' });
  const [busy, setBusy] = useState<string | null>(null); // which action is running
  const [error, setError] = useState<string | null>(null);
  const [showPolicy, setShowPolicy] = useState(false);
  const [capsule, setCapsule] = useState<CurrentCapsule | null>(null); // for the test-account switch

  const loggedIn = session.status === 'signedIn';

  const canLoad = session.status === 'signedIn' || session.status === 'notSetUp';

  // First load: state changes only when the answer arrives, and late answers are ignored.
  useEffect(() => {
    if (!canLoad) return;
    let active = true;
    getBlockedPeople().then(
      (data) => active && setBlocked({ status: 'ready', data }),
      (e) => active && setBlocked({ status: 'error', message: e instanceof Error ? e.message : 'Could not load.' }),
    );
    return () => {
      active = false;
    };
  }, [canLoad]);

  // Only to know whether this is a test account. If it fails, the test section just stays hidden.
  useEffect(() => {
    if (!loggedIn) return;
    let active = true;
    getCurrentCapsule().then(
      (data) => active && setCapsule(data),
      () => {},
    );
    return () => {
      active = false;
    };
  }, [loggedIn]);

  function switchTestCapsule(view: 'locked' | 'revealed') {
    run('test-capsule', async () => {
      await setTestCapsule(view);
      setCapsule(await getCurrentCapsule());
      Alert.alert(
        view === 'revealed' ? 'Showing the revealed capsule' : 'Showing the locked capsule',
        'Other screens show it the next time they load. If one still shows the old capsule, close the app and open it again.',
      );
    });
  }

  // Reload (for "Try again" and after unblocking).
  const loadBlocked = useCallback(async () => {
    setBlocked({ status: 'loading' });
    try {
      setBlocked({ status: 'ready', data: await getBlockedPeople() });
    } catch (e) {
      setBlocked({ status: 'error', message: e instanceof Error ? e.message : 'Could not load.' });
    }
  }, []);

  async function run(key: string, action: () => Promise<void>) {
    setBusy(key);
    setError(null);
    try {
      await action();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(null);
    }
  }

  function confirmUnblock(person: BlockedPerson) {
    Alert.alert(`Unblock ${person.displayName}?`, 'They could send you a friend request again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Unblock',
        onPress: () =>
          run(`unblock-${person.userId}`, async () => {
            await unblockUser(person.userId);
            await loadBlocked();
          }),
      },
    ]);
  }

  function confirmDeleteAccount() {
    Alert.alert(
      'Delete your account?',
      'This permanently deletes your capsule, every entry, and all your photos, videos and voice notes. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete everything',
          style: 'destructive',
          onPress: () => run('delete', deleteAccount),
        },
      ],
    );
  }

  if (session.status === 'loading') {
    return (
      <ThemedView style={styles.center}>
        <ActivityIndicator color={theme.text} />
      </ThemedView>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea} edges={['bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          {/* Account */}
          <Section title="Account">
            {loggedIn ? (
              <ThemedText themeColor="textSecondary">Signed in as {session.email}</ThemedText>
            ) : (
              // No-permission state: this phone has no login settings.
              <ThemedText themeColor="textSecondary">
                Practice mode: you&apos;re not logged in, so account settings use practice data.
              </ThemedText>
            )}
          </Section>

          {/* Blocked people */}
          <Section title="Blocked people">
            {blocked.status === 'loading' && <ActivityIndicator color={theme.text} />}
            {blocked.status === 'error' && (
              <>
                <ThemedText type="small">{blocked.message}</ThemedText>
                <Row label="Try again" onPress={loadBlocked} />
              </>
            )}
            {blocked.status === 'ready' && blocked.data.length === 0 && (
              <ThemedText themeColor="textSecondary">You haven&apos;t blocked anyone.</ThemedText>
            )}
            {blocked.status === 'ready' &&
              blocked.data.map((person) => (
                <View key={person.userId} style={styles.personRow}>
                  <ThemedText style={styles.personName}>{person.displayName}</ThemedText>
                  <Row
                    label="Unblock"
                    busy={busy === `unblock-${person.userId}`}
                    disabled={busy !== null}
                    onPress={() => confirmUnblock(person)}
                  />
                </View>
              ))}
          </Section>

          {/* Test accounts only: "skip to reveal" (PRD). Real accounts never see this. */}
          {capsule?.isTestAccount && (
            <Section title="Test account">
              <ThemedText themeColor="textSecondary">
                Now showing: {capsule.isRevealed ? 'the revealed capsule' : 'the locked capsule'} (
                {capsule.semesterName}).
              </ThemedText>
              <Row
                label={capsule.isRevealed ? 'Show the locked capsule' : 'Skip to reveal'}
                busy={busy === 'test-capsule'}
                disabled={busy !== null}
                onPress={() => switchTestCapsule(capsule.isRevealed ? 'locked' : 'revealed')}
              />
            </Section>
          )}

          {/* Privacy */}
          <Section title="Privacy">
            <Row label="Privacy policy" onPress={() => setShowPolicy(true)} />
          </Section>

          {/* Sign out and delete */}
          {loggedIn && (
            <Section title="Your account">
              <Row label="Sign out" busy={busy === 'signout'} disabled={busy !== null} onPress={() => run('signout', signOut)} />
              <Row
                label="Delete account"
                busy={busy === 'delete'}
                disabled={busy !== null}
                onPress={confirmDeleteAccount}
              />
            </Section>
          )}

          {error && (
            <ThemedText type="small" accessibilityRole="alert">
              {error}
            </ThemedText>
          )}
        </ScrollView>
      </SafeAreaView>

      <Modal visible={showPolicy} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setShowPolicy(false)}>
        <ThemedView style={styles.container}>
          <ScrollView contentContainerStyle={styles.content}>
            <View style={styles.modalHeader}>
              <ThemedText type="subtitle">Privacy policy</ThemedText>
              <Row label="Done" onPress={() => setShowPolicy(false)} />
            </View>
            <ThemedText type="small" themeColor="textSecondary">
              Updated {PRIVACY_POLICY_UPDATED}
            </ThemedText>
            {PRIVACY_POLICY.map((section) => (
              <View key={section.heading} style={styles.policySection}>
                <ThemedText type="smallBold">{section.heading}</ThemedText>
                <ThemedText>{section.body}</ThemedText>
              </View>
            ))}
          </ScrollView>
        </ThemedView>
      </Modal>
    </ThemedView>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {title.toUpperCase()}
      </ThemedText>
      <ThemedView type="backgroundElement" style={styles.card}>
        {children}
      </ThemedView>
    </View>
  );
}

function Row({
  label,
  onPress,
  busy,
  disabled,
}: {
  label: string;
  onPress: () => void;
  busy?: boolean;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || busy}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || busy, busy }}
      style={({ pressed }) => [styles.row, { opacity: disabled && !busy ? 0.4 : pressed ? 0.6 : 1 }]}>
      {busy ? <ActivityIndicator color={theme.text} /> : <ThemedText>{label}</ThemedText>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, flexDirection: 'row', justifyContent: 'center' },
  safeArea: { flex: 1, maxWidth: MaxContentWidth },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: Spacing.four, gap: Spacing.four },
  section: { gap: Spacing.two },
  card: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.two },
  row: { minHeight: 44, justifyContent: 'center' },
  personRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.three },
  personName: { flex: 1 },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  policySection: { gap: Spacing.one },
});
