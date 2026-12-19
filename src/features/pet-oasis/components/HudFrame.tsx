// src/components/hud/HudFrame.tsx
// Outlined panel. With `tab`, a trapezoid label hangs from the top border.

import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../../../shared/theme/theme';
import { SectionTab } from './SectionTab';

type Props = {
  tab?: string;
  tabWidth?: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function HudFrame({ tab, tabWidth, children, style }: Props) {
  return (
    <View style={[styles.frame, !tab && styles.noTab, style]}>
      {tab && (
        <View style={styles.tabSlot}>
          <SectionTab title={tab} width={tabWidth} showLine={false} />
        </View>
      )}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1.5,
    borderColor: colors.frame,
    borderRadius: 16,
    backgroundColor: colors.panel,
    paddingHorizontal: 12,
    paddingBottom: 10,
  },
  noTab: { paddingTop: 10 },
  tabSlot: { marginTop: -1.5, marginBottom: 6 },
});
