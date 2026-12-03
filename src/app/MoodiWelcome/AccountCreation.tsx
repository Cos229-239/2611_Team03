import { Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-account.png');

export default function AccuntCreation() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.contentWrapper}>
        <Text style={styles.subtitle}>Moodi</Text>
        <Text style={styles.title}>Create Your Account</Text>
        <View style={styles.imageContainer}> 
          <ImageViewer imgSource={PlaceholderImage} />  
        </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Create Account"
            onPress={() => alert('You pressed a button')} 
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#30205d',
    alignItems: 'center', // Centers the content horizontally
  },
  headerContainer: {
    width: '100%',
    paddingTop: 20,       // Adds breathing room below the top status bar
    paddingHorizontal: 24,
    alignItems: 'center', 
  },
  title: {
    color: '#D994F3',     
    fontSize: 32,         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
  },
  subtitle: {
    color: '#D994F3',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  contentWrapper: {
    flex: Platform.select({ web: undefined, default: 1 }),
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    justifyContent: 'center',
    alignItems: 'center',
    gap: Platform.select({ web:32, default: 0 }),
  },
  imageContainer: {
    flex: Platform.select({ web: undefined, default: 1 }),
    paddingTop: Platform.select({ web: 96, default: 40 }),
  },
  footerContainer: {
    flex: Platform.select({ web: undefined, default: 1 / 3 }),
    alignItems: 'center',
  },
});
