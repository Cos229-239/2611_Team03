// Reusable button component supporting Moodi's unified purple, gold, and ghost styles
import React from 'react';
import { Pressable, StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from 'react-native';
import { MOODI_THEME } from '../../theme/moodiTheme';

interface MoodiButtonProps {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'gold' | 'ghost';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
}

export default function MoodiButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  style,
  textStyle,
}: MoodiButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        variant === 'primary' && styles.primary,
        variant === 'gold' && styles.gold,
        variant === 'ghost' && styles.ghost,
        disabled && styles.disabled,
        pressed && !disabled && styles.pressed,
        style,
      ]}
    >
      <Text
        style={[
          styles.label,
          variant === 'gold' && styles.goldLabel,
          textStyle,
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    borderRadius: MOODI_THEME.radius.button,
    paddingVertical: 13,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: MOODI_THEME.colors.primary,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.primaryBorder,
  },
  gold: {
    backgroundColor: MOODI_THEME.colors.gold,
    borderWidth: 1.5,
    borderColor: MOODI_THEME.colors.goldBorder,
  },
  ghost: {
    backgroundColor: MOODI_THEME.colors.ghostBg,
    borderWidth: 1,
    borderColor: MOODI_THEME.colors.cardBorder,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.85,
  },
  label: {
    color: MOODI_THEME.colors.textPrimary,
    fontSize: MOODI_THEME.typography.button,
    fontWeight: '700',
  },
  goldLabel: {
    color: MOODI_THEME.colors.goldText,
    fontWeight: '800',
  },
});
