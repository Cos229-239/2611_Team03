import { Alert, Platform, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';

const PlaceholderImage = require('@/assets/images/mascot-passkey.png');

export default function CreatePasskey() {
  return (
    <SafeAreaView style={styles.container}>{/* This block creates a SafeAreaView too keep the content of the screen within a safe */}
      <View style={styles.contentWrapper}>{/* boundary keeping it from overlapping with other elements like the satus bar or the */}
        <Text style={styles.subtitle}>Moodi</Text>
                <View style={styles.divider} />
        <Text style={styles.title}>Create a Passkey</Text>{/*notch on some devices, it also display the differnt elements such as*/}
        <View style={styles.imageContainer}>{/*text and images on the screen an the order of how they appear on*/}
          <ImageViewer imgSource={PlaceholderImage} />{/* screen is based on how there ordered inside the SafeAreaView */}
        </View>
        <View style={styles.footerContainer}>
          <Button
            theme="primary"
            label="Face ID"
            onPress={() => alert('Face ID button pressed!')} 
          />
          <Button
            theme="primary"
            label="Fingerprint"
            onPress={() => alert('Fingerprint button pressed!')} 
          />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,                                              //These blocks of code style the differnt elements of the screen such as
    backgroundColor: '#30205d',                        // how they are aligned, there color, as well as fonst size and font style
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
    fontSize: 48,
    fontWeight: 'bold',
    marginTop: 10,
  },
  subtitle: {
    color: '#D994F3',
    fontSize: 30,
    fontWeight: 'bold',
    marginTop: 16,
  },
  divider: {            //styles the divider to be centered and aligned properly
    width: '50%',
    height: 2,
    backgroundColor: '#6A0DAD',
  },
});