import BottomNav from '@/components/BottomNav';
import ImageViewer from '@/components/image-viewer';
import MoodiButton from '@/components/ui/MoodiButton';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MascotImage = require('@/assets/images/Moodi-mascot.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Index() {
  return (
    <View style={styles.container}>
       <Image
              source={require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png')}
              style={styles.backgroundImage}
            />
      <View style={styles.headerWrapper}>
              <MoodiHeader 
                title="" 
                backTo="/" 
              />
            </View>
      <ImageViewer imgSource={require('@/assets/images/Moodi-mascot.png')} />

       <MoodiButton 
        label="I'm an Adult" 
        variant="primary" 
        style={styles.button}
        onPress={() => router.navigate("./Moodi_focus_front_end/focus_mode_starter")} 
      />

      <MoodiHeader
        title="Adult or a Child?"
        backTo="/"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={MascotImage} />
        </View>

        <MoodiButton
          label="I'm an Adult"
          variant="primary"
          style={styles.button}
          onPress={() => router.navigate('/Moodi_focus_front_end/focus_mode_starter')}
        />

        <MoodiButton
          label="I'm a Child"
          variant="gold"
          style={styles.button}
          onPress={() => console.log('Child pressed')}
        />
      </ScrollView>

      <BottomNav />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: MOODI_THEME.colors.bgDeep,
  },
  backgroundImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    backgroundColor: MOODI_THEME.colors.bgDeep,
  },
  scrollView: {
    width: '100%',
    flex: 1,
  },
  contentWrapper: {
    flexGrow: 1,
    width: '100%',
    alignSelf: 'center',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
    paddingBottom: 24,
  },
  imageContainer: {
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  button: {
    width: '75%',
    marginTop: 14,
  },
});
