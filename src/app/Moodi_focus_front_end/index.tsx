
import ImageViewer from '@/components/image-viewer';
import MoodiButton from '@/components/ui/MoodiButton';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { useAppState } from '@/moodiBrain/useAppState';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const MascotImage = require('@/assets/images/Moodi-mascot.png');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Index() {
  const setCurrentRole = useAppState(
    (state) => state.setCurrentRole
  );

  return (
    <SafeAreaView style={styles.container}>
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
      />

      <MoodiHeader
        title="Are you an Adult or a Child?"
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
          onPress={() => {
            // hey, I just jumped in and changed this real quick so I can get the supabase backend up and running. hope you don't mind. Just erase this comment and you're all set. -Antjuan
            // setCurrentRole('parent');
            setCurrentRole('adult');
            router.replace('/MoodiWelcome/AccountCreation');
          }}
        />

        <MoodiButton
          label="I'm a Child"
          variant="gold"
          style={styles.button}
          onPress={() => {
            setCurrentRole('child');
            router.replace('/MoodiWelcome/AccountCreation');
          }}
        />
      </ScrollView>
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
