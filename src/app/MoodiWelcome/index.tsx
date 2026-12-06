import { router } from 'expo-router';
import { Platform, StyleSheet, Text, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';         // this line allows the app use the button component created in the button file that makes the buttons work
import ImageViewer from '@/components/image-viewer'; // this lin allows the app to use the image viewer component created in the image-viewer file that makes the images work
import BottomNav from '@/components/BottomNav'; // this line allows the app to use the bottom nav component created in the BottomNav file that makes the bottom navigation work

const PlaceholderImage = require('@/assets/images/mascot-hello.png');

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>{/* This block creates a SafeAreaView too keep the content of the screen within a safe */}
      <View style={styles.contentWrapper}>{/* boundary keeping it from overlapping with other elements like the satus bar or the */}
        <Text style={styles.title}>Welcome to Moodi</Text>{/*notch on some devices, it also display the differnt elements such as*/}
        <View style={styles.imageContainer}>{/*text and images on the screen an the order of how they appear on*/}
          <ImageViewer imgSource={PlaceholderImage} />{/* screen is based on how there ordered inside the SafeAreaView */}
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
      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,                                              //These blocks of code style the differnt elements of the screen such as
    backgroundColor: '#24003D',                        // how they are aligned, there color, as well as fonst size and font style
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
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    fontStyle: 'italic',
    marginBottom: 16,
  },
});
