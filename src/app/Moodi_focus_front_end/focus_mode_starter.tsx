import BottomNav from '@/components/BottomNav';
import Button from '@/components/button';
import ImageViewer from '@/components/image-viewer';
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
      <Text style={styles.text}>Enable Focus Mode for Your Child</Text> 
      <View style={styles.headerWrapper}>
        <MoodiHeader 
          title="" 
          backTo="/" 
        />
        </View>
      <ImageViewer imgSource={require('@/assets/images/Moodi-Shield.webp')} />

        <Text style={styles.expText}>
            Child’s Device{'\n'}
            Focus Mode is <Text style={styles.off}>OFF</Text> 
        </Text>

      <Button 
        label="Turn On Focus Mode" 
        theme="primary" 
        onPress={() => router.navigate("./focus_mode")} 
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
    textAlign: 'center',
  },
  text: {
    color: MOODI_THEME.colors.textPrimary,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.screenTitle,
    fontWeight: "bold",
    marginBottom: 70,
    textAlign: 'center',
  },
  expText: {
    color: MOODI_THEME.colors.pillText,
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.button, 
    fontWeight: "bold",
    textAlign: 'center',
    borderColor: MOODI_THEME.colors.cardBorderHighlight,
    borderWidth: 1,
    padding: MOODI_THEME.spacing.cardPadding,
    backgroundColor: MOODI_THEME.colors.pillBg,
    borderRadius: MOODI_THEME.radius.cardCompact,
  },
  off: {
    color: '#FF0000',
    fontFamily: 'Nunito_700Bold',
    fontSize: MOODI_THEME.typography.button,
    fontWeight: "bold",
  },
   headerWrapper: {
    position: 'absolute',
    top: 40,
    left: 0,
    right: 0,
    zIndex: 10,
    },
});
