import { router } from 'expo-router';
import { Image, Platform, Pressable, StyleSheet, Text, View, } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';         // this line allows the app use the button component created in the button file that makes the buttons work
import ImageViewer from '@/components/image-viewer'; // this lin allows the app to use the image viewer component created in the image-viewer file that makes the images work
import BottomNav from '@/components/BottomNav'; // this line allows the app to use the bottom nav component created in the BottomNav file that makes the bottom navigation work

const PlaceholderImage = require('@/assets/images/mascot-hello.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>{/* This block creates a SafeAreaView too keep the content of the screen within a safe boundary keeping it from overlapping with other elements like the satus bar or the notch on some devices, it also display the differnt elements such as text and images on the screen an the order of how they appear on screen is based on how there ordered inside the SafeAreaView*/}
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      /> 
      <View style={styles.contentWrapper}>
        <Text style={styles.title}>Welcome to Moodi</Text>
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={PlaceholderImage} />
        </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Get Started"
            onPress={() => router.replace('/MoodiWelcome/AccountCreation')} 
          />
          {/* ===================================================================== */}
          {/* START TEMP LOGIN LINK — SAFE TO DELETE ENTIRE BLOCK                   */}
          {/* Just threw this on here so we could log in without creating accounts  */}
          {/* until Elias can get to it when he gets home.                          */}
          {/* ===================================================================== */}
          <Pressable onPress={() => router.replace('/MoodiLogin' as any)}>
            <Text style={styles.tempLoginLink}>Already have an account? Log in</Text>
          </Pressable>
          {/* END TEMP LOGIN LINK ================================================= */}
          <Text style={styles.subtitle}>Task Mangement Made Easy</Text>
        </View>
      </View>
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
    flex: Platform.select({ web: undefined, default: 1 }),
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    justifyContent: 'space-between',
    alignItems: 'center',
    alignSelf: 'center',
    gap: Platform.select({ web:45, default: 0 }),
  },
  imageContainer: {
    flex: Platform.select({ web: undefined, default: 1 }),
    paddingTop: Platform.select({ web: 96, default: 25 }),
    transform: Platform.select({ web: [], default: [{ scale: .85}] }),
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
  // =========================================================================
  // START TEMP LOGIN LINK STYLE — SAFE TO DELETE ENTIRE BLOCK
  // =========================================================================
  tempLoginLink: {
    color: '#fff',
    fontSize: 14,
    textDecorationLine: 'underline',
    marginTop: 10,
    marginBottom: 6,
  },
  // END TEMP LOGIN LINK STYLE ===============================================
  subtitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    fontStyle: 'italic',
    marginBottom: 16,
  },
});

