import { Platform, StyleSheet } from 'react-native';

export const shellTheme = {
  colors: {
    background: '#F8F3E9', surface: '#FFFCF5', ink: '#23443F', muted: '#506D65',
    accent: '#32786C', mint: '#C3E5D4', line: '#DAE4D6', white: '#FFFFFF',
    gold: '#E6C784', lavender: '#E4DDF2', peach: '#F8DFCB', sky: '#D7EAF1',
    sparkle: '#B67828', dark: '#123B35', danger: '#9B3D35',
    overlay: 'rgba(18,59,53,0.55)',
    shell: ['#E0E8DC', '#CDE3D3', '#A7D2BA', '#79B69C', '#4A957F', '#287363'],
  },
  fonts: {
    body: Platform.select({ ios: 'System', android: 'sans-serif', default: 'system-ui' }),
    display: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }),
  },
  spacing: { xs: 4, sm: 8, md: 16, lg: 24, xl: 32 },
  radius: { card: 24, button: 16 },
} as const;

export const shellType = StyleSheet.create({
  eyebrow: { color: shellTheme.colors.muted, fontSize: 13, fontWeight: '700', letterSpacing: 1.2 },
  title: { color: shellTheme.colors.ink, fontFamily: shellTheme.fonts.display, fontSize: 36, lineHeight: 43 },
  heading: { color: shellTheme.colors.ink, fontSize: 24, fontWeight: '700' },
  body: { color: shellTheme.colors.muted, fontSize: 16, lineHeight: 24 },
});
