import { Image, Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';

import ImageViewer from '@/components/image-viewer';
import BottomNav from '@/components/BottomNav';
import { router } from 'expo-router';

const PlaceholderImage = require('@/assets/images/mascot-passkey.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function CreatePasskey() {
  const handleAuthentication = async (method: 'Face ID' | 'Fingerprint') => {
    try {
      if(Platform.OS === 'web') {
        router.replace('/Moodi_focus_front_end');
        return;
      }

      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        Alert.alert(
          'Error', 'This device does not support biometric authentication.',
          [{text: 'continue', onPress: () => router.replace('/Moodi_focus_front_end')}]
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Allow Moodi to use ${method} to create a passkey`,
        cancelLabel: 'Cancel',
        disableDeviceFallback: false,
      });

      if(result.success){
        router.replace('/MoodiWelcome/PasskeyCreated');
      }
    } catch{
      Alert.alert('Error', 'An error occurred during authentication.');
    }
  };

  const handlePasskeyPress = (method: 'Face ID' | 'Fingerprint') => {
    if (Platform.OS === 'web') {
      const confirm = window.confirm(`Allow Moodi to use ${method} to create a passkey?`);
      if (confirm) {
        handleAuthentication(method);
      }
      return;
    }

    Alert.alert(
      'Allow Biometric Acesss',
      'Moodi would like to use your biometric data to create a passkey for easy sign-in. This will allow you to log in quickly and securely without entering your password every time.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Allow', onPress: () => handleAuthentication(method) },
      ]
    );
  };
  
  return (
    
    <SafeAreaView style={styles.container}>
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <View style={styles.topBar}>
          <Pressable
            style={styles.skipButton}
            onPress={() => router.replace('/Moodi_focus_front_end')}
          >
            <Text style={styles.skipButtonText}>Skip</Text>
          </Pressable>
        </View>
        <Text style={styles.subtitle}>✧Moodi✧</Text>
                <View style={styles.divider} />
        <Text style={styles.title}>Create a Passkey</Text>
        <Text style={styles.description}>Remove the hassle of logging in every time and create a psskey for easy sign-in
        </Text>
        {/* Side-by-Side Passkey Options */}
        <View style={styles.optionsRow}>
          {/* Left Column: Face Recognition */}
          <View style={styles.optionColumn}>
            <MaterialCommunityIcons
              name="face-recognition"
              size={84}
              color="#FFFFFF"
              style={styles.icon}
            />
            <Pressable
              style={styles.passkeyButton}
              onPress={() => handlePasskeyPress('Face ID')}
            >
              <Text style={styles.buttonText}>Face{'\n'}Recognition</Text>
            </Pressable>
          </View>

          {/* Right Column: Fingerprint */}
          <View style={styles.optionColumn}>
            <MaterialCommunityIcons
              name="fingerprint"
              size={84}
              color="#FFFFFF"
              style={styles.icon}
            />
            <Pressable
              style={styles.passkeyButton}
              onPress={() => handlePasskeyPress('Fingerprint')}
            >
              <Text style={styles.buttonText}>Fingerprint</Text>
            </Pressable>
          </View>
        </View>
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={PlaceholderImage} />
        </View>
      </ScrollView>
      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,                                              //These blocks of code style the differnt elements of the screen such as
    backgroundColor: '#24003D',                        // how they are aligned, there color, as well as fonst size and font style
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
  scrollView: {
    width: '100%',
    flex: 1,
  },
  contentWrapper: {                //wraps all elemnts on the screen and styles them to be centered and aligned properly
    flexGrow: 1,
    width: '100%',
    maxWidth: Platform.select({ web: 700, default: 450 }),
    justifyContent: 'center',
    alignSelf: 'center',
    alignItems: 'center',
    gap: Platform.select({ web:32, default: 0 }),
    paddingBottom: 24,
  },
  imageContainer: {         //styles the image container to be centered and aligned properly
    flex: Platform.select({ web: undefined, default: 1 }),
    paddingTop: Platform.select({ web: 40, default: 40 }),
    transform: Platform.select({ web: [], default: [{ scale: .85}] }),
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
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    gap: 16,
    marginBottom: 24,
  },
  optionColumn: {
    flex: 1,
    alignItems: 'center',
  },
  icon: {
    marginBottom: 16,
  },
  passkeyButton: {
    backgroundColor: '#6A0DAD',
    borderColor: '#FFD700', // Gold border matching your mockup
    borderWidth: 2.5,
    borderRadius: 18,
    width: '100%',
    height: 76,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  title: {              //styles the title text on the screen
    color: '#fff',
    fontSize: Platform.select({ web: 48, default: 32 }),         // Increase or decrease this number to adjust text size
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {        //styles the subtitle text on the screen
    color: '#D58BF3',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 16,
  },
  divider: {            //styles the divider to be centered and aligned properly
    width: '50%',
    height: 2,
    backgroundColor: '#6A0DAD',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingHorizontal: 4,
    paddingTop: 8,
  },
  skipButton: {
    backgroundColor: '#6A0DAD',
    borderColor: '#FFD700',
    borderRadius: 24,
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  skipButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
});