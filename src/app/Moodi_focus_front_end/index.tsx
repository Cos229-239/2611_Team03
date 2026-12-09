import BottomNav from '@/components/BottomNav';
import ImageViewer from '@/components/image-viewer';
import MoodiButton from '@/components/ui/MoodiButton';
import MoodiHeader from '@/components/ui/MoodiHeader';
import { MOODI_THEME } from '@/theme/moodiTheme';
import { router } from "expo-router";
import { Image, StyleSheet, Text, View } from "react-native";

export default function Index() {
  return (
    <View style={styles.container}>
       <Image
              source={require('@/assets/images/Dreamy-Lavender-Cloud-Pattern.png')}
              style={styles.backgroundImage}
            />
      <Text style={styles.header}>✧Moodi✧</Text> 
      <Text style={styles.text}>Are you an Adult or a Child?</Text> 
      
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
        onPress={() => router.navigate("../focus_mode_starter")} 
      />

      <MoodiButton 
        label="I'm a Child" 
        variant="gold" 
        style={styles.button}
        onPress={() => console.log("Child pressed")} 
      />
      <BottomNav />
    </View>
    
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: MOODI_THEME.colors.bgDeep,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: MOODI_THEME.spacing.screenPadding,
  },
  backgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  header: {
    color: MOODI_THEME.colors.textLabel,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.cardTitle,
    fontWeight: "bold",
    marginBottom: 10,
    textAlign: "center",
  },
  text: {
    color: MOODI_THEME.colors.textPrimary,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.screenTitle,
    fontWeight: "bold",
    marginBottom: 70,
    textAlign: 'center',
  },
  button: {
    marginTop: 14,
  },
   headerWrapper: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    zIndex: 10,
   },
});
