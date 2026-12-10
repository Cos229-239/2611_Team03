import { router } from 'expo-router';
import { Image, Platform, ScrollView, StyleSheet, Text, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';         // this line allows the app use the button component created in the button file that makes the buttons work
import ImageViewer from '@/components/image-viewer'; // this lin allows the app to use the image viewer component created in the image-viewer file that makes the images work
import BottomNav from '@/components/BottomNav'; // this line allows the app to use the bottom nav component created in the BottomNav file that makes the bottom navigation work

const PlaceholderImage = require('@/assets/images/mascot-passkeycreate.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>{/* This block creates a SafeAreaView too keep the content of the screen within a safe boundary keeping it from overlapping with other elements like the satus bar or the notch on some devices, it also display the differnt elements such as text and images on the screen an the order of how they appear on screen is based on how there ordered inside the SafeAreaView*/}
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      /> 
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <Text style={styles.subtitle}>✧Moodi✧</Text>
        <View style={styles.divider} />
        <Text style={styles.title}>Passkey Created!</Text>
        <Text style={styles.description}>Now every time you open the app you can use your passkey to sign in</Text>
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={PlaceholderImage} />
        </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Continue"
            onPress={() => router.push('../Moodi_focus_front_end')} 
          />
        </View>
      </ScrollView>
      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({   //These blocks of code style the differnt elements of the screen such as how they are aligned, there color, as well as fonst size and font style
  background: {
    flex: 1,
    backgroundColor: '#24003D',
  },
  container: {
    flex: 1,                
    
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: '#24003D',
  },
  contentWrapper: {
    flexGrow: Platform.select({ web: undefined, default: 1 }),
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    justifyContent: 'space-between',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Platform.select({ web:45, default: 0 }),
  },
  imageContainer: {
    transform: Platform.select({ web: [], default: [{ scale: .85}] }),
  },
  footerContainer: {
    alignItems: 'center',
    width: '100%',
    paddingTop: 8,
    paddingBottom: 16,
  },
  title: {
    color: '#fff',
    fontSize: 32,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    color: '#D58BF3',
    fontSize: 16,
    fontWeight: 'bold',
    fontStyle: 'italic',
    marginBottom: 16,
  },
  divider: {            //styles the divider to be centered and aligned properly
    width: '50%',
    height: 2,
    backgroundColor: '#6A0DAD',
  },
  description: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    fontStyle: 'italic',
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 28,
    paddingHorizontal: 10,
    lineHeight: 22,
  },
  scrollView: {
    width: '100%',
    flex: 1,
  },
});
