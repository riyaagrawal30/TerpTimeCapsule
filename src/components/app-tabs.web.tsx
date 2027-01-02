import { Tabs, TabList, TabTrigger, TabSlot } from 'expo-router/ui';
import { StyleSheet, Text, View } from 'react-native';

import { shellTheme } from '@/components/ui/capshell';
import { APP_NAME } from '@/lib/config';

export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <View style={styles.bar}>
          <Text style={styles.brand}>{APP_NAME}</Text>
          <TabTrigger name="home" href="/" asChild>
            <Text style={styles.home}>Home</Text>
          </TabTrigger>
        </View>
      </TabList>
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute', bottom: 16, alignSelf: 'center', flexDirection: 'row',
    alignItems: 'center', gap: 20, padding: 12, paddingHorizontal: 20,
    borderRadius: 24, backgroundColor: shellTheme.colors.surface,
    borderWidth: 1, borderColor: shellTheme.colors.line,
  },
  brand: { color: shellTheme.colors.ink, fontWeight: '700' },
  home: { color: shellTheme.colors.accent, fontWeight: '600', padding: 6 },
});
