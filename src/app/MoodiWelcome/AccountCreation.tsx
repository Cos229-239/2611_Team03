import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function AccountCreation() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.title}>Create Your Account</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#30205d',
    alignItems: 'center', // Centers horizontally; remove if you want it aligned to the left
  },
  headerContainer: {
    width: '100%',
    paddingTop: 20,       // Adds breathing room below the top status bar
    paddingHorizontal: 24,
    alignItems: 'center', // Change to 'flex-start' to align text to the left edge
  },
  title: {
    color: '#D994F3',     // Change this hex code to any color you want (e.g., '#FFFFFF')
    fontSize: 32,         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
  },
});
