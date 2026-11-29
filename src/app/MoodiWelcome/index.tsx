import { router } from 'expo-router';
import { Platform, StyleSheet, Text, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-hello.png');

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.contentWrapper}>
        <Text style={styles.title}>Welcome to Moodi</Text>
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={PlaceholderImage} />
        </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Get Started"
            onPress={() => router.push('/MoodiWelcome/AccountCreation')} 
          />
          <Text style={styles.subtitle}>Task Mangement Made Easy</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#30205d',
    alignItems: 'center',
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
  title: {
    color: '#D994F3',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    color: '#D994F3',
    fontSize: 16,
    fontWeight: 'bold',
    fontStyle: 'italic',
    marginBottom: 16,
  },
});
