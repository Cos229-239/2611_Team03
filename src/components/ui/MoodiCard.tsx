// Reusable container card so boxes share the exact same purple glass fill, border, and radius
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { MOODI_THEME } from '../../theme/moodiTheme';

interface MoodiCardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export default function MoodiCard({ children, style }: MoodiCardProps) {
  return <View style={[styles.card, style]}>{children}</View>;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: MOODI_THEME.radius.card,
    padding: MOODI_THEME.spacing.cardPadding,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
});