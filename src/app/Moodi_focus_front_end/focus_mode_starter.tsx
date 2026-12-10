import BottomNav from '@/components/BottomNav';
import ImageViewer from '@/components/image-viewer';
import MoodiButton from '@/components/ui/MoodiButton';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { router } from 'expo-router';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const ShieldImage = require('@/assets/images/Moodi-Shield.webp');
const BackgroundImage = require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png');

export default function Index() {
  return (
    <SafeAreaView style={styles.container}>
      <Image
        source={BackgroundImage}
        style={styles.backgroundImage}
        resizeMode="cover"
      />

      <MoodiHeader
        title="Enable Focus Mode"
        backTo="/Moodi_focus_front_end"
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.contentWrapper}
      >
        <View style={styles.imageContainer}>
          <ImageViewer imgSource={ShieldImage} />
        </View>

        <Text style={styles.expText}>
            Child’s Device{'\n'}
            Focus Mode is <Text style={styles.off}>OFF</Text> 
        </Text>

        <MoodiButton
          label="Turn On Focus Mode"
          variant="primary"
          style={styles.button}
          onPress={() => router.navigate('/Moodi_focus_front_end/focus_mode')}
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
    marginBottom: 20,
  },
  expText: {
    color: MOODI_THEME.colors.pillText,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.button,
    fontWeight: 'bold',
    textAlign: 'center',
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
    borderWidth: 1,
    padding: MOODI_THEME.spacing.cardPadding,
    backgroundColor: MOODI_THEME.colors.pillBg,
    borderRadius: MOODI_THEME.radius.cardCompact,
    marginBottom: 16,
  },
  off: {
    color: '#FF0000',
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.button,
    fontWeight: 'bold',
  },
  button: {
    width: '75%',
    marginTop: 14,
  },
});
