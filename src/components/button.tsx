import { Pressable, StyleSheet, Text, View } from 'react-native';

type Props = {
  label: string;
  theme?: 'primary';
  onPress?: () => void;
};

export default function Button({ label, theme, onPress }: Props) {
  if (theme === 'primary') {
    return (
      <View style={styles.buttonContainer}>
        <Pressable style={[styles.button, styles.primaryButton]} onPress={onPress}>
          <Text style={[styles.buttonLabel, { color: '#fff' }]}>{label}</Text> 
        </Pressable>
      </View>
    );
  }

  return (
    <View style={styles.buttonContainer}>
      <Pressable style={styles.button} onPress={onPress}> 
        <Text style={styles.buttonLabel}>{label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  buttonContainer: {
    width: 230,
    height: 80,                                   // this block of code is used to style the button component such as setting
    alignItems: 'stretch',                        // its width, height, colr, and how its aligned on the screen, and what text it displays
    justifyContent: 'center',
  },
  button: {
    height: 60,
    paddingHorizontal: 40,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    borderWidth: 2,
    borderColor: '#FFD700',
  },
  primaryButton: {
    backgroundColor: '#6A0DAD',
  },
  buttonLabel: {
    color: '#fff',
    fontSize: 20,
  },
});
