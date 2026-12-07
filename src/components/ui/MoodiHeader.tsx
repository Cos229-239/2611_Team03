// Reusable screen header with safe Back navigation for sub-screens and shared royal-plum styling
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { MOODI_THEME } from '../../theme/moodiTheme';

interface MoodiHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  backLabel?: string;
  backTo?: string;
  rightSlot?: React.ReactNode;
}

export default function MoodiHeader({
  title,
  subtitle,
  showBack = true,
  backLabel = '← Back',
  backTo = '/tasks/calendar-view',
  rightSlot,
}: MoodiHeaderProps) {
  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(backTo as any);
    }
  };

  return (
    <View style={styles.headerRow}>
      <View style={styles.leftRow}>
        {showBack ? (
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Text style={styles.backBtnText}>{backLabel}</Text>
          </Pressable>
        ) : null}
        <View style={styles.titleWrap}>
          <Text numberOfLines={1} style={styles.title}>
            {title}
          </Text>
          {subtitle ? (
            <Text numberOfLines={1} style={styles.subtitle}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>

      {rightSlot ? <View>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  backBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: MOODI_THEME.radius.pill,
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  backBtnText: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 13,
    fontWeight: '700',
  },
  titleWrap: {
    flex: 1,
  },
  title: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: 20,
    fontWeight: '800',
  },
  subtitle: {
    color: MOODI_THEME.colors.textLabel,
    fontSize: 12,
    marginTop: 2,
  },
});
