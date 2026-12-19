// Reusable container card aligned with Moodi's unified royal-plum card variants
import React from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { MOODI_THEME } from '../../theme/moodiTheme';

interface MoodiCardProps {
  children: React.ReactNode;
  variant?: 'default' | 'hero' | 'highlight' | 'soft';
  style?: StyleProp<ViewStyle>;
}

export default function MoodiCard({
  children,
  variant = 'default',
  style,
}: MoodiCardProps) {
  return (
    <View
      style={[
        styles.card,
        variant === 'hero' && styles.hero,
        variant === 'highlight' && styles.highlight,
        variant === 'soft' && styles.soft,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: MOODI_THEME.colors.cardBg,
    borderRadius: MOODI_THEME.radius.card,
    padding: MOODI_THEME.spacing.cardPadding,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  hero: {
    backgroundColor: MOODI_THEME.colors.cardBgHero,
    borderRadius: MOODI_THEME.radius.hero,
    padding: MOODI_THEME.spacing.heroPadding,
    borderColor: MOODI_THEME.colors.cardBorderHero,
  },
  highlight: {
    backgroundColor: MOODI_THEME.colors.cardBgHighlight,
    borderRadius: MOODI_THEME.radius.cardCompact,
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
  },
  soft: {
    backgroundColor: MOODI_THEME.colors.cardBgSoft,
    borderRadius: MOODI_THEME.radius.card,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
});
